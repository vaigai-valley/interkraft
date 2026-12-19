import { useEffect, useState } from "react";
import { ArrowUpRight, Loader2, RefreshCw, X } from "lucide-react";
import type { FurnitureItem, ShopLookupResult } from "../types";
import { buildRetailSearchUrl, formatPrice } from "../data/presets";
import { FurnitureCutout } from "./FurnitureCutout";

interface ShopDrawerProps {
  item: FurnitureItem | null;
  styleName: string;
  cachedResult?: ShopLookupResult;
  onSaveCache: (itemId: string, result: ShopLookupResult) => void;
  onClose: () => void;
}

export function ShopDrawer({
  item,
  styleName,
  cachedResult,
  onSaveCache,
  onClose,
}: ShopDrawerProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ShopLookupResult | null>(null);

  const fetchRetailLinks = async (target: FurnitureItem) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/shop-item", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemName: target.name,
          material: target.material,
          category: target.category,
          maxPrice: target.priceUsd,
          style: styleName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Could not load retail links.");
      }
      const next: ShopLookupResult = {
        summary: data.summary || "",
        sources: Array.isArray(data.sources) ? data.sources : [],
        fetchedAt: Date.now(),
      };
      setResult(next);
      onSaveCache(target.id, next);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not load retail links.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!item) return;
    if (cachedResult) {
      setResult(cachedResult);
      setError(null);
      return;
    }
    setResult(null);
    void fetchRetailLinks(item);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id]);

  if (!item) return null;

  const googleShopUrl = buildRetailSearchUrl(item);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-[#171614]/40 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping links"
    >
      <div
        className="w-full sm:max-w-md max-h-[88dvh] sm:max-h-none sm:h-full rounded-t-3xl sm:rounded-none bg-[#F7F6F3] border-t sm:border-t-0 sm:border-l border-[#171614]/12 shadow-2xl flex flex-col overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white border-b border-[#171614]/10 pt-2.5 sm:pt-0">
          <div className="w-10 h-1 bg-[#171614]/20 rounded-full mx-auto mb-1 sm:hidden" />
          <div className="flex items-center justify-between px-5 sm:px-6 py-3 sm:py-4">
            <h3 className="font-editorial text-2xl text-[#171614]">Retail Sourcing</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#696660] hover:text-[#171614] hover:bg-[#F7F6F3]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-6">
          {/* Selected piece summary */}
          <div className="flex gap-4 items-center">
            <div className="w-24 h-20 rounded-lg bg-white border border-[#171614]/8 flex items-center justify-center p-2 shrink-0">
              <FurnitureCutout item={item} className="w-full h-full" />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-[#696660]">
                {item.category} · {item.material}
              </div>
              <div className="text-base font-semibold text-[#171614] leading-snug mt-0.5">
                {item.name}
              </div>
              <div className="flex items-center gap-2 text-xs text-[#696660] mt-1 font-mono tabular-nums">
                <span className="text-[#171614] font-medium">{formatPrice(item.priceUsd)}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {item.widthCm}×{item.depthCm}×{item.heightCm} cm
                </span>
              </div>
            </div>
          </div>

          <p className="text-sm text-[#4A4843] leading-relaxed">{item.rationale}</p>

          <a
            href={googleShopUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#171614] text-white text-sm font-medium hover:bg-[#2E2D2A] transition-colors"
          >
            Compare on Google Shopping
            <ArrowUpRight className="w-4 h-4" />
          </a>

          {/* Live grounded retail lookup */}
          <div className="pt-4 border-t border-[#171614]/10 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-[#171614]">Live Retailer Matches</h4>
              <button
                type="button"
                disabled={loading}
                onClick={() => void fetchRetailLinks(item)}
                className="inline-flex items-center gap-1.5 text-xs text-[#696660] hover:text-[#171614] disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>

            {loading && (
              <div className="py-8 flex flex-col items-center justify-center gap-2 text-xs text-[#696660]">
                <Loader2 className="w-5 h-5 animate-spin text-[#4E5B4C]" />
                <span>Searching current online retailers…</span>
              </div>
            )}

            {error && !loading && (
              <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
                {error}
              </div>
            )}

            {!loading && result && (
              <div className="flex flex-col gap-4">
                {result.sources.length > 0 && (
                  <div className="divide-y divide-[#171614]/10 border-t border-b border-[#171614]/10">
                    {result.sources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-3 flex items-center justify-between gap-3 group"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#171614] group-hover:text-[#4E5B4C] truncate transition-colors">
                            {src.title}
                          </div>
                          <div className="text-xs text-[#696660] truncate">{src.domain}</div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[#696660] group-hover:text-[#4E5B4C] shrink-0" />
                      </a>
                    ))}
                  </div>
                )}

                {result.summary && (
                  <div className="text-xs text-[#4A4843] leading-relaxed whitespace-pre-line">
                    {result.summary}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
