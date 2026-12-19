import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  Camera,
  CameraOff,
  RotateCcw,
  RotateCw,
  Scan,
  ShoppingBag,
  Upload,
} from "lucide-react";
import type { FurnitureItem } from "../types";
import { buildFurnitureGroup, disposeObject3D } from "../lib/furniture3d";
import { formatPrice } from "../data/presets";

interface ARCameraViewProps {
  fallbackRoomImage: string;
  items: FurnitureItem[];
  onCaptureRoomForAnalysis: (dataUrl: string) => void;
  onShopItem: (item: FurnitureItem) => void;
}

export function ARCameraView({
  fallbackRoomImage,
  items,
  onCaptureRoomForAnalysis,
  onShopItem,
}: ARCameraViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string>(items[0]?.id ?? "");
  const [scale, setScale] = useState(1);
  const [yawDeg, setYawDeg] = useState(20);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetZ, setOffsetZ] = useState(0);
  const [showReticle, setShowReticle] = useState(true);
  const [capturedNotice, setCapturedNotice] = useState<string | null>(null);

  const activeItem = items.find((i) => i.id === selectedItemId) ?? items[0];

  const arRefs = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    modelHost: THREE.Group;
    reticle: THREE.Mesh;
    requestRender: () => void;
  } | null>(null);

  // Stop webcam helper
  const stopCamera = () => {
    const video = videoRef.current;
    if (video && video.srcObject instanceof MediaStream) {
      video.srcObject.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        "Live camera access is unavailable in this browser. You can upload a photo or preview AR directly over your current room image."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraActive(true);
      }
    } catch {
      setCameraError(
        "Camera permission was not granted. Showing your room photo as an AR backdrop — tap Use Camera again anytime or upload a photo."
      );
      setCameraActive(false);
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Initialize transparent WebGL AR overlay stage once
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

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
        alpha: true,
        antialias: !isSoftwareGl,
        preserveDrawingBuffer: true,
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth || 800, host.clientHeight || 500);
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      46,
      (host.clientWidth || 800) / (host.clientHeight || 500),
      0.1,
      25
    );
    camera.position.set(0, 1.38, 3.35);
    camera.lookAt(0, 0.45, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x998e7c, 1.1));
    const key = new THREE.DirectionalLight(0xfff4e0, 2.0);
    key.position.set(-2.5, 4.5, 3.0);
    scene.add(key);

    // Subtle AR floor placement ring reticle
    const reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.72, 48),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    reticle.rotation.x = -Math.PI / 2;
    reticle.position.y = 0.015;
    scene.add(reticle);

    const modelHost = new THREE.Group();
    scene.add(modelHost);

    let frameId = 0;
    const requestRender = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => {
        renderer.render(scene, camera);
      });
    };

    const ro = new ResizeObserver(() => {
      if (!host) return;
      const w = host.clientWidth || 800;
      const h = host.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(host);

    arRefs.current = { scene, camera, renderer, modelHost, reticle, requestRender };
    requestRender();

    return () => {
      ro.disconnect();
      cancelAnimationFrame(frameId);
      disposeObject3D(modelHost);
      renderer.dispose();
      arRefs.current = null;
    };
  }, []);

  // Swap 3D AR furniture model when selection or transform updates
  useEffect(() => {
    const refs = arRefs.current;
    if (!refs || !activeItem) return;

    while (refs.modelHost.children.length > 0) {
      const c = refs.modelHost.children[0];
      refs.modelHost.remove(c);
      disposeObject3D(c);
    }

    const model = buildFurnitureGroup(activeItem);
    model.scale.setScalar(scale * (activeItem.modelType === "rug" ? 0.75 : 0.95));
    model.rotation.y = THREE.MathUtils.degToRad(yawDeg);
    model.position.set(offsetX, activeItem.modelType === "wall_art" ? -0.3 : 0, offsetZ);
    refs.modelHost.add(model);

    refs.reticle.visible = showReticle;
    refs.reticle.position.set(offsetX, 0.015, offsetZ);
    refs.requestRender();
  }, [activeItem, scale, yawDeg, offsetX, offsetZ, showReticle]);

  // Direct pointer drag over AR viewport to reposition furniture across floor plane
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; ox: number; oz: number }>({
    active: false,
    startX: 0,
    startY: 0,
    ox: 0,
    oz: 0,
  });

  const handleArPointerDown = (e: React.PointerEvent) => {
    dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, ox: offsetX, oz: offsetZ };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleArPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = (e.clientX - dragRef.current.startX) * 0.006;
    const dz = (e.clientY - dragRef.current.startY) * 0.006;
    setOffsetX(Math.max(-1.8, Math.min(1.8, Number((dragRef.current.ox + dx).toFixed(2)))));
    setOffsetZ(Math.max(-1.6, Math.min(1.2, Number((dragRef.current.oz + dz).toFixed(2)))));
  };

  const handleArPointerUp = (e: React.PointerEvent) => {
    dragRef.current.active = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const captureFrameToDataUrl = (include3D: boolean): string | null => {
    const host = canvasHostRef.current;
    const w = 1280;
    const h = 720;
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    const ctx = out.getContext("2d");
    if (!ctx) return null;

    if (cameraActive && videoRef.current && videoRef.current.readyState >= 2) {
      ctx.drawImage(videoRef.current, 0, 0, w, h);
    } else {
      ctx.fillStyle = "#171614";
      ctx.fillRect(0, 0, w, h);
    }

    if (include3D && arRefs.current && host) {
      arRefs.current.renderer.render(arRefs.current.scene, arRefs.current.camera);
      ctx.drawImage(arRefs.current.renderer.domElement, 0, 0, w, h);
    }

    return out.toDataURL("image/jpeg", 0.9);
  };

  const handleSaveArSnapshot = () => {
    const refs = arRefs.current;
    if (!refs) return;
    if (cameraActive) {
      const dataUrl = captureFrameToDataUrl(true);
      if (!dataUrl) return;
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `interkraft-ar-${activeItem?.id ?? "room"}.jpg`;
      a.click();
      setCapturedNotice("AR snapshot saved.");
      window.setTimeout(() => setCapturedNotice(null), 2600);
      return;
    }

    // Fallback room image composite
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const out = document.createElement("canvas");
      out.width = 1280;
      out.height = 720;
      const ctx = out.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 1280, 720);
      refs.renderer.render(refs.scene, refs.camera);
      ctx.drawImage(refs.renderer.domElement, 0, 0, 1280, 720);
      const a = document.createElement("a");
      a.href = out.toDataURL("image/png");
      a.download = `interkraft-ar-${activeItem?.id ?? "preview"}.png`;
      a.click();
      setCapturedNotice("AR preview saved.");
      window.setTimeout(() => setCapturedNotice(null), 2600);
    };
    img.src = fallbackRoomImage;
  };

  const handleAnalyzeFromCamera = () => {
    const dataUrl = captureFrameToDataUrl(false);
    if (dataUrl && cameraActive) {
      stopCamera();
      onCaptureRoomForAnalysis(dataUrl);
    }
  };

  const handleNativeCameraFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onCaptureRoomForAnalysis(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 sm:gap-6 items-start">
      {/* Live Camera / AR Backdrop Viewport */}
      <div className="relative aspect-[3/4] sm:aspect-[16/9] min-h-[420px] w-full rounded-2xl sm:rounded-xl overflow-hidden bg-[#171614] border border-[#171614]/15">
        {/* Background: Fallback room photo when webcam isn't running */}
        {!cameraActive && (
          <img
            src={fallbackRoomImage}
            alt="AR Room Backdrop"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-92"
          />
        )}

        {/* Live phone/webcam video stream */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`absolute inset-0 w-full h-full object-cover ${cameraActive ? "block" : "hidden"}`}
        />

        {/* Subtle floor alignment overlay scrim */}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 via-black/20 to-transparent pointer-events-none" />

        {/* Interactive transparent 3D AR WebGL layer */}
        <div
          ref={canvasHostRef}
          onPointerDown={handleArPointerDown}
          onPointerMove={handleArPointerMove}
          onPointerUp={handleArPointerUp}
          className="absolute inset-0 w-full h-full cursor-move touch-none"
        />

        {/* Top-left camera controls */}
        <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-auto flex flex-wrap items-center gap-2 z-10">
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#171614] text-white text-xs font-medium hover:bg-[#2E2D2A] active:scale-[0.98] transition whitespace-nowrap shrink-0"
            >
              <Camera className="w-4 h-4" />
              Live Camera
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleAnalyzeFromCamera}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#4E5B4C] text-white text-xs font-medium hover:bg-[#3F4A3D] active:scale-[0.98] transition whitespace-nowrap shrink-0"
              >
                <Scan className="w-4 h-4" />
                Design Room
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-white/94 text-[#171614] text-xs font-medium hover:bg-white whitespace-nowrap shrink-0"
              >
                <CameraOff className="w-4 h-4" />
                Stop
              </button>
            </>
          )}

          {/* Mobile native camera fallback */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleNativeCameraFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-white/94 text-[#171614] text-xs font-medium hover:bg-white active:scale-[0.98] transition whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4" />
            Snap Photo
          </button>
        </div>

        {/* Bottom AR transform bar */}
        <div className="absolute bottom-3 inset-x-3 sm:bottom-4 sm:inset-x-4 flex flex-wrap items-center justify-between gap-2.5 z-10 px-3.5 py-2.5 rounded-2xl bg-[#171614]/88 text-[#F7F6F3] border border-white/15">
          <div className="flex items-center gap-3 flex-wrap">
            <label className="flex items-center gap-2 text-xs">
              <span className="opacity-75">Size</span>
              <input
                type="range"
                min="0.55"
                max="1.65"
                step="0.05"
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
                className="studio-slider-light w-20"
              />
            </label>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setYawDeg((d) => d - 20)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-white/20 hover:bg-white/10"
                title="Rotate left"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setYawDeg((d) => d + 20)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-white/20 hover:bg-white/10"
                title="Rotate right"
              >
                <RotateCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowReticle((v) => !v)}
                className="min-h-[40px] px-3 text-xs rounded-xl border border-white/20 hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                {showReticle ? "Hide Ring" : "Floor Ring"}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSaveArSnapshot}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-white text-[#171614] text-xs font-medium hover:bg-[#EAE7E1] active:scale-[0.98] transition whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5" />
            Save Shot
          </button>
        </div>

        {(cameraError || capturedNotice) && (
          <div className="absolute top-16 left-3 right-3 sm:left-4 max-w-md z-10 px-3.5 py-2.5 rounded-xl bg-[#171614]/90 text-[#F7F6F3] text-xs border border-white/15">
            {capturedNotice ?? cameraError}
          </div>
        )}
      </div>

      {/* AR Furniture Picker: swipeable chip carousel on mobile, stacked list on desktop */}
      <aside className="flex flex-col gap-3.5">
        <div>
          <h3 className="font-editorial text-2xl text-[#171614]">AR Piece Selector</h3>
          <p className="text-xs text-[#696660] mt-0.5">
            Drag inside the camera view to position furniture on your floor.
          </p>
        </div>

        {/* Mobile horizontal quick-select strip */}
        <div className="flex lg:hidden gap-2 overflow-x-auto no-scrollbar pb-1">
          {items.map((item) => {
            const isSelected = item.id === activeItem?.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedItemId(item.id);
                  setOffsetX(0);
                  setOffsetZ(0);
                  setScale(1);
                }}
                className={`min-h-[44px] px-3.5 py-2 rounded-2xl text-left border whitespace-nowrap shrink-0 transition-colors ${
                  isSelected
                    ? "bg-[#171614] text-white border-[#171614]"
                    : "bg-white text-[#171614] border-[#171614]/12"
                }`}
              >
                <div className="text-xs font-medium">{item.name}</div>
                <div className={`text-[11px] font-mono tabular-nums ${isSelected ? "text-white/75" : "text-[#696660]"}`}>
                  {formatPrice(item.priceUsd)}
                </div>
              </button>
            );
          })}
        </div>

        {activeItem && (
          <div className="p-4 rounded-2xl bg-white border border-[#171614]/10">
            <div className="text-xs text-[#696660]">{activeItem.category}</div>
            <div className="text-sm font-semibold text-[#171614] mt-0.5">{activeItem.name}</div>
            <div className="flex items-center gap-2 text-xs text-[#696660] mt-1 tabular-nums font-mono">
              <span>{formatPrice(activeItem.priceUsd)}</span>
              <span aria-hidden="true">·</span>
              <span>
                {activeItem.widthCm}×{activeItem.depthCm}×{activeItem.heightCm} cm
              </span>
            </div>
            <button
              type="button"
              onClick={() => onShopItem(activeItem)}
              className="mt-3 w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-3 text-xs font-medium rounded-xl bg-[#171614] text-white hover:bg-[#2E2D2A] active:scale-[0.98] transition"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Find Shopping Links
            </button>
          </div>
        )}

        <div className="hidden lg:block divide-y divide-[#171614]/10 border-t border-b border-[#171614]/10 max-h-[380px] overflow-y-auto">
          {items.map((item) => {
            const isSelected = item.id === activeItem?.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedItemId(item.id);
                  setOffsetX(0);
                  setOffsetZ(0);
                  setScale(1);
                }}
                className={`w-full text-left py-3 px-2 flex items-center justify-between gap-3 transition-colors ${
                  isSelected ? "bg-[#171614]/5" : "hover:bg-[#171614]/3"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#171614] truncate">{item.name}</div>
                  <div className="text-xs text-[#696660] truncate">{item.material}</div>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#171614] shrink-0">
                  {formatPrice(item.priceUsd)}
                </span>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
