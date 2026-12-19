import { useState } from "react";
import type { FurnitureItem } from "../types";

interface FurnitureCutoutProps {
  item: FurnitureItem;
  className?: string;
  usePhotoIfAvailable?: boolean;
  blendOnCanvas?: boolean;
}

function shade(hex: string, factor: number): string {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function FurnitureCutout({
  item,
  className = "",
  usePhotoIfAvailable = true,
  blendOnCanvas = false,
}: FurnitureCutoutProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (usePhotoIfAvailable && item.imageUrl && !imgFailed) {
    return (
      <img
        src={item.imageUrl}
        alt={item.name}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setImgFailed(true)}
        className={`select-none object-contain ${blendOnCanvas ? "mix-blend-multiply" : ""} ${className}`}
      />
    );
  }

  const c = item.colorHex || "#DDD8CE";
  const a = item.accentHex || "#5E4C3C";
  const light = shade(c, 1.09);
  const dark = shade(c, 0.78);
  const aDark = shade(a, 0.72);

  return (
    <svg
      viewBox="0 0 240 160"
      className={`select-none ${className}`}
      role="img"
      aria-label={item.name}
    >
      <defs>
        <radialGradient id={`sh-${item.id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#141311" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#141311" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`body-${item.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={light} />
          <stop offset="100%" stopColor={dark} />
        </linearGradient>
      </defs>

      {item.modelType !== "wall_art" && (
        <ellipse
          cx="120"
          cy={item.modelType === "rug" ? 105 : 138}
          rx={item.modelType === "rug" ? 112 : 84}
          ry={item.modelType === "rug" ? 28 : 11}
          fill={`url(#sh-${item.id})`}
        />
      )}

      {item.modelType === "sofa" && (
        <g>
          <rect x="34" y="122" width="172" height="12" rx="6" fill={aDark} />
          <path d="M24 88 Q24 44 120 42 Q216 44 216 88 L212 122 L28 122 Z" fill={`url(#body-${item.id})`} />
          <path d="M40 96 Q120 88 200 96 L204 122 L36 122 Z" fill={light} stroke={dark} strokeWidth="0.8" />
          <line x1="92" y1="50" x2="92" y2="122" stroke={dark} strokeOpacity="0.35" strokeWidth="1" />
          <line x1="148" y1="50" x2="148" y2="122" stroke={dark} strokeOpacity="0.35" strokeWidth="1" />
          <rect x="44" y="64" width="32" height="28" rx="6" fill={a} transform="rotate(-7 60 78)" />
          <rect x="164" y="64" width="32" height="28" rx="6" fill={a} transform="rotate(7 180 78)" />
        </g>
      )}

      {item.modelType === "armchair" && (
        <g>
          <path d="M72 136 L82 96 M168 136 L158 96 M86 132 L92 102 M154 132 L148 102" stroke={a} strokeWidth="6" strokeLinecap="round" />
          <rect x="78" y="88" width="84" height="16" rx="4" fill={aDark} />
          <rect x="82" y="42" width="76" height="50" rx="10" fill={`url(#body-${item.id})`} />
          <rect x="74" y="82" width="92" height="22" rx="8" fill={light} stroke={dark} strokeWidth="0.8" />
          <path d="M68 78 Q120 74 172 78" stroke={a} strokeWidth="7" strokeLinecap="round" fill="none" />
        </g>
      )}

      {item.modelType === "coffee_table" && (
        <g>
          <rect x="76" y="102" width="88" height="32" rx="4" fill={a} />
          <polygon points="36,92 204,92 192,108 48,108" fill={light} stroke={dark} strokeWidth="1" />
          <rect x="48" y="100" width="144" height="8" rx="2" fill={dark} />
          <rect x="68" y="86" width="34" height="6" rx="1" fill="#ECE7DC" />
          <rect x="72" y="81" width="26" height="5" rx="1" fill="#32302C" />
          <ellipse cx="152" cy="88" rx="14" ry="5" fill="#D5CEC1" />
        </g>
      )}

      {item.modelType === "side_table" && (
        <g>
          <path d="M98 134 C94 114, 108 106, 108 82 L132 82 C132 106, 146 114, 142 134 Z" fill={dark} />
          <ellipse cx="120" cy="82" rx="36" ry="10" fill={light} stroke={dark} strokeWidth="1" />
          <ellipse cx="120" cy="134" rx="24" ry="6" fill={a} opacity="0.5" />
          <rect x="114" y="66" width="12" height="14" rx="2" fill="#F4EFE5" />
        </g>
      )}

      {item.modelType === "floor_lamp" && (
        <g>
          <ellipse cx="82" cy="136" rx="22" ry="6" fill={aDark} />
          <path d="M82 134 L82 62 C82 22, 142 18, 168 48" fill="none" stroke={c} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M144 58 A24 24 0 0 1 192 58 Z" fill={`url(#body-${item.id})`} />
          <ellipse cx="168" cy="58" rx="24" ry="5" fill="#FFF3D6" opacity="0.9" />
          <ellipse cx="168" cy="70" rx="28" ry="12" fill="#FFE6B0" opacity="0.2" />
        </g>
      )}

      {item.modelType === "rug" && (
        <g>
          <polygon points="48,74 192,74 228,128 12,128" fill={`url(#body-${item.id})`} stroke={a} strokeWidth="3" />
          <polygon points="62,82 178,82 206,120 34,120" fill="none" stroke={light} strokeWidth="1.5" strokeDasharray="4 3" />
        </g>
      )}

      {item.modelType === "sideboard" && (
        <g>
          <line x1="48" y1="112" x2="44" y2="136" stroke={aDark} strokeWidth="5" strokeLinecap="round" />
          <line x1="192" y1="112" x2="196" y2="136" stroke={aDark} strokeWidth="5" strokeLinecap="round" />
          <rect x="30" y="64" width="180" height="48" rx="3" fill={`url(#body-${item.id})`} />
          {[56, 82, 108, 134, 160, 186].map((x) => (
            <line key={x} x1={x} y1="68" x2={x} y2="108" stroke={dark} strokeWidth="1.6" />
          ))}
          <rect x="28" y="60" width="184" height="6" rx="2" fill={light} />
          <path d="M58 60 L62 42 Q66 36 72 42 L76 60 Z" fill="#E3DDD2" />
        </g>
      )}

      {item.modelType === "dining_table" && (
        <g>
          <rect x="74" y="84" width="18" height="50" rx="5" fill={a} />
          <rect x="148" y="84" width="18" height="50" rx="5" fill={a} />
          <rect x="86" y="114" width="68" height="6" rx="2" fill={aDark} />
          <ellipse cx="120" cy="80" rx="94" ry="18" fill={light} stroke={dark} strokeWidth="1" />
          <path d="M26 80 A94 18 0 0 0 214 80 L214 86 A94 18 0 0 1 26 86 Z" fill={dark} />
        </g>
      )}

      {item.modelType === "plant" && (
        <g>
          <path d="M98 136 L94 108 L146 108 L142 136 Z" fill={a} />
          <ellipse cx="120" cy="108" rx="26" ry="5" fill={aDark} />
          <path d="M120 108 Q118 82 122 52" stroke="#5A4839" strokeWidth="4" fill="none" />
          <circle cx="120" cy="48" r="22" fill={c} />
          <circle cx="98" cy="60" r="18" fill={dark} />
          <circle cx="144" cy="58" r="19" fill={light} />
          <circle cx="114" cy="36" r="16" fill={light} />
          <circle cx="136" cy="42" r="14" fill={c} />
        </g>
      )}

      {item.modelType === "wall_art" && (
        <g>
          <rect x="52" y="18" width="136" height="114" fill="#171614" opacity="0.14" transform="translate(4 6)" />
          <rect x="52" y="18" width="136" height="114" fill={c} stroke="#363029" strokeWidth="5" />
          <rect x="74" y="38" width="32" height="72" fill={a} opacity="0.88" />
          <circle cx="142" cy="68" r="24" fill={a} opacity="0.72" />
          <rect x="108" y="96" width="58" height="8" fill={a} opacity="0.92" />
        </g>
      )}

      {item.modelType === "bed" && (
        <g>
          <rect x="34" y="36" width="172" height="60" rx="10" fill={dark} />
          <rect x="30" y="92" width="180" height="42" rx="6" fill={a} />
          <rect x="38" y="76" width="164" height="42" rx="8" fill={light} />
          <rect x="38" y="96" width="164" height="28" rx="6" fill={`url(#body-${item.id})`} />
          <rect x="56" y="62" width="54" height="24" rx="7" fill="#FAF7F2" stroke={dark} strokeWidth="0.6" />
          <rect x="130" y="62" width="54" height="24" rx="7" fill="#FAF7F2" stroke={dark} strokeWidth="0.6" />
        </g>
      )}

      {item.modelType === "bookshelf" && (
        <g>
          <rect x="66" y="18" width="108" height="118" fill="none" stroke={c} strokeWidth="4" />
          {[42, 66, 90, 114].map((y) => (
            <line key={y} x1="66" y1={y} x2="174" y2={y} stroke={a} strokeWidth="3.5" />
          ))}
          <rect x="78" y="26" width="6" height="15" fill="#4E5B4C" />
          <rect x="86" y="24" width="7" height="17" fill="#B59B79" />
          <rect x="128" y="50" width="8" height="15" fill="#2A2927" />
          <rect x="138" y="48" width="7" height="17" fill="#D5CEC1" />
          <rect x="82" y="72" width="18" height="17" rx="6" fill="#D5CEC1" />
          <rect x="140" y="96" width="6" height="17" fill="#4E5B4C" />
        </g>
      )}
    </svg>
  );
}
