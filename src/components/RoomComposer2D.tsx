import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Eye,
  FlipHorizontal,
  Grid3X3,
  RotateCcw,
  RotateCw,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import type { FurnitureItem, PlacedItem } from "../types";
import { FurnitureCutout } from "./FurnitureCutout";
import { formatPrice } from "../data/presets";

interface RoomComposer2DProps {
  roomTitle: string;
  imageUrl: string;
  placedItems: PlacedItem[];
  selectedInstanceId: string | null;
  onSelect: (instanceId: string | null) => void;
  onUpdateItem: (instanceId: string, patch: Partial<PlacedItem>) => void;
  onRemoveItem: (instanceId: string) => void;
  onDuplicateItem: (instanceId: string) => void;
  onDropCatalogItem: (item: FurnitureItem, xPct: number, yPct: number) => void;
  onShopItem: (item: FurnitureItem) => void;
}

export function RoomComposer2D({
  roomTitle,
  imageUrl,
  placedItems,
  selectedInstanceId,
  onSelect,
  onUpdateItem,
  onRemoveItem,
  onDuplicateItem,
  onDropCatalogItem,
  onShopItem,
}: RoomComposer2DProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [showGrid, setShowGrid] = useState(false);
  const [showEmptyOnly, setShowEmptyOnly] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragOrigin = useRef<{ startX: number; startY: number; origXPct: number; origYPct: number }>({
    startX: 0,
    startY: 0,
    origXPct: 50,
    origYPct: 70,
  });

  const sortedItems = [...placedItems].sort((a, b) => a.zIndex - b.zIndex);
  const selected = placedItems.find((p) => p.instanceId === selectedInstanceId) ?? null;

  const handlePointerDownItem = (e: React.PointerEvent, placed: PlacedItem) => {
    e.stopPropagation();
    onSelect(placed.instanceId);
    setDraggingId(placed.instanceId);
    dragOrigin.current = {
      startX: e.clientX,
      startY: e.clientY,
      origXPct: placed.xPct,
      origYPct: placed.yPct,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMoveItem = (e: React.PointerEvent, placed: PlacedItem) => {
    if (draggingId !== placed.instanceId || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const dxPct = ((e.clientX - dragOrigin.current.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragOrigin.current.startY) / rect.height) * 100;
    const nextX = Math.max(8, Math.min(92, dragOrigin.current.origXPct + dxPct));
    const nextY = Math.max(16, Math.min(94, dragOrigin.current.origYPct + dyPct));
    // Sync approximate 3D room coordinates from 2D stage position
    const x3D = Number((((nextX - 50) / 42) * 2.6).toFixed(2));
    const z3D = Number((((nextY - 62) / 30) * 1.8).toFixed(2));
    onUpdateItem(placed.instanceId, {
      xPct: Number(nextX.toFixed(1)),
      yPct: Number(nextY.toFixed(1)),
      x3D,
      z3D,
    });
  };

  const handlePointerUpItem = (e: React.PointerEvent) => {
    if (!draggingId) return;
    setDraggingId(null);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // already released
    }
  };

  const handleStageDragOver = (e: React.DragEvent) => {
    if (e.dataTransfer.types.includes("application/x-atelier-item")) {
      e.preventDefault();
      setIsDragOver(true);
    }
  };

  const handleStageDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const raw = e.dataTransfer.getData("application/x-atelier-item");
    if (!raw || !stageRef.current) return;
    try {
      const item = JSON.parse(raw) as FurnitureItem;
      const rect = stageRef.current.getBoundingClientRect();
      const xPct = Math.max(12, Math.min(88, ((e.clientX - rect.left) / rect.width) * 100));
      const yPct = Math.max(20, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
      onDropCatalogItem(item, Number(xPct.toFixed(1)), Number(yPct.toFixed(1)));
    } catch {
      // ignore invalid drag payload
    }
  };

  const handleExportPng = async () => {
    const stage = stageRef.current;
    if (!stage) return;
    const width = 1280;
    const height = 720;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const loadImg = (src: string) =>
      new Promise<HTMLImageElement | null>((resolve) => {
        const im = new Image();
        im.crossOrigin = "anonymous";
        im.onload = () => resolve(im);
        im.onerror = () => resolve(null);
        im.src = src;
      });

    const bgImg = await loadImg(imageUrl);
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, width, height);
    }

    const stageRect = stage.getBoundingClientRect();
    const itemNodes = Array.from(stage.querySelectorAll<HTMLElement>("[data-placed-id]"));
    const sorted = [...sortedItems];

    for (const placed of sorted) {
      const node = itemNodes.find((n) => n.dataset.placedId === placed.instanceId);
      if (!node) continue;
      const nodeRect = node.getBoundingClientRect();
      const cx = ((placed.xPct / 100) * width);
      const cy = ((placed.yPct / 100) * height);
      const drawW = (nodeRect.width / Math.max(1, stageRect.width)) * width;
      const drawH = (nodeRect.height / Math.max(1, stageRect.height)) * height;

      let imgEl: HTMLImageElement | null = null;
      if (placed.item.imageUrl) {
        imgEl = await loadImg(placed.item.imageUrl);
      } else {
        const svg = node.querySelector("svg");
        if (svg) {
          const serialized = new XMLSerializer().serializeToString(svg);
          imgEl = await loadImg(
            `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`
          );
        }
      }

      if (imgEl) {
        ctx.save();
        ctx.translate(cx, cy - drawH * 0.12);
        ctx.rotate((placed.rotation2D * Math.PI) / 180);
        if (placed.flipX) ctx.scale(-1, 1);
        ctx.globalAlpha = placed.opacity;
        if (placed.item.imageUrl) {
          ctx.globalCompositeOperation = "multiply";
        }
        ctx.drawImage(imgEl, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
      }
    }

    ctx.fillStyle = "rgba(23,22,20,0.72)";
    ctx.fillRect(0, height - 38, width, 38);
    ctx.fillStyle = "#F7F6F3";
    ctx.font = "500 14px sans-serif";
    const total = placedItems.reduce((sum, p) => sum + p.item.priceUsd, 0);
    ctx.fillText(
      `interkraft — ${roomTitle}  ·  ${placedItems.length} furniture items  ·  Est. ${formatPrice(total)}`,
      20,
      height - 14
    );
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${roomTitle.toLowerCase().replace(/\s+/g, "-")}-room.png`;
    link.click();
  };

  const computeBaseWidthPx = (item: FurnitureItem) => {
    if (item.modelType === "rug") return 340;
    if (item.modelType === "sofa") return 280;
    if (item.modelType === "bed") return 265;
    if (item.modelType === "dining_table") return 235;
    if (item.modelType === "sideboard") return 205;
    if (item.modelType === "coffee_table") return 180;
    if (item.modelType === "bookshelf") return 155;
    if (item.modelType === "wall_art") return 165;
    if (item.modelType === "floor_lamp") return 145;
    if (item.modelType === "plant") return 145;
    if (item.modelType === "armchair") return 140;
    return 105;
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Compact stage utility strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#696660]">
          <span>Drag furniture onto the photo</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{placedItems.length} placed</span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-medium rounded-xl border whitespace-nowrap shrink-0 transition-colors ${
              showGrid
                ? "bg-[#171614] text-white border-[#171614]"
                : "bg-white text-[#171614] border-[#171614]/12 hover:border-[#171614]/30"
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            Grid
          </button>

          <button
            type="button"
            onPointerDown={() => setShowEmptyOnly(true)}
            onPointerUp={() => setShowEmptyOnly(false)}
            onPointerLeave={() => setShowEmptyOnly(false)}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-medium rounded-xl bg-white text-[#171614] border border-[#171614]/12 hover:border-[#171614]/30 whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
            Before
          </button>

          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-medium rounded-xl bg-white text-[#171614] border border-[#171614]/12 hover:border-[#171614]/30 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
        </div>
      </div>

      {/* Main interactive room stage */}
      <div
        ref={stageRef}
        onClick={() => onSelect(null)}
        onDragOver={handleStageDragOver}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleStageDrop}
        className={`relative w-full aspect-[16/9] rounded-xl overflow-hidden bg-[#EAE7E1] border select-none touch-none transition-colors ${
          isDragOver ? "border-[#4E5B4C] ring-2 ring-[#4E5B4C]/30" : "border-[#171614]/10"
        }`}
      >
        <img
          src={imageUrl}
          alt={roomTitle}
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />

        {/* Perspective floor alignment grid */}
        {showGrid && (
          <div
            className="absolute inset-x-0 bottom-0 h-[52%] pointer-events-none opacity-65 studio-floor-grid"
            style={{
              transform: "perspective(520px) rotateX(48deg)",
              transformOrigin: "bottom center",
            }}
          />
        )}

        {/* Placed draggable furniture items */}
        {!showEmptyOnly &&
          sortedItems.map((placed) => {
            const isSelected = placed.instanceId === selectedInstanceId;
            const baseW = computeBaseWidthPx(placed.item);
            return (
              <div
                key={placed.instanceId}
                data-placed-id={placed.instanceId}
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(placed.instanceId);
                }}
                onPointerDown={(e) => handlePointerDownItem(e, placed)}
                onPointerMove={(e) => handlePointerMoveItem(e, placed)}
                onPointerUp={handlePointerUpItem}
                style={{
                  left: `${placed.xPct}%`,
                  top: `${placed.yPct}%`,
                  width: `clamp(72px, ${(baseW / 10).toFixed(1)}%, ${baseW * 1.4}px)`,
                  zIndex: placed.zIndex,
                  opacity: placed.opacity,
                  transform: `translate(-50%, -62%) scale(${placed.scale}) rotate(${placed.rotation2D}deg) scaleX(${
                    placed.flipX ? -1 : 1
                  })`,
                }}
                className={`absolute cursor-move transition-shadow ${
                  isSelected
                    ? "ring-1 ring-[#4E5B4C] ring-offset-2 ring-offset-transparent rounded-md"
                    : "hover:ring-1 hover:ring-[#171614]/35 rounded-md"
                }`}
              >
                <FurnitureCutout
                  item={placed.item}
                  blendOnCanvas={Boolean(placed.item.imageUrl)}
                  className="w-full h-auto pointer-events-none drop-shadow-[0_12px_18px_rgba(23,22,20,0.22)]"
                />
              </div>
            );
          })}

        {isDragOver && (
          <div className="absolute inset-0 bg-[#4E5B4C]/12 flex items-center justify-center pointer-events-none">
            <span className="px-4 py-2 rounded-lg bg-[#171614] text-white text-xs font-medium">
              Drop furniture here
            </span>
          </div>
        )}
      </div>

      {/* Contextual selected item inspector bar */}
      {selected ? (
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 rounded-xl bg-white border border-[#171614]/10">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#171614] truncate">{selected.item.name}</div>
            <div className="flex items-center gap-2 text-xs text-[#696660] mt-0.5 tabular-nums">
              <span>{selected.item.material}</span>
              <span aria-hidden="true">·</span>
              <span>
                {selected.item.widthCm}×{selected.item.depthCm} cm
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{formatPrice(selected.item.priceUsd)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-[#696660]">
              <span>Scale</span>
              <input
                type="range"
                min="0.45"
                max="1.75"
                step="0.05"
                value={selected.scale}
                onChange={(e) =>
                  onUpdateItem(selected.instanceId, { scale: Number(e.target.value) })
                }
                className="studio-slider w-20"
              />
            </label>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
              <button
                type="button"
                title="Tilt left"
                onClick={() =>
                  onUpdateItem(selected.instanceId, {
                    rotation2D: selected.rotation2D - 5,
                    rotationYDeg: selected.rotationYDeg - 15,
                  })
                }
                className="min-w-[42px] min-h-[42px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-xl sm:rounded-md border border-[#171614]/12 hover:bg-[#F7F6F3] shrink-0"
              >
                <RotateCcw className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
              <button
                type="button"
                title="Tilt right"
                onClick={() =>
                  onUpdateItem(selected.instanceId, {
                    rotation2D: selected.rotation2D + 5,
                    rotationYDeg: selected.rotationYDeg + 15,
                  })
                }
                className="min-w-[42px] min-h-[42px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-xl sm:rounded-md border border-[#171614]/12 hover:bg-[#F7F6F3] shrink-0"
              >
                <RotateCw className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
              <button
                type="button"
                title="Flip horizontal"
                onClick={() => onUpdateItem(selected.instanceId, { flipX: !selected.flipX })}
                className="min-w-[42px] min-h-[42px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-xl sm:rounded-md border border-[#171614]/12 hover:bg-[#F7F6F3] shrink-0"
              >
                <FlipHorizontal className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
              <button
                type="button"
                title="Bring forward"
                onClick={() => onUpdateItem(selected.instanceId, { zIndex: selected.zIndex + 2 })}
                className="min-w-[42px] min-h-[42px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-xl sm:rounded-md border border-[#171614]/12 hover:bg-[#F7F6F3] shrink-0"
              >
                <ArrowUp className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
              <button
                type="button"
                title="Send backward"
                onClick={() =>
                  onUpdateItem(selected.instanceId, { zIndex: Math.max(1, selected.zIndex - 2) })
                }
                className="min-w-[42px] min-h-[42px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-xl sm:rounded-md border border-[#171614]/12 hover:bg-[#F7F6F3] shrink-0"
              >
                <ArrowDown className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
              <button
                type="button"
                title="Duplicate"
                onClick={() => onDuplicateItem(selected.instanceId)}
                className="min-w-[42px] min-h-[42px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-xl sm:rounded-md border border-[#171614]/12 hover:bg-[#F7F6F3] shrink-0"
              >
                <Copy className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onShopItem(selected.item)}
                className="inline-flex items-center gap-1.5 min-h-[42px] sm:min-h-[34px] px-3.5 text-xs font-medium rounded-xl sm:rounded-md bg-[#171614] text-white hover:bg-[#2E2D2A] whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Shop
              </button>
              <button
                type="button"
                title="Remove"
                onClick={() => onRemoveItem(selected.instanceId)}
                className="min-w-[42px] min-h-[42px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-xl sm:rounded-md border border-red-200 text-red-700 hover:bg-red-50 shrink-0"
              >
                <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="px-4 py-2.5 rounded-xl bg-white/70 border border-[#171614]/8 text-xs text-[#696660]">
          Click any placed piece to resize, rotate, reorder layers, or find real retail links.
        </div>
      )}
    </div>
  );
}
