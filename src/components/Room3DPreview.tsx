import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  RotateCw,
  ShoppingBag,
  Sun,
  Trash2,
} from "lucide-react";
import type { DetectedColors, PlacedItem } from "../types";
import {
  buildFurnitureGroup,
  createPlasterTexture,
  createWoodFloorTexture,
  disposeObject3D,
  ROOM_DEPTH,
  ROOM_HEIGHT,
  ROOM_WIDTH,
} from "../lib/furniture3d";
import { formatPrice } from "../data/presets";

interface Room3DPreviewProps {
  roomTitle: string;
  roomImageUrl: string;
  detectedColors: DetectedColors;
  placedItems: PlacedItem[];
  selectedInstanceId: string | null;
  onSelect: (instanceId: string | null) => void;
  onUpdateItem: (instanceId: string, patch: Partial<PlacedItem>) => void;
  onRemoveItem: (instanceId: string) => void;
  onShopItem: (item: PlacedItem["item"]) => void;
}

type LightingPreset = "morning" | "gallery" | "evening";
type CameraPreset = "corner" | "eye" | "plan";

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number]; label: string }> = {
  corner: { pos: [4.6, 3.1, 4.9], target: [0, 0.72, -0.5], label: "Corner" },
  eye: { pos: [0.0, 1.55, 4.35], target: [0, 0.85, -1.0], label: "Eye Level" },
  plan: { pos: [0.0, 8.2, 0.35], target: [0, 0, -0.15], label: "Floor Plan" },
};

const LIGHTING_CONFIGS: Record<
  LightingPreset,
  { label: string; bg: number; keyColor: number; keyInt: number; keyPos: [number, number, number]; hemiSky: number; hemiGround: number; hemiInt: number; exposure: number }
> = {
  morning: {
    label: "Morning Sun",
    bg: 0xeae7e1,
    keyColor: 0xfff0d6,
    keyInt: 2.35,
    keyPos: [-5.5, 6.2, 3.8],
    hemiSky: 0xdfe9f5,
    hemiGround: 0xa39582,
    hemiInt: 0.95,
    exposure: 1.08,
  },
  gallery: {
    label: "Gallery Neutral",
    bg: 0xf1f0ec,
    keyColor: 0xffffff,
    keyInt: 1.9,
    keyPos: [3.2, 6.8, 4.5],
    hemiSky: 0xf5f5f5,
    hemiGround: 0xbfbbb3,
    hemiInt: 1.15,
    exposure: 1.05,
  },
  evening: {
    label: "Evening Warm",
    bg: 0x262422,
    keyColor: 0xffc685,
    keyInt: 1.65,
    keyPos: [2.4, 4.2, 2.2],
    hemiSky: 0x62708a,
    hemiGround: 0x3b2f24,
    hemiInt: 0.55,
    exposure: 0.96,
  },
};

const _vec3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _pointer = new THREE.Vector2();
const _hit = new THREE.Vector3();

