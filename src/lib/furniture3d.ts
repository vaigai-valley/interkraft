import * as THREE from "three";
import type { FurnitureItem } from "../types";

export const ROOM_WIDTH = 6.8;
export const ROOM_DEPTH = 5.4;
export const ROOM_HEIGHT = 3.1;

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function adjustHex(hex: string, factor: number): string {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function createWoodFloorTexture(baseHex: string, maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 32;
  const plankW = 128;
  for (let row = 0; row < 512 / plankH; row++) {
    const offset = row % 2 === 0 ? 0 : plankW / 2;
    for (let col = -1; col < 512 / plankW + 1; col++) {
      const shade = 0.92 + ((Math.sin(row * 17.3 + col * 31.7) + 1) / 2) * 0.14;
      ctx.fillStyle = adjustHex(baseHex, shade);
      ctx.fillRect(col * plankW + offset, row * plankH, plankW - 1, plankH - 1);

      ctx.strokeStyle = adjustHex(baseHex, 0.78);
      ctx.lineWidth = 1;
      ctx.strokeRect(col * plankW + offset, row * plankH, plankW - 1, plankH - 1);

      // Fine wood grain lines
      ctx.strokeStyle = adjustHex(baseHex, shade * 0.93);
      for (let g = 0; g < 3; g++) {
        ctx.beginPath();
        const gy = row * plankH + 6 + g * 8;
        ctx.moveTo(col * plankW + offset + 2, gy);
        ctx.lineTo(col * plankW + offset + plankW - 4, gy + (g % 2 === 0 ? 1.5 : -1));
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2.5);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createPlasterTexture(baseHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 256;
    const py = Math.abs(y) * 256;
    const r = 10 + (i % 18);
    const alpha = 0.035;
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(30,28,24,${alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

export function createRugTexture(baseHex: string, borderHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle weave striations
  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.045)";
    ctx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = "rgba(0,0,0,0.025)";
    ctx.fillRect(x, 0, 1, 256);
  }

  // Border framing
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 232, 232);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createArtworkTexture(bgHex: string, inkHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 192);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 192);

  ctx.fillStyle = inkHex;
  ctx.globalAlpha = 0.88;
  ctx.fillRect(36, 32, 54, 122);
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.arc(166, 86, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.fillRect(98, 124, 118, 14);
  ctx.fillRect(108, 42, 22, 68);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, "rgba(18,16,14,0.34)");
  grad.addColorStop(0.55, "rgba(18,16,14,0.14)");
  grad.addColorStop(1, "rgba(18,16,14,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let cachedShadowTex: THREE.CanvasTexture | null = null;
function getContactShadow(w: number, d: number, opacity = 0.55): THREE.Mesh {
  if (!cachedShadowTex) {
    cachedShadowTex = createContactShadowTexture();
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.18, d * 1.18),
    new THREE.MeshBasicMaterial({
      map: cachedShadowTex,
      transparent: true,
      opacity,
      depthWrite: false,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.008;
  return mesh;
}

function setShadowFlags(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function makeRoundedBox(w: number, h: number, d: number, r = 0.04): THREE.ExtrudeGeometry {
  const radius = Math.min(r, w / 2.2, d / 2.2);
  const shape = new THREE.Shape();
  const hw = w / 2 - radius;
  const hd = d / 2 - radius;
  shape.moveTo(-hw, -d / 2);
  shape.lineTo(hw, -d / 2);
  shape.quadraticCurveTo(w / 2, -d / 2, w / 2, -hd);
  shape.lineTo(w / 2, hd);
  shape.quadraticCurveTo(w / 2, d / 2, hw, d / 2);
  shape.lineTo(-hw, d / 2);
  shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, hd);
  shape.lineTo(-w / 2, -hd);
  shape.quadraticCurveTo(-w / 2, -d / 2, -hw, -d / 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: true,
    bevelThickness: Math.min(0.025, h * 0.25),
    bevelSize: Math.min(0.025, radius * 0.6),
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

export function buildFurnitureGroup(item: FurnitureItem): THREE.Group {
  const group = new THREE.Group();
  const w = Math.max(0.32, item.widthCm / 100);
  const d = Math.max(0.18, item.depthCm / 100);
  const h = Math.max(0.02, item.heightCm / 100);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(item.colorHex),
    roughness: item.modelType === "floor_lamp" ? 0.28 : 0.82,
    metalness: item.modelType === "floor_lamp" ? 0.82 : 0.04,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(item.accentHex),
    roughness: item.modelType === "sideboard" ? 0.35 : 0.55,
    metalness: item.modelType === "sideboard" || item.modelType === "bookshelf" ? 0.58 : 0.12,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc2a66e,
    roughness: 0.26,
    metalness: 0.88,
  });

  switch (item.modelType) {
    case "sofa": {
      // Sculptural curved-back low sofa with plinth base, segmented cushions, and bolster arms
      const plinth = new THREE.Mesh(makeRoundedBox(w * 0.94, 0.11, d * 0.9, 0.1), accentMat);
      plinth.position.y = 0.06;
      group.add(plinth);

      const seatDeck = new THREE.Mesh(makeRoundedBox(w * 0.96, 0.28, d * 0.88, 0.16), primaryMat);
      seatDeck.position.y = 0.25;
      group.add(seatDeck);

      const cushionCount = 3;
      const cw = (w * 0.78) / cushionCount;
      for (let i = 0; i < cushionCount; i++) {
        const cushion = new THREE.Mesh(makeRoundedBox(cw - 0.02, 0.14, d * 0.74, 0.08), primaryMat);
        cushion.position.set(-w * 0.39 + cw * (i + 0.5), 0.39, 0.05);
        group.add(cushion);
      }

      const backrest = new THREE.Mesh(makeRoundedBox(w * 0.98, h * 0.62, d * 0.28, 0.18), primaryMat);
      backrest.position.set(0, 0.44, -d * 0.34);
      group.add(backrest);

      // Curved bolster arms
      const armGeo = new THREE.CylinderGeometry(0.14, 0.15, d * 0.74, 16);
      armGeo.rotateX(Math.PI / 2);
      const leftArm = new THREE.Mesh(armGeo, primaryMat);
      leftArm.position.set(-w * 0.43, 0.48, 0.02);
      const rightArm = new THREE.Mesh(armGeo, primaryMat);
      rightArm.position.set(w * 0.43, 0.48, 0.02);
      group.add(leftArm, rightArm);

      // Accent throw pillows
      const pillowMat = new THREE.MeshStandardMaterial({
        color: adjustHex(item.accentHex, 1.35),
        roughness: 0.9,
      });
      const p1 = new THREE.Mesh(makeRoundedBox(0.32, 0.3, 0.11, 0.04), pillowMat);
      p1.position.set(-w * 0.29, 0.56, -d * 0.16);
      p1.rotation.set(-0.22, 0.38, 0.08);
      const p2 = new THREE.Mesh(makeRoundedBox(0.32, 0.3, 0.11, 0.04), pillowMat);
      p2.position.set(w * 0.29, 0.56, -d * 0.16);
      p2.rotation.set(-0.22, -0.35, -0.06);
      group.add(p1, p2);

      group.add(getContactShadow(w, d, 0.55));
      setShadowFlags(group, true, true);
      break;
    }

    case "armchair": {
      // Sculpted walnut frame legs & arms with deep linen cushions
      const legGeo = new THREE.CylinderGeometry(0.022, 0.017, 0.46, 10);
      const legOffsets: Array<[number, number, number]> = [
        [-w * 0.41, d * 0.32, -0.08],
        [w * 0.41, d * 0.32, -0.08],
        [-w * 0.41, -d * 0.32, 0.18],
        [w * 0.41, -d * 0.32, 0.18],
      ];
      for (const [lx, lz, tilt] of legOffsets) {
        const leg = new THREE.Mesh(legGeo, accentMat);
        leg.position.set(lx, 0.23, lz);
        leg.rotation.x = tilt;
        group.add(leg);
      }

      const armGeo = new THREE.BoxGeometry(0.055, 0.045, d * 0.72);
      const leftArm = new THREE.Mesh(armGeo, accentMat);
      leftArm.position.set(-w * 0.41, 0.54, 0.0);
      leftArm.rotation.x = 0.05;
      const rightArm = new THREE.Mesh(armGeo, accentMat);
      rightArm.position.set(w * 0.41, 0.54, 0.0);
      rightArm.rotation.x = 0.05;
      group.add(leftArm, rightArm);

      const postGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8);
      const lp = new THREE.Mesh(postGeo, accentMat);
      lp.position.set(-w * 0.41, 0.44, d * 0.3);
      const rp = new THREE.Mesh(postGeo, accentMat);
      rp.position.set(w * 0.41, 0.44, d * 0.3);
      group.add(lp, rp);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.06, d * 0.68), accentMat);
      rail.position.set(0, 0.31, 0);
      group.add(rail);

      const seat = new THREE.Mesh(makeRoundedBox(w * 0.78, 0.14, d * 0.7, 0.05), primaryMat);
      seat.position.set(0, 0.41, 0.04);
      seat.rotation.x = -0.05;
      group.add(seat);

      const back = new THREE.Mesh(makeRoundedBox(w * 0.76, h * 0.52, 0.13, 0.05), primaryMat);
      back.position.set(0, 0.61, -d * 0.26);
      back.rotation.x = -0.24;
      group.add(back);

      group.add(getContactShadow(w, d, 0.48));
      setShadowFlags(group, true, true);
      break;
    }

    case "coffee_table": {
      const top = new THREE.Mesh(makeRoundedBox(w, 0.055, d, 0.06), primaryMat);
      top.position.y = h - 0.028;
      group.add(top);

      const pedestal = new THREE.Mesh(makeRoundedBox(w * 0.52, h - 0.055, d * 0.56, 0.05), accentMat);
      pedestal.position.y = (h - 0.055) / 2;
      group.add(pedestal);

      // Decorative stacked art books + stoneware bowl
      const book1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.032, 0.21),
        new THREE.MeshStandardMaterial({ color: 0xe6e1d7, roughness: 0.7 })
      );
      book1.position.set(-w * 0.18, h + 0.016, 0.04);
      book1.rotation.y = 0.18;
      const book2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.23, 0.026, 0.17),
        new THREE.MeshStandardMaterial({ color: 0x383530, roughness: 0.65 })
      );
      book2.position.set(-w * 0.18, h + 0.045, 0.03);
      book2.rotation.y = 0.08;

      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.065, 0.06, 20),
        new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.58 })
      );
      bowl.position.set(w * 0.2, h + 0.03, -0.04);
      group.add(book1, book2, bowl);

      group.add(getContactShadow(w, d, 0.45));
      setShadowFlags(group, true, true);
      break;
    }

    case "side_table": {
      const r = Math.min(w, d) / 2;
      const profile = [
        new THREE.Vector2(r * 0.75, 0),
        new THREE.Vector2(r * 0.7, h * 0.1),
        new THREE.Vector2(r * 0.36, h * 0.48),
        new THREE.Vector2(r * 0.56, h * 0.88),
        new THREE.Vector2(r, h * 0.92),
        new THREE.Vector2(r, h),
        new THREE.Vector2(0, h),
      ];
      const lathe = new THREE.Mesh(new THREE.LatheGeometry(profile, 28), primaryMat);
      group.add(lathe);

      const candle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.08, 14),
        new THREE.MeshStandardMaterial({ color: 0xf4efe5, roughness: 0.55 })
      );
      candle.position.set(0.04, h + 0.04, -0.02);
      group.add(candle);

      group.add(getContactShadow(w, d, 0.4));
      setShadowFlags(group, true, true);
      break;
    }

    case "floor_lamp": {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.04, 24), primaryMat);
      base.position.y = 0.02;
      group.add(base);

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.04, 0),
        new THREE.Vector3(0, h * 0.62, 0.04),
        new THREE.Vector3(0, h * 0.92, 0.36),
        new THREE.Vector3(0, h * 0.98, 0.72),
        new THREE.Vector3(0, h * 0.86, 0.96),
      ]);
      const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.014, 10, false), primaryMat);
      group.add(stem);

      const shade = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
        primaryMat
      );
      shade.material.side = THREE.DoubleSide;
      shade.position.set(0, h * 0.78, 0.96);
      group.add(shade);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 16, 12),
        new THREE.MeshStandardMaterial({
          color: 0xfff3d8,
          emissive: 0xffd28a,
          emissiveIntensity: 1.4,
          roughness: 0.2,
        })
      );
      bulb.position.set(0, h * 0.79, 0.96);
      group.add(bulb);

      group.add(getContactShadow(0.55, 0.55, 0.42));
      setShadowFlags(group, true, false);
      break;
    }

    case "rug": {
      const tex = createRugTexture(item.colorHex, item.accentHex);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.96,
        metalness: 0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.016, d), mat);
      mesh.position.y = 0.012;
      group.add(mesh);
      setShadowFlags(group, false, true);
      break;
    }

    case "sideboard": {
      const legH = 0.2;
      const bodyH = h - legH;
      const body = new THREE.Mesh(makeRoundedBox(w, bodyH, d, 0.025), primaryMat);
      body.position.y = legH + bodyH / 2;
      group.add(body);

      // Slatted front door accents
      const slats = 10;
      const slatGeo = new THREE.BoxGeometry(0.014, bodyH * 0.82, 0.016);
      for (let i = 0; i < slats; i++) {
        const sx = -w * 0.44 + (i / (slats - 1)) * (w * 0.88);
        const slat = new THREE.Mesh(slatGeo, new THREE.MeshStandardMaterial({ color: adjustHex(item.colorHex, 0.78), roughness: 0.75 }));
        slat.position.set(sx, legH + bodyH / 2, d / 2 + 0.008);
        group.add(slat);
      }

      // Legs with brass ferrules
      const legGeo = new THREE.CylinderGeometry(0.022, 0.016, legH, 10);
      const legPos = [
        [-w * 0.42, d * 0.32],
        [w * 0.42, d * 0.32],
        [-w * 0.42, -d * 0.32],
        [w * 0.42, -d * 0.32],
      ];
      for (const [lx, lz] of legPos) {
        const leg = new THREE.Mesh(legGeo, primaryMat);
        leg.position.set(lx, legH / 2, lz);
        group.add(leg);
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.016, 0.04, 10), brassMat);
        tip.position.set(lx, 0.02, lz);
        group.add(tip);
      }

      // Brass vase accent on top
      const vaseProfile = [
        new THREE.Vector2(0.055, 0),
        new THREE.Vector2(0.09, 0.1),
        new THREE.Vector2(0.04, 0.24),
        new THREE.Vector2(0.048, 0.28),
      ];
      const vase = new THREE.Mesh(
        new THREE.LatheGeometry(vaseProfile, 18),
        new THREE.MeshStandardMaterial({ color: 0xded7cb, roughness: 0.42 })
      );
      vase.position.set(-w * 0.28, h, 0);
      group.add(vase);

      group.add(getContactShadow(w, d, 0.45));
      setShadowFlags(group, true, true);
      break;
    }

    case "dining_table": {
      const topShape = new THREE.Shape();
      topShape.absellipse(0, 0, w / 2, d / 2, 0, Math.PI * 2, false, 0);
      const topGeo = new THREE.ExtrudeGeometry(topShape, {
        depth: 0.045,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 2,
      });
      topGeo.rotateX(-Math.PI / 2);
      const top = new THREE.Mesh(topGeo, primaryMat);
      top.position.y = h - 0.05;
      group.add(top);

      const colGeo = new THREE.CylinderGeometry(0.11, 0.14, h - 0.05, 18);
      const colL = new THREE.Mesh(colGeo, accentMat);
      colL.position.set(-w * 0.26, (h - 0.05) / 2, 0);
      const colR = new THREE.Mesh(colGeo, accentMat);
      colR.position.set(w * 0.26, (h - 0.05) / 2, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.52, 0.07, 0.07), accentMat);
      bar.position.set(0, 0.16, 0);
      group.add(colL, colR, bar);

      group.add(getContactShadow(w, d, 0.42));
      setShadowFlags(group, true, true);
      break;
    }

    case "plant": {
      const potProfile = [
        new THREE.Vector2(0.16, 0),
        new THREE.Vector2(0.24, 0.18),
        new THREE.Vector2(0.22, 0.38),
        new THREE.Vector2(0.18, 0.46),
        new THREE.Vector2(0.15, 0.46),
      ];
      const potMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(item.accentHex), roughness: 0.78 });
      const pot = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 22), potMat);
      group.add(pot);

      const soil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 0.04, 16),
        new THREE.MeshStandardMaterial({ color: 0x3b3127, roughness: 0.96 })
      );
      soil.position.y = 0.42;
      group.add(soil);

      const barkMat = new THREE.MeshStandardMaterial({ color: 0x5d4b3c, roughness: 0.92 });
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.42, 0),
        new THREE.Vector3(0.03, 0.85, 0.02),
        new THREE.Vector3(-0.02, 1.25, -0.02),
      ]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 14, 0.024, 8, false), barkMat));

      const leafMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(item.colorHex),
        roughness: 0.65,
      });
      const leafMatAlt = new THREE.MeshStandardMaterial({
        color: adjustHex(item.colorHex, 1.15),
        roughness: 0.62,
      });

      const clusters: Array<[number, number, number, number]> = [
        [0, h * 0.85, 0, 0.24],
        [0.18, h * 0.76, 0.14, 0.19],
        [-0.2, h * 0.78, 0.1, 0.2],
        [0.12, h * 0.72, -0.18, 0.18],
        [-0.14, h * 0.88, -0.12, 0.17],
        [0.06, h * 0.94, 0.08, 0.16],
        [-0.06, h * 0.69, 0.2, 0.15],
      ];
      clusters.forEach(([cx, cy, cz, cr], idx) => {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), idx % 2 === 0 ? leafMat : leafMatAlt);
        puff.scale.set(1.05, 0.72, 1.0);
        puff.position.set(cx, cy, cz);
        group.add(puff);
      });

      group.add(getContactShadow(0.65, 0.65, 0.42));
      setShadowFlags(group, true, true);
      break;
    }

    case "wall_art": {
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, 0.045),
        new THREE.MeshStandardMaterial({ color: 0x3b3127, roughness: 0.55 })
      );
      frame.position.y = 1.65;
      group.add(frame);

      const artTex = createArtworkTexture(item.colorHex, item.accentHex);
      const canvasMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w - 0.08, h - 0.08),
        new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.88 })
      );
      canvasMesh.position.set(0, 1.65, 0.025);
      group.add(canvasMesh);
      setShadowFlags(group, true, false);
      break;
    }

    case "bed": {
      const frame = new THREE.Mesh(makeRoundedBox(w, 0.24, d, 0.05), accentMat);
      frame.position.y = 0.12;
      group.add(frame);

      const headboard = new THREE.Mesh(makeRoundedBox(w + 0.06, h, 0.14, 0.06), primaryMat);
      headboard.position.set(0, h / 2, -d / 2 + 0.07);
      group.add(headboard);

      const mattress = new THREE.Mesh(
        makeRoundedBox(w * 0.92, 0.24, d * 0.9, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xf4f1eb, roughness: 0.92 })
      );
      mattress.position.set(0, 0.34, 0.04);
      group.add(mattress);

      const duvet = new THREE.Mesh(
        makeRoundedBox(w * 0.94, 0.2, d * 0.62, 0.08),
        primaryMat
      );
      duvet.position.set(0, 0.38, d * 0.18);
      group.add(duvet);

      const pillowGeo = makeRoundedBox(w * 0.36, 0.14, 0.36, 0.06);
      const pL = new THREE.Mesh(pillowGeo, new THREE.MeshStandardMaterial({ color: 0xfaf7f2, roughness: 0.92 }));
      pL.position.set(-w * 0.22, 0.51, -d * 0.28);
      pL.rotation.x = 0.2;
      const pR = new THREE.Mesh(pillowGeo, new THREE.MeshStandardMaterial({ color: 0xfaf7f2, roughness: 0.92 }));
      pR.position.set(w * 0.22, 0.51, -d * 0.28);
      pR.rotation.x = 0.2;
      group.add(pL, pR);

      group.add(getContactShadow(w, d, 0.5));
      setShadowFlags(group, true, true);
      break;
    }

    case "bookshelf": {
      const postGeo = new THREE.BoxGeometry(0.032, h, 0.032);
      const posts = [
        [-w / 2 + 0.02, -d / 2 + 0.02],
        [w / 2 - 0.02, -d / 2 + 0.02],
        [-w / 2 + 0.02, d / 2 - 0.02],
        [w / 2 - 0.02, d / 2 - 0.02],
      ];
      for (const [px, pz] of posts) {
        const post = new THREE.Mesh(postGeo, primaryMat);
        post.position.set(px, h / 2, pz);
        group.add(post);
      }

      const shelfCount = 5;
      const bookColors = [0x4e5b4c, 0xd8d1c5, 0x2e2d2b, 0x8f7e68, 0xc3b5a1];
      for (let s = 0; s < shelfCount; s++) {
        const sy = 0.18 + (s / (shelfCount - 1)) * (h - 0.34);
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.028, d - 0.02), accentMat);
        shelf.position.y = sy;
        group.add(shelf);

        if (s < shelfCount - 1) {
          for (let b = 0; b < 4; b++) {
            const bh = 0.2 + ((s * 3 + b) % 3) * 0.03;
            const book = new THREE.Mesh(
              new THREE.BoxGeometry(0.045, bh, 0.2),
              new THREE.MeshStandardMaterial({ color: bookColors[(s + b) % bookColors.length], roughness: 0.78 })
            );
            book.position.set(-w * 0.3 + b * 0.055 + (s % 2) * 0.36, sy + 0.014 + bh / 2, 0);
            group.add(book);
          }
        }
      }

      group.add(getContactShadow(w, d, 0.42));
      setShadowFlags(group, true, true);
      break;
    }
  }

  return group;
}

export function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if ("map" in m && m.map instanceof THREE.Texture) {
          m.map.dispose();
        }
        m.dispose();
      }
    }
  });
}
