import { useRef, useState } from "react";
import { Camera, Loader2, Upload, X } from "lucide-react";
import { SAMPLE_ROOM_PRESETS } from "../data/presets";
import type { RoomAnalysis } from "../types";

interface NewRoomModalProps {
  open: boolean;
  initialImageUrl?: string | null;
  onClose: () => void;
  onRoomReady: (payload: {
    imageUrl: string;
    analysis: RoomAnalysis;
    isPreset?: boolean;
  }) => void;
}

const STYLES = [
  "Warm Minimalist",
  "Japandi Gallery",
  "Mid-Century Modern",
  "Contemporary Classic",
  "Nordic Timber",
  "Quiet Brutalist",
];

const BUDGETS = ["Accessible", "Mid-range", "Investment"];

export function NewRoomModal({ open, initialImageUrl, onClose, onRoomReady }: NewRoomModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const camRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(initialImageUrl ?? null);
  const [stylePref, setStylePref] = useState(STYLES[0]);
  const [budgetTier, setBudgetTier] = useState(BUDGETS[1]);
  const [roomHint, setRoomHint] = useState("Auto-detect");
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const activePreview = previewUrl ?? initialImageUrl ?? null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!activePreview) {
      setError("Upload or capture a room photo first, or pick a sample room below.");
      return;
    }
    setAnalyzing(true);
    setError(null);
    try {
      // Ensure we send a base64 data URL even if a sample URL was chosen
      let imageBase64 = activePreview;
      let mimeType = "image/jpeg";
      if (!activePreview.startsWith("data:")) {
        const fetched = await fetch(activePreview);
        const blob = await fetched.blob();
        mimeType = blob.type || "image/jpeg";
        imageBase64 = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result));
          r.onerror = () => reject(new Error("Could not read room photo."));
          r.readAsDataURL(blob);
        });
      }

      const res = await fetch("/api/analyze-room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          stylePreference: stylePref,
          budgetTier,
          roomTypeHint: roomHint,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.analysis) {
        throw new Error(data?.error || "Unable to analyze this room photo.");
      }

      onRoomReady({ imageUrl: activePreview, analysis: data.analysis });
      setPreviewUrl(null);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Room analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171614]/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Design a new room"
    >
      <div
        className="w-full sm:max-w-2xl max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#F7F6F3] border border-[#171614]/12 shadow-2xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white border-b border-[#171614]/10 pt-2.5 sm:pt-0">
          <div className="w-10 h-1 bg-[#171614]/20 rounded-full mx-auto mb-1 sm:hidden" />
          <div className="flex items-center justify-between px-5 sm:px-6 py-3 sm:py-4">
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#171614]">
              Stage a New Room
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#696660] hover:text-[#171614] hover:bg-[#F7F6F3]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 flex flex-col gap-5 sm:gap-6">
          {/* Upload or Phone Camera Capture */}
          <div className="flex flex-col gap-3">
            {activePreview ? (
              <div className="relative aspect-[16/10] sm:aspect-[16/9] rounded-2xl overflow-hidden bg-[#EAE7E1] border border-[#171614]/10">
                <img
                  src={activePreview}
                  alt="Selected room"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPreviewUrl(null)}
                  className="absolute top-3 right-3 min-h-[40px] px-3.5 rounded-xl bg-white/95 text-[#171614] text-xs font-medium border border-[#171614]/12 hover:bg-white"
                >
                  Change Photo
                </button>
              </div>
            ) : (
              <div className="p-6 sm:p-8 rounded-2xl bg-white border border-dashed border-[#171614]/25 flex flex-col items-center justify-center text-center gap-4">
                <div>
                  <p className="text-sm font-medium text-[#171614]">
                    Photograph or upload your room
                  </p>
                  <p className="text-xs text-[#696660] mt-1">
                    Works best with wide eye-level shots showing floor and back wall.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row w-full sm:w-auto items-stretch sm:items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => camRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl bg-[#171614] text-white text-sm font-medium hover:bg-[#2E2D2A] active:scale-[0.98] transition whitespace-nowrap shrink-0"
                  >
                    <Camera className="w-4 h-4" />
                    Take Room Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl bg-white text-[#171614] border border-[#171614]/15 text-sm font-medium hover:border-[#171614]/40 active:scale-[0.98] transition whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-4 h-4" />
                    Upload Photo
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
            <input
              ref={camRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFile}
              className="hidden"
            />
          </div>

          {/* Preferences */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1.5 text-xs">
              <span className="text-[#696660] font-medium">Aesthetic Direction</span>
              <select
                value={stylePref}
                onChange={(e) => setStylePref(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white border border-[#171614]/15 text-sm text-[#171614] focus:outline-none focus:ring-2 focus:ring-[#4E5B4C]/35"
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-xs">
              <span className="text-[#696660] font-medium">Budget Tier</span>
              <select
                value={budgetTier}
                onChange={(e) => setBudgetTier(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white border border-[#171614]/15 text-sm text-[#171614] focus:outline-none focus:ring-2 focus:ring-[#4E5B4C]/35"
              >
                {BUDGETS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-xs">
              <span className="text-[#696660] font-medium">Room Type</span>
              <select
                value={roomHint}
                onChange={(e) => setRoomHint(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white border border-[#171614]/15 text-sm text-[#171614] focus:outline-none focus:ring-2 focus:ring-[#4E5B4C]/35"
              >
                {["Auto-detect", "Living Room", "Bedroom", "Studio Loft", "Dining Room", "Home Office"].map(
                  (r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  )
                )}
              </select>
            </label>
          </div>

          {error && (
            <div className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#171614]/10">
            <span className="text-xs text-[#696660]">
              Generates 3 design concepts & 8 draggable pieces
            </span>
            <button
              type="button"
              disabled={analyzing}
              onClick={handleAnalyze}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#171614] text-white text-sm font-medium hover:bg-[#2E2D2A] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {analyzing && <Loader2 className="w-4 h-4 animate-spin" />}
              {analyzing ? "Analyzing Room…" : "Generate Interior Plan"}
            </button>
          </div>

          {/* Instant sample room presets */}
          <div className="pt-4 border-t border-[#171614]/10">
            <div className="text-xs font-medium text-[#696660] mb-3">
              Or start immediately with an empty architectural room
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SAMPLE_ROOM_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onRoomReady({
                      imageUrl: preset.imageUrl,
                      analysis: preset.analysis,
                      isPreset: true,
                    });
                    setPreviewUrl(null);
                    onClose();
                  }}
                  className="text-left group rounded-lg overflow-hidden bg-white border border-[#171614]/10 hover:border-[#171614]/40 transition-colors"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-[#EAE7E1]">
                    <img
                      src={preset.imageUrl}
                      alt={preset.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="px-3 py-2">
                    <div className="text-xs font-semibold text-[#171614]">{preset.label}</div>
                    <div className="text-[11px] text-[#696660] tabular-nums">{preset.dimensions}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