export function Room3DPreview({
  roomTitle,
  roomImageUrl,
  detectedColors,
  placedItems,
  selectedInstanceId,
  onSelect,
  onUpdateItem,
  onRemoveItem,
  onShopItem,
}: Room3DPreviewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [lighting, setLighting] = useState<LightingPreset>("morning");
  const [activeCam, setActiveCam] = useState<CameraPreset>("corner");
  const [showPhotoWall, setShowPhotoWall] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);

  const onSelectRef = useRef(onSelect);
  const onUpdateItemRef = useRef(onUpdateItem);
  onSelectRef.current = onSelect;
  onUpdateItemRef.current = onUpdateItem;

  const sceneRefs = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    furnitureRoot: THREE.Group;
    roomRoot: THREE.Group;
    selectionRing: THREE.Mesh;
    keyLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    photoWallMesh: THREE.Mesh | null;
    itemGroups: Map<string, THREE.Group>;
    requestRender: () => void;
    triggerCameraPreset: (preset: CameraPreset) => void;
    applyLighting: (preset: LightingPreset) => void;
    isSoftwareGl: boolean;
  } | null>(null);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement("canvas").getContext("webgl2");
        if (!gl) return true;
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError("3D WebGL preview is unavailable in this browser.");
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = LIGHTING_CONFIGS.morning.exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 520);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(LIGHTING_CONFIGS.morning.bg);
    scene.fog = new THREE.Fog(LIGHTING_CONFIGS.morning.bg, 11, 24);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 800) / (container.clientHeight || 520),
      0.1,
      40
    );
    camera.position.set(...CAMERA_PRESETS.corner.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.corner.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.0;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.update();

    const hemiLight = new THREE.HemisphereLight(
      LIGHTING_CONFIGS.morning.hemiSky,
      LIGHTING_CONFIGS.morning.hemiGround,
      LIGHTING_CONFIGS.morning.hemiInt
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
      LIGHTING_CONFIGS.morning.keyColor,
      LIGHTING_CONFIGS.morning.keyInt
    );
    keyLight.position.set(...LIGHTING_CONFIGS.morning.keyPos);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -5.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -5.5;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdfe8f2, 0.55);
    rimLight.position.set(5, 3.8, -4.5);
    scene.add(rimLight);

    const roomRoot = new THREE.Group();
    const furnitureRoot = new THREE.Group();
    scene.add(roomRoot, furnitureRoot);

    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.5, 36),
      new THREE.MeshBasicMaterial({
        color: 0x4e5b4c,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.position.y = 0.022;
    selectionRing.visible = false;
    scene.add(selectionRing);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let transitionActive = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (transitionActive) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 7, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 7, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 7, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 7, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 7, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 7, dt);
          if (
            camera.position.distanceTo(_targetPos) < 0.025 &&
            controls.target.distanceTo(_targetLook) < 0.025
          ) {
            transitionActive = false;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || transitionActive) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener("start", () => {
      transitionActive = false;
    });
    controls.addEventListener("change", requestRender);

    const triggerCameraPreset = (preset: CameraPreset) => {
      const cfg = CAMERA_PRESETS[preset];
      _targetPos.set(...cfg.pos);
      _targetLook.set(...cfg.target);
      if (isSoftwareGl) {
        camera.position.copy(_targetPos);
        controls.target.copy(_targetLook);
        transitionActive = false;
        controls.update();
        requestRender();
      } else {
        transitionActive = true;
        requestRender();
      }
    };

    const applyLighting = (preset: LightingPreset) => {
      const cfg = LIGHTING_CONFIGS[preset];
      scene.background = new THREE.Color(cfg.bg);
      scene.fog = new THREE.Fog(cfg.bg, 11, 24);
      keyLight.color.setHex(cfg.keyColor);
      keyLight.intensity = cfg.keyInt;
      keyLight.position.set(...cfg.keyPos);
      hemiLight.color.setHex(cfg.hemiSky);
      hemiLight.groundColor.setHex(cfg.hemiGround);
      hemiLight.intensity = cfg.hemiInt;
      renderer.toneMappingExposure = cfg.exposure;
      requestRender();
    };

    // Raycast click & floor-plane drag on furniture
    const raycaster = new THREE.Raycaster();
    let draggingId: string | null = null;
    let dragOffsetX = 0;
    let dragOffsetZ = 0;

    const getPointerCoords = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.button !== 0 && ev.pointerType === "mouse") return;
      getPointerCoords(ev);
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(furnitureRoot.children, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.instanceId && obj.parent !== furnitureRoot) {
          obj = obj.parent;
        }
        if (obj?.userData.instanceId) {
          const id = String(obj.userData.instanceId);
          draggingId = id;
          onSelectRef.current(id);
          controls.enabled = false;
          if (raycaster.ray.intersectPlane(_plane, _hit)) {
            dragOffsetX = obj.position.x - _hit.x;
            dragOffsetZ = obj.position.z - _hit.z;
          }
          renderer.domElement.setPointerCapture(ev.pointerId);
          requestRender();
          return;
        }
      }
      onSelectRef.current(null);
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!draggingId) return;
      getPointerCoords(ev);
      raycaster.setFromCamera(_pointer, camera);
      if (raycaster.ray.intersectPlane(_plane, _hit)) {
        const clampedX = THREE.MathUtils.clamp(_hit.x + dragOffsetX, -ROOM_WIDTH / 2 + 0.35, ROOM_WIDTH / 2 - 0.35);
        const clampedZ = THREE.MathUtils.clamp(_hit.z + dragOffsetZ, -ROOM_DEPTH / 2 + 0.2, ROOM_DEPTH / 2 - 0.25);
        const group = sceneRefs.current?.itemGroups.get(draggingId);
        if (group) {
          group.position.x = clampedX;
          group.position.z = clampedZ;
          selectionRing.position.set(clampedX, 0.022, clampedZ);
        }
        requestRender();
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (!draggingId) return;
      const group = sceneRefs.current?.itemGroups.get(draggingId);
      if (group) {
        onUpdateItemRef.current(draggingId, {
          x3D: Number(group.position.x.toFixed(2)),
          z3D: Number(group.position.z.toFixed(2)),
        });
      }
      draggingId = null;
      controls.enabled = true;
      try {
        renderer.domElement.releasePointerCapture(ev.pointerId);
      } catch {
        // ignore if already released
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      setWebglError("3D graphics context was interrupted. Switch tabs or reload to restore.");
    });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    sceneRefs.current = {
      scene,
      camera,
      renderer,
      controls,
      furnitureRoot,
      roomRoot,
      selectionRing,
      keyLight,
      hemiLight,
      photoWallMesh: null,
      itemGroups: new Map(),
      requestRender,
      triggerCameraPreset,
      applyLighting,
      isSoftwareGl,
    };

    requestRender();

    return () => {
      ro.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      disposeObject3D(roomRoot);
      disposeObject3D(furnitureRoot);
      renderer.dispose();
      sceneRefs.current = null;
    };
  }, []);

  // Build / update architectural room shell when detected colors or photo wall changes
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    while (refs.roomRoot.children.length > 0) {
      const child = refs.roomRoot.children[0];
      refs.roomRoot.remove(child);
      disposeObject3D(child);
    }
    refs.photoWallMesh = null;

    const maxAniso = refs.renderer.capabilities.getMaxAnisotropy();
    const floorTex = createWoodFloorTexture(detectedColors.floorHex || "#C5B093", maxAniso);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM_WIDTH, ROOM_DEPTH),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.56, metalness: 0.04 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    refs.roomRoot.add(floor);

    const floorSlab = new THREE.Mesh(
      new THREE.BoxGeometry(ROOM_WIDTH + 0.16, 0.14, ROOM_DEPTH + 0.16),
      new THREE.MeshStandardMaterial({ color: 0x3b3833, roughness: 0.85 })
    );
    floorSlab.position.y = -0.072;
    refs.roomRoot.add(floorSlab);

    const wallTex = createPlasterTexture(detectedColors.wallHex || "#EAE6DF");
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.9,
      metalness: 0,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(detectedColors.trimHex || "#D6D1C8"),
      roughness: 0.68,
    });

    // Back wall
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(ROOM_WIDTH, ROOM_HEIGHT, 0.12), wallMat);
    backWall.position.set(0, ROOM_HEIGHT / 2, -ROOM_DEPTH / 2 - 0.06);
    backWall.receiveShadow = true;
    refs.roomRoot.add(backWall);

    // Baseboard back
    const backBase = new THREE.Mesh(new THREE.BoxGeometry(ROOM_WIDTH, 0.14, 0.03), trimMat);
    backBase.position.set(0, 0.07, -ROOM_DEPTH / 2 + 0.015);
    refs.roomRoot.add(backBase);

    // Left wall (with optional window cutout look)
    const sideWallGeo = new THREE.BoxGeometry(0.12, ROOM_HEIGHT, ROOM_DEPTH);
    const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
    leftWall.position.set(-ROOM_WIDTH / 2 - 0.06, ROOM_HEIGHT / 2, 0);
    leftWall.receiveShadow = true;
    refs.roomRoot.add(leftWall);

    const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, ROOM_DEPTH), trimMat);
    leftBase.position.set(-ROOM_WIDTH / 2 + 0.015, 0.07, 0);
    refs.roomRoot.add(leftBase);

    // Subtle steel-framed daylight window panel on detected window side
    if (detectedColors.windowSide === "left" || detectedColors.windowSide === "right") {
      const sign = detectedColors.windowSide === "left" ? -1 : 1;
      const winX = sign * (ROOM_WIDTH / 2 - 0.02);
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e1d1b, roughness: 0.4, metalness: 0.6 });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xeff6fb,
        emissive: 0xdcebf7,
        emissiveIntensity: 0.65,
        roughness: 0.1,
      });
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.25), glassMat);
      glass.rotation.y = sign === -1 ? Math.PI / 2 : -Math.PI / 2;
      glass.position.set(winX, 1.38, -0.35);
      refs.roomRoot.add(glass);

      const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.35, 0.06), frameMat);
      m1.position.set(winX, 1.38, -0.35);
      const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 2.66), frameMat);
      m2.position.set(winX, 1.38, -0.35);
      const mTop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 2.7), frameMat);
      mTop.position.set(winX, 2.52, -0.35);
      const mBot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 2.7), frameMat);
      mBot.position.set(winX, 0.24, -0.35);
      refs.roomRoot.add(m1, m2, mTop, mBot);
    }

    // Optional uploaded room photo projection mounted on back wall
    if (showPhotoWall && roomImageUrl) {
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");
      loader.load(roomImageUrl, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        const wallPhoto = new THREE.Mesh(
          new THREE.PlaneGeometry(ROOM_WIDTH - 0.16, ROOM_HEIGHT - 0.16),
          new THREE.MeshBasicMaterial({ map: tex })
        );
        wallPhoto.position.set(0, ROOM_HEIGHT / 2, -ROOM_DEPTH / 2 + 0.012);
        refs.roomRoot.add(wallPhoto);
        refs.photoWallMesh = wallPhoto;
        refs.requestRender();
      });
    }

    refs.requestRender();
  }, [detectedColors, showPhotoWall, roomImageUrl]);

  // Sync placed furniture items to Three.js scene
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    while (refs.furnitureRoot.children.length > 0) {
      const child = refs.furnitureRoot.children[0];
      refs.furnitureRoot.remove(child);
      disposeObject3D(child);
    }
    refs.itemGroups.clear();

    for (const placed of placedItems) {
      const group = buildFurnitureGroup(placed.item);
      group.userData.instanceId = placed.instanceId;
      group.position.set(placed.x3D, 0, placed.z3D);
      group.rotation.y = THREE.MathUtils.degToRad(placed.rotationYDeg);
      group.scale.setScalar(placed.scale);
      refs.furnitureRoot.add(group);
      refs.itemGroups.set(placed.instanceId, group);
    }

    const sel = placedItems.find((p) => p.instanceId === selectedInstanceId);
    if (sel) {
      _vec3.set(sel.x3D, 0.022, sel.z3D);
      refs.selectionRing.position.copy(_vec3);
      const radius = Math.max(0.42, (Math.max(sel.item.widthCm, sel.item.depthCm) / 100) * 0.6 * sel.scale);
      refs.selectionRing.scale.setScalar(radius / 0.45);
      refs.selectionRing.visible = true;
    } else {
      refs.selectionRing.visible = false;
    }

    refs.requestRender();
  }, [placedItems, selectedInstanceId]);

  const selectedPlaced = placedItems.find((p) => p.instanceId === selectedInstanceId) ?? null;

  const handlePreset = (p: CameraPreset) => {
    setActiveCam(p);
    sceneRefs.current?.triggerCameraPreset(p);
  };

  const handleLighting = (l: LightingPreset) => {
    setLighting(l);
    sceneRefs.current?.applyLighting(l);
  };

  const handleCaptureSnapshot = () => {
    const refs = sceneRefs.current;
    if (!refs) return;
    refs.renderer.render(refs.scene, refs.camera);
    const dataUrl = refs.renderer.domElement.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${roomTitle.toLowerCase().replace(/\s+/g, "-")}-3d.png`;
    link.click();
  };

  return (
    <div className="relative w-full h-[calc(100dvh-210px)] md:h-[calc(100vh-140px)] min-h-[400px] md:min-h-[540px] max-h-[820px] rounded-2xl md:rounded-xl overflow-hidden bg-[#EAE7E1] border border-[#171614]/10">
      {/* Isolated WebGL canvas mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing touch-none" />

      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F2F0EB] p-8 text-center">
          <p className="font-editorial text-2xl text-[#171614] mb-2">3D Preview Unavailable</p>
          <p className="text-sm text-[#696660] max-w-md">{webglError}</p>
        </div>
      )}

      {/* Minimal top-left title */}
      <div
        className={`absolute top-3 left-3 sm:top-4 sm:left-4 z-10 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl sm:rounded-lg text-[11px] sm:text-xs pointer-events-none ${
          lighting === "evening"
            ? "bg-[#171614]/82 text-[#F7F6F3] border border-white/12"
            : "bg-white/90 text-[#171614] border border-[#171614]/10"
        }`}
      >
        <div className="font-medium leading-tight">{roomTitle}</div>
        <div className="opacity-70 mt-0.5 tabular-nums">
          Drag piece · Orbit room · {placedItems.length} items
        </div>
      </div>

      {/* Collapsible bottom control dock (solid rgba surface, no backdrop-filter over WebGL) */}
      <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-[calc(100%-24px)] md:w-max max-w-[min(940px,94vw)]">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className={`mb-1.5 inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-xl text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors ${
            lighting === "evening"
              ? "bg-[#1E1D1B]/92 text-[#F7F6F3] border-white/15 hover:bg-[#2A2825]"
              : "bg-white/95 text-[#171614] border-[#171614]/12 hover:bg-[#F7F6F3]"
          }`}
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? "Hide Controls" : "Show Controls"}
        </button>

        {dockOpen && (
          <div
            className={`w-full md:w-auto flex flex-nowrap md:flex-wrap overflow-x-auto no-scrollbar items-center md:justify-center gap-2.5 sm:gap-3 px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl md:rounded-xl border shadow-lg ${
              lighting === "evening"
                ? "bg-[#1C1B19]/95 border-white/12 text-[#F7F6F3]"
                : "bg-white/96 border-[#171614]/10 text-[#171614]"
            }`}
          >
            {/* Camera presets */}
            <div className="flex items-center gap-1 pr-2.5 sm:pr-3 border-r border-current/12 shrink-0">
              {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handlePreset(preset)}
                  className={`min-h-[38px] md:min-h-0 px-2.5 py-1.5 text-xs font-medium rounded-lg md:rounded-md whitespace-nowrap shrink-0 transition-colors ${
                    activeCam === preset
                      ? lighting === "evening"
                        ? "bg-white text-[#171614]"
                        : "bg-[#171614] text-white"
                      : "opacity-75 hover:opacity-100"
                  }`}
                >
                  {CAMERA_PRESETS[preset].label}
                </button>
              ))}
            </div>

            {/* Lighting presets */}
            <div className="flex items-center gap-1 pr-3 border-r border-current/12">
              <Sun className="w-3.5 h-3.5 opacity-60 mr-0.5 shrink-0" />
              {(Object.keys(LIGHTING_CONFIGS) as LightingPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleLighting(preset)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                    lighting === preset
                      ? "bg-[#4E5B4C] text-white"
                      : "opacity-75 hover:opacity-100"
                  }`}
                >
                  {LIGHTING_CONFIGS[preset].label}
                </button>
              ))}
            </div>

            {/* Photo wall reference toggle */}
            <button
              type="button"
              onClick={() => setShowPhotoWall((v) => !v)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 border transition-colors ${
                showPhotoWall
                  ? "bg-[#4E5B4C] text-white border-[#4E5B4C]"
                  : "border-current/20 opacity-85 hover:opacity-100"
              }`}
            >
              {showPhotoWall ? "Photo Wall: On" : "Photo Wall"}
            </button>

            {/* Snapshot export */}
            <button
              type="button"
              onClick={handleCaptureSnapshot}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 border border-current/20 opacity-85 hover:opacity-100 transition-opacity"
            >
              <Camera className="w-3.5 h-3.5" />
              Snapshot
            </button>

            {/* Selected item actions */}
            {selectedPlaced && (
              <div className="flex items-center gap-1.5 pl-3 border-l border-current/15">
                <span className="text-xs font-medium max-w-[130px] truncate">
                  {selectedPlaced.item.name}
                </span>
                <span className="text-[11px] opacity-65 tabular-nums font-mono">
                  {formatPrice(selectedPlaced.item.priceUsd)}
                </span>
                <button
                  type="button"
                  title="Rotate left"
                  onClick={() =>
                    onUpdateItem(selectedPlaced.instanceId, {
                      rotationYDeg: selectedPlaced.rotationYDeg - 15,
                    })
                  }
                  className="p-1.5 rounded-md border border-current/18 hover:bg-current/10"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Rotate right"
                  onClick={() =>
                    onUpdateItem(selectedPlaced.instanceId, {
                      rotationYDeg: selectedPlaced.rotationYDeg + 15,
                    })
                  }
                  className="p-1.5 rounded-md border border-current/18 hover:bg-current/10"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Shop item"
                  onClick={() => onShopItem(selectedPlaced.item)}
                  className="p-1.5 rounded-md border border-current/18 hover:bg-current/10"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Remove item"
                  onClick={() => onRemoveItem(selectedPlaced.instanceId)}
                  className="p-1.5 rounded-md border border-red-400/40 text-red-500 hover:bg-red-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
