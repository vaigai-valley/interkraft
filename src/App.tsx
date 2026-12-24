import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bookmark,
  Box,
  Building2,
  Camera,
  LayoutGrid,
  Loader2,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import type {
  ActiveView,
  FurnitureCategory,
  FurnitureItem,
  PlacedItem,
  RoomAnalysis,
  SavedRoomProject,
  ShopLookupResult,
} from "./types";
import {
  buildRetailSearchUrl,
  EXTRA_CATALOG_ITEMS,
  formatPrice,
  HERO_SHOWCASE_IMAGE,
  recommendationsToPlacedItems,
  SAMPLE_ROOM_PRESETS,
} from "./data/presets";
import { RoomComposer2D } from "./components/RoomComposer2D";
import { Room3DPreview } from "./components/Room3DPreview";
import { ARCameraView } from "./components/ARCameraView";
import { FurnitureCutout } from "./components/FurnitureCutout";
import { ShopDrawer } from "./components/ShopDrawer";
import { NewRoomModal } from "./components/NewRoomModal";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { OfflineBanner } from "./components/OfflineBanner";
import { AboutCompanyView } from "./components/AboutCompanyView";
import { COMPANY_INFO } from "./data/company";

const STORAGE_KEY = "atelier_form_saved_projects_v1";

const CATEGORIES: Array<"All" | FurnitureCategory> = [
  "All",
  "Seating",
  "Tables",
  "Lighting",
  "Textiles",
  "Storage",
  "Decor",
];

function loadSavedProjects(): SavedRoomProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const defaultPreset = SAMPLE_ROOM_PRESETS[0];

  const [activeView, setActiveView] = useState<ActiveView>("studio");
  const [roomImageUrl, setRoomImageUrl] = useState<string>(defaultPreset.imageUrl);
  const [analysis, setAnalysis] = useState<RoomAnalysis>(defaultPreset.analysis);
  const [activeConceptId, setActiveConceptId] = useState<string>(
    defaultPreset.analysis.designConcepts[0]?.id ?? ""
  );
  const [placedItems, setPlacedItems] = useState<PlacedItem[]>(() =>
    recommendationsToPlacedItems(defaultPreset.analysis.recommendations)
  );
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<"All" | FurnitureCategory>("All");

  // Modals & drawers
  const [newRoomOpen, setNewRoomOpen] = useState(false);
  const [pendingCameraPhoto, setPendingCameraPhoto] = useState<string | null>(null);
  const [shopItem, setShopItem] = useState<FurnitureItem | null>(null);
  const [shopCache, setShopCache] = useState<Record<string, ShopLookupResult>>({});

  // Styling advice state
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceText, setAdviceText] = useState<string | null>(null);
  const [adviceError, setAdviceError] = useState<string | null>(null);

  // Saved projects
  const [savedProjects, setSavedProjects] = useState<SavedRoomProject[]>(loadSavedProjects);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedProjects.slice(0, 10)));
    } catch {
      // ignore storage quota errors
    }
  }, [savedProjects]);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0 });
    const viewMeta: Record<ActiveView, { title: string; description: string }> = {
      studio: {
        title: "Interkraft Interiors — Modern Furniture, Polycarbonate Sheets & AR Room Studio | Chennai",
        description:
          "Interkraft Interiors (est. 2017, Thirumullaivoyul, Chennai & Tiruvallur) — Specialist in ultimate modern furniture, polycarbonate sheets, roof panels, joinery, and construction materials. Preview spaces with our interactive 2D, 3D & live AR room design studio.",
      },
      preview3d: {
        title: "3D Room Preview | Interkraft Interiors",
        description:
          "Explore your staged interior layout in an interactive 3D room preview powered by Interkraft Interiors.",
      },
      ar: {
        title: "Live AR Camera Preview | Interkraft Interiors",
        description:
          "Visualize furniture placement directly in your space with the Interkraft Interiors live AR camera mode.",
      },
      shop: {
        title: "Specification & Shop List | Interkraft Interiors",
        description:
          "Review dimensions, materials, estimated pricing, and sourcing links for your Interkraft Interiors room plan.",
      },
      about: {
        title: "About Interkraft Interiors — Company Profile, Product Range & HSN Codes",
        description:
          "Founded by Mr. Natesa Achari Mohan in 2017 (GSTIN: 33AGNPM9834F1Z3), Interkraft Interiors manufactures polycarbonate sheets, roof panels, joinery, panels/boards/tiles, glassware, hardware fasteners, and plastic sheets in Tiruvallur & Chennai, Tamil Nadu.",
      },
    };
    const meta = viewMeta[activeView];
    document.title = meta.title;
    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) {
      descTag.setAttribute("content", meta.description);
    }
  }, [activeView]);

  const activeConcept = useMemo(
    () =>
      analysis.designConcepts.find((c) => c.id === activeConceptId) ??
      analysis.designConcepts[0],
    [analysis.designConcepts, activeConceptId]
  );

  const catalogItems = useMemo(() => {
    const baseIds = new Set(analysis.recommendations.map((i) => i.id));
    const extras = EXTRA_CATALOG_ITEMS.filter((i) => !baseIds.has(i.id));
    return [...analysis.recommendations, ...extras];
  }, [analysis.recommendations]);

  const filteredCatalog = useMemo(() => {
    if (categoryFilter === "All") return catalogItems;
    return catalogItems.filter((item) => item.category === categoryFilter);
  }, [catalogItems, categoryFilter]);

  const totalBudget = useMemo(
    () => placedItems.reduce((sum, p) => sum + p.item.priceUsd, 0),
    [placedItems]
  );

  const handleUpdateItem = (instanceId: string, patch: Partial<PlacedItem>) => {
    setPlacedItems((prev) =>
      prev.map((p) => (p.instanceId === instanceId ? { ...p, ...patch } : p))
    );
  };

  const handleRemoveItem = (instanceId: string) => {
    setPlacedItems((prev) => prev.filter((p) => p.instanceId !== instanceId));
    if (selectedInstanceId === instanceId) {
      setSelectedInstanceId(null);
    }
  };

  const handleDuplicateItem = (instanceId: string) => {
    setPlacedItems((prev) => {
      const target = prev.find((p) => p.instanceId === instanceId);
      if (!target) return prev;
      const clone: PlacedItem = {
        ...target,
        instanceId: `${target.item.id}-${Date.now()}`,
        xPct: Math.min(86, target.xPct + 4),
        yPct: Math.min(88, target.yPct + 3),
        x3D: Math.min(2.6, target.x3D + 0.5),
        z3D: Math.min(2.0, target.z3D + 0.35),
        zIndex: target.zIndex + 1,
      };
      setSelectedInstanceId(clone.instanceId);
      return [...prev, clone];
    });
  };

  const handlePlaceItem = (item: FurnitureItem, xPct?: number, yPct?: number) => {
    const px = xPct ?? item.suggested2D.xPct;
    const py = yPct ?? item.suggested2D.yPct;
    const newPlaced: PlacedItem = {
      instanceId: `${item.id}-${Date.now()}`,
      item,
      xPct: px,
      yPct: py,
      scale: item.suggested2D.scale,
      rotation2D: 0,
      flipX: false,
      zIndex: placedItems.length > 0 ? Math.max(...placedItems.map((p) => p.zIndex)) + 1 : 10,
      x3D: Number((((px - 50) / 42) * 2.5).toFixed(2)),
      z3D: Number((((py - 62) / 30) * 1.6).toFixed(2)),
      rotationYDeg: item.suggested3D.rotationDeg,
      opacity: 1,
    };
    setPlacedItems((prev) => [...prev, newPlaced]);
    setSelectedInstanceId(newPlaced.instanceId);
  };

  const handleRoomReady = (payload: { imageUrl: string; analysis: RoomAnalysis }) => {
    setRoomImageUrl(payload.imageUrl);
    setAnalysis(payload.analysis);
    setActiveConceptId(payload.analysis.designConcepts[0]?.id ?? "");
    setPlacedItems(recommendationsToPlacedItems(payload.analysis.recommendations));
    setSelectedInstanceId(null);
    setAdviceText(null);
    setAdviceError(null);
    setPendingCameraPhoto(null);
    setActiveView("studio");
  };

  const handleSaveProject = () => {
    const entry: SavedRoomProject = {
      id: `proj-${Date.now()}`,
      name: analysis.roomTitle,
      imageUrl: roomImageUrl.startsWith("data:") ? roomImageUrl : roomImageUrl,
      analysis,
      activeConceptId,
      placedItems,
      updatedAt: Date.now(),
    };
    setSavedProjects((prev) => [entry, ...prev].slice(0, 8));
    setSaveNotice("Room saved to your studio library.");
    window.setTimeout(() => setSaveNotice(null), 2600);
  };

  const handleLoadProject = (proj: SavedRoomProject) => {
    setRoomImageUrl(proj.imageUrl);
    setAnalysis(proj.analysis);
    setActiveConceptId(proj.activeConceptId);
    setPlacedItems(proj.placedItems);
    setSelectedInstanceId(null);
    setActiveView("studio");
  };

  const handleAskAdvice = async () => {
    setAdviceLoading(true);
    setAdviceError(null);
    try {
      const res = await fetch("/api/design-advice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomTitle: analysis.roomTitle,
          roomType: analysis.roomType,
          placedItems: placedItems.map((p) => ({
            name: p.item.name,
            category: p.item.category,
            priceUsd: p.item.priceUsd,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not load layout advice.");
      setAdviceText(data.advice || "");
    } catch (err: unknown) {
      setAdviceError(err instanceof Error ? err.message : "Could not load layout advice.");
    } finally {
      setAdviceLoading(false);
    }
  };

  const handleApplyPresetLayout = () => {
    setPlacedItems(recommendationsToPlacedItems(analysis.recommendations));
    setSelectedInstanceId(null);
  };

  const navItems: Array<{
    id: ActiveView;
    label: string;
    mobileLabel: string;
    Icon: typeof LayoutGrid;
  }> = [
    { id: "studio", label: "Studio", mobileLabel: "Studio", Icon: LayoutGrid },
    { id: "preview3d", label: "3D Preview", mobileLabel: "3D View", Icon: Box },
    { id: "ar", label: "AR Camera", mobileLabel: "AR Cam", Icon: Camera },
    { id: "shop", label: "Shop List", mobileLabel: "Shop", Icon: ShoppingBag },
    { id: "about", label: "About", mobileLabel: "About", Icon: Building2 },
  ];

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[#F7F6F3] text-[#171614]">
      {/* Compact Top App Bar (52px mobile / 64px desktop) */}
      <header className="shrink-0 relative z-30 bg-[#F7F6F3] border-b border-[#171614]/10 pt-safe">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-[52px] md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Brand Logo */}
          <button
            type="button"
            onClick={() => setActiveView("studio")}
            aria-label="Interkraft Interiors Home"
            className="flex items-center shrink-0 focus:outline-none"
          >
            <img
              src="/interkraft-logo.png"
              alt="Interkraft Interiors"
              className="h-9 sm:h-10 md:h-11 w-auto object-contain block"
            />
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveView(nav.id)}
                className={`py-1 whitespace-nowrap shrink-0 border-b transition-colors ${
                  activeView === nav.id
                    ? "text-[#171614] border-[#171614]"
                    : "text-[#696660] border-transparent hover:text-[#171614]"
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Install App + New Room */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => {
                setPendingCameraPhoto(null);
                setNewRoomOpen(true);
              }}
              className="min-h-[38px] md:min-h-[40px] px-3.5 md:px-4 rounded-xl md:rounded-lg bg-[#171614] text-white text-xs sm:text-sm font-medium hover:bg-[#2E2D2A] active:scale-[0.98] transition whitespace-nowrap shrink-0"
            >
              New Room
            </button>
          </div>
        </div>
      </header>

      <div
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden no-scrollbar app-scroll-region"
      >
        <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 pt-5 pb-8 md:py-8">
        {/* STUDIO VIEW */}
        {activeView === "studio" && (
          <div className="flex flex-col gap-10">
            {/* Editorial Room Header & Design Direction */}
            <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#171614]/10">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-xs text-[#696660] mb-2">
                  <span>{analysis.roomType}</span>
                  <span aria-hidden="true">·</span>
                  <span>{placedItems.length} pieces staged</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatPrice(totalBudget)} est.</span>
                </div>
                <h1 className="font-editorial text-4xl sm:text-5xl font-medium tracking-tight text-[#171614] leading-[1.06]">
                  {analysis.roomTitle}
                </h1>
                <p className="text-sm text-[#57544F] leading-relaxed mt-3 max-w-[65ch]">
                  {analysis.architectureSummary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveView("preview3d")}
                  className="px-4 py-2 rounded-lg bg-white border border-[#171614]/15 text-xs font-medium text-[#171614] hover:border-[#171614]/40 whitespace-nowrap shrink-0"
                >
                  Open 3D View
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView("ar")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-[#171614]/15 text-xs font-medium text-[#171614] hover:border-[#171614]/40 whitespace-nowrap shrink-0"
                >
                  <Camera className="w-3.5 h-3.5" />
                  AR Camera
                </button>
                <button
                  type="button"
                  onClick={handleSaveProject}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4E5B4C] text-white text-xs font-medium hover:bg-[#3F4A3D] whitespace-nowrap shrink-0"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  Save Room
                </button>
              </div>
            </section>

            {saveNotice && (
              <div className="px-4 py-2 rounded-lg bg-[#4E5B4C]/10 border border-[#4E5B4C]/25 text-xs text-[#2E382D]">
                {saveNotice}
              </div>
            )}

            {/* Main Studio Grid: Interactive 2D Room Composer + Furniture Catalog */}
            <section className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-8 items-start">
              <div className="flex flex-col gap-6">
                <RoomComposer2D
                  roomTitle={analysis.roomTitle}
                  imageUrl={roomImageUrl}
                  placedItems={placedItems}
                  selectedInstanceId={selectedInstanceId}
                  onSelect={setSelectedInstanceId}
                  onUpdateItem={handleUpdateItem}
                  onRemoveItem={handleRemoveItem}
                  onDuplicateItem={handleDuplicateItem}
                  onDropCatalogItem={(item, xPct, yPct) => handlePlaceItem(item, xPct, yPct)}
                  onShopItem={(item) => setShopItem(item)}
                />

                {/* 3 Curated Design Concepts Strip */}
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-editorial text-2xl text-[#171614]">Interior Concepts</h2>
                    <button
                      type="button"
                      onClick={handleApplyPresetLayout}
                      className="text-xs text-[#696660] hover:text-[#171614] underline underline-offset-4"
                    >
                      Reset layout
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {analysis.designConcepts.map((concept) => {
                      const active = concept.id === activeConcept?.id;
                      return (
                        <button
                          key={concept.id}
                          type="button"
                          onClick={() => setActiveConceptId(concept.id)}
                          className={`text-left p-4 rounded-xl border transition-colors ${
                            active
                              ? "bg-white border-[#171614]"
                              : "bg-white/60 border-[#171614]/10 hover:border-[#171614]/30"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 mb-3">
                            {concept.palette.slice(0, 4).map((hex) => (
                              <span
                                key={hex}
                                className="w-5 h-5 rounded-full border border-[#171614]/10"
                                style={{ backgroundColor: hex }}
                                title={hex}
                              />
                            ))}
                          </div>
                          <div className="text-sm font-semibold text-[#171614]">{concept.name}</div>
                          <div className="text-xs text-[#696660] mt-0.5">{concept.subtitle}</div>
                          <p className="text-xs text-[#57544F] leading-relaxed mt-2">
                            {concept.description}
                          </p>
                          <div className="text-[11px] text-[#696660] mt-3">
                            {concept.materials.join(" · ")}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Furniture Recommendation & Drag Catalog */}
              <aside className="flex flex-col gap-4 xl:sticky xl:top-20">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-editorial text-2xl text-[#171614]">Furniture Picks</h2>
                  <span className="text-xs text-[#696660] tabular-nums">
                    {filteredCatalog.length} items
                  </span>
                </div>

                {/* Interactive Category Filter Buttons (swipeable row on mobile) */}
                <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5 pb-0.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`min-h-[40px] sm:min-h-0 px-3.5 sm:px-2.5 sm:py-1 text-xs font-medium rounded-xl sm:rounded-md whitespace-nowrap shrink-0 transition-colors ${
                        categoryFilter === cat
                          ? "bg-[#171614] text-white"
                          : "bg-white text-[#696660] border border-[#171614]/10 hover:text-[#171614]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col divide-y divide-[#171614]/10 border-t border-b border-[#171614]/10 max-h-[600px] overflow-y-auto show-scrollbar pr-1.5">
                  {filteredCatalog.map((item) => (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("application/x-atelier-item", JSON.stringify(item));
                        e.dataTransfer.effectAllowed = "copy";
                      }}
                      className="py-3.5 flex gap-3.5 items-center group cursor-grab active:cursor-grabbing"
                    >
                      <div className="w-20 h-16 rounded-lg bg-white border border-[#171614]/8 flex items-center justify-center p-1.5 shrink-0">
                        <FurnitureCutout item={item} className="w-full h-full" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] text-[#696660]">
                          {item.category} · {item.widthCm} cm wide
                        </div>
                        <div className="text-sm font-semibold text-[#171614] truncate">
                          {item.name}
                        </div>
                        <div className="text-xs font-mono tabular-nums text-[#4A4843] mt-0.5">
                          {formatPrice(item.priceUsd)}
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handlePlaceItem(item)}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-md bg-[#171614] text-white text-[11px] font-medium hover:bg-[#2E2D2A] whitespace-nowrap"
                        >
                          <Plus className="w-3 h-3" />
                          Place
                        </button>
                        <button
                          type="button"
                          onClick={() => setShopItem(item)}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#171614]/15 text-[#171614] text-[11px] font-medium hover:border-[#171614]/40 whitespace-nowrap"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          Shop
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Layout Critique Request */}
                <div className="pt-2 flex flex-col gap-2.5">
                  <button
                    type="button"
                    disabled={adviceLoading}
                    onClick={handleAskAdvice}
                    className="w-full px-4 py-2.5 rounded-lg bg-white border border-[#171614]/15 text-xs font-medium text-[#171614] hover:border-[#171614]/40 inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {adviceLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {adviceLoading ? "Reviewing Layout…" : "Review My Layout"}
                  </button>

                  {adviceError && (
                    <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                      {adviceError}
                    </div>
                  )}
                  {adviceText && (
                    <div className="text-xs text-[#4A4843] leading-relaxed whitespace-pre-line bg-white border border-[#171614]/10 rounded-lg p-3.5">
                      {adviceText}
                    </div>
                  )}
                </div>
              </aside>
            </section>

            {/* Saved Room Library */}
            {savedProjects.length > 0 && (
              <section className="pt-8 border-t border-[#171614]/10">
                <h2 className="font-editorial text-2xl sm:text-3xl text-[#171614] mb-4">
                  Saved Rooms
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {savedProjects.map((proj) => (
                    <div
                      key={proj.id}
                      className="rounded-xl overflow-hidden bg-white border border-[#171614]/10 flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadProject(proj)}
                        className="aspect-[16/10] overflow-hidden bg-[#EAE7E1] block text-left"
                      >
                        <img
                          src={proj.imageUrl}
                          alt={proj.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                        />
                      </button>
                      <div className="p-3.5 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleLoadProject(proj)}
                          className="min-w-0 text-left"
                        >
                          <div className="text-sm font-semibold text-[#171614] truncate">
                            {proj.name}
                          </div>
                          <div className="text-xs text-[#696660] tabular-nums">
                            {proj.placedItems.length} items
                          </div>
                        </button>
                        <button
                          type="button"
                          title="Delete saved room"
                          onClick={() =>
                            setSavedProjects((prev) => prev.filter((item) => item.id !== proj.id))
                          }
                          className="p-1.5 text-[#696660] hover:text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Editorial Showcase Reference */}
            <section className="pt-8 border-t border-[#171614]/10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
              <div className="rounded-xl overflow-hidden bg-[#EAE7E1] min-h-[260px]">
                <img
                  src={HERO_SHOWCASE_IMAGE}
                  alt="Completed sunlit living room designed in interkraft"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-center gap-4 py-4">
                <div className="text-xs text-[#696660]">How It Works</div>
                <h2 className="font-editorial text-3xl sm:text-4xl text-[#171614] leading-tight">
                  From an empty room photo to a shoppable 3D plan.
                </h2>
                <p className="text-sm text-[#57544F] leading-relaxed max-w-[54ch]">
                  Photograph any room on your phone or upload an existing photo. interkraft maps
                  the lighting and proportions, suggests coordinated furniture pieces, lets you
                  arrange everything in 2D and 3D, test placement live with AR camera mode, and
                  pull verified online retail links when you are ready to buy.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setNewRoomOpen(true)}
                    className="px-5 py-2.5 rounded-lg bg-[#171614] text-white text-sm font-medium hover:bg-[#2E2D2A] whitespace-nowrap shrink-0"
                  >
                    Upload Your Room
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView("ar")}
                    className="px-5 py-2.5 rounded-lg bg-white border border-[#171614]/15 text-[#171614] text-sm font-medium hover:border-[#171614]/40 whitespace-nowrap shrink-0"
                  >
                    Try AR Camera
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* 3D PREVIEW VIEW */}
        {activeView === "preview3d" && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-editorial text-3xl sm:text-4xl text-[#171614]">
                  3D Spatial Preview
                </h1>
                <p className="text-sm text-[#696660] mt-1">
                  Every item staged in your 2D studio syncs live into this interactive room model.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView("studio")}
                className="px-4 py-2 rounded-lg bg-white border border-[#171614]/15 text-xs font-medium text-[#171614] hover:border-[#171614]/40 whitespace-nowrap shrink-0"
              >
                Back to 2D Studio
              </button>
            </div>

            <Room3DPreview
              roomTitle={analysis.roomTitle}
              roomImageUrl={roomImageUrl}
              detectedColors={analysis.detectedColors}
              placedItems={placedItems}
              selectedInstanceId={selectedInstanceId}
              onSelect={setSelectedInstanceId}
              onUpdateItem={handleUpdateItem}
              onRemoveItem={handleRemoveItem}
              onShopItem={(item) => setShopItem(item)}
            />
          </div>
        )}

        {/* AR CAMERA VIEW */}
        {activeView === "ar" && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-editorial text-3xl sm:text-4xl text-[#171614]">
                  Live Camera & AR Placement
                </h1>
                <p className="text-sm text-[#696660] mt-1">
                  Point your phone camera at an empty room to test furniture scale live or capture a
                  photo to analyze.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView("studio")}
                className="px-4 py-2 rounded-lg bg-white border border-[#171614]/15 text-xs font-medium text-[#171614] hover:border-[#171614]/40 whitespace-nowrap shrink-0"
              >
                Back to Studio
              </button>
            </div>

            <ARCameraView
              fallbackRoomImage={roomImageUrl}
              items={catalogItems}
              onCaptureRoomForAnalysis={(dataUrl) => {
                setPendingCameraPhoto(dataUrl);
                setNewRoomOpen(true);
              }}
              onShopItem={(item) => setShopItem(item)}
            />
          </div>
        )}

        {/* SHOPPING SPEC LIST VIEW */}
        {activeView === "shop" && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#171614]/10">
              <div>
                <div className="text-xs text-[#696660] mb-1">
                  {analysis.roomTitle} · {placedItems.length} staged pieces
                </div>
                <h1 className="font-editorial text-3xl sm:text-5xl text-[#171614]">
                  Shopping Specification
                </h1>
              </div>
              <div className="text-right">
                <div className="text-xs text-[#696660]">Estimated Room Total</div>
                <div className="font-mono text-2xl sm:text-3xl font-medium text-[#171614] tabular-nums">
                  {formatPrice(totalBudget)}
                </div>
              </div>
            </div>

            {placedItems.length === 0 ? (
              <div className="py-16 text-center bg-white rounded-xl border border-[#171614]/10">
                <p className="font-editorial text-2xl text-[#171614]">Your room list is empty</p>
                <p className="text-sm text-[#696660] mt-1 mb-5">
                  Drag or place furniture inside the studio to build your shopping list.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveView("studio")}
                  className="px-4 py-2 rounded-lg bg-[#171614] text-white text-sm font-medium"
                >
                  Open Studio
                </button>
              </div>
            ) : (
              <>
                {/* Mobile touch-friendly card list */}
                <div className="md:hidden flex flex-col gap-3">
                  {placedItems.map((placed) => (
                    <div
                      key={placed.instanceId}
                      className="p-4 rounded-2xl bg-white border border-[#171614]/10 flex flex-col gap-3"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-20 h-16 rounded-xl bg-[#F7F6F3] flex items-center justify-center p-1.5 shrink-0">
                          <FurnitureCutout item={placed.item} className="w-full h-full" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] text-[#696660]">{placed.item.category}</div>
                          <div className="text-sm font-semibold text-[#171614] truncate">
                            {placed.item.name}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-[#696660] mt-0.5 font-mono tabular-nums">
                            <span className="text-[#171614] font-medium">
                              {formatPrice(placed.item.priceUsd)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {placed.item.widthCm}×{placed.item.depthCm} cm
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          title="Remove from room"
                          onClick={() => handleRemoveItem(placed.instanceId)}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#696660] hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setShopItem(placed.item)}
                          className="min-h-[44px] px-3 rounded-xl bg-[#171614] text-white text-xs font-medium active:scale-[0.98] transition"
                        >
                          Find Links
                        </button>
                        <a
                          href={buildRetailSearchUrl(placed.item)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-[#171614]/15 text-xs font-medium text-[#171614]"
                        >
                          Google Shop
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop specification table */}
                <div className="hidden md:block bg-white rounded-xl border border-[#171614]/10 overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#171614]/10 text-xs text-[#696660]">
                      <th className="py-3.5 px-5 font-medium">Piece</th>
                      <th className="py-3.5 px-4 font-medium">Material</th>
                      <th className="py-3.5 px-4 font-medium">Dimensions</th>
                      <th className="py-3.5 px-4 font-medium text-right">Est. Price</th>
                      <th className="py-3.5 px-5 font-medium text-right">Sourcing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#171614]/8 text-sm">
                    {placedItems.map((placed) => (
                      <tr key={placed.instanceId} className="hover:bg-[#F7F6F3]/60">
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-3.5">
                            <div className="w-16 h-12 rounded-md bg-[#F7F6F3] flex items-center justify-center p-1 shrink-0">
                              <FurnitureCutout item={placed.item} className="w-full h-full" />
                            </div>
                            <div>
                              <div className="font-semibold text-[#171614]">{placed.item.name}</div>
                              <div className="text-xs text-[#696660]">{placed.item.category}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-xs text-[#4A4843]">{placed.item.material}</td>
                        <td className="py-4 px-4 text-xs font-mono tabular-nums text-[#4A4843]">
                          {placed.item.widthCm}×{placed.item.depthCm}×{placed.item.heightCm} cm
                        </td>
                        <td className="py-4 px-4 text-right font-mono tabular-nums text-[#171614]">
                          {formatPrice(placed.item.priceUsd)}
                        </td>
                        <td className="py-4 px-5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setShopItem(placed.item)}
                              className="px-3 py-1.5 rounded-md bg-[#171614] text-white text-xs font-medium hover:bg-[#2E2D2A] whitespace-nowrap shrink-0"
                            >
                              Find Links
                            </button>
                            <a
                              href={buildRetailSearchUrl(placed.item)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#171614]/15 text-xs font-medium text-[#171614] hover:border-[#171614]/40 whitespace-nowrap shrink-0"
                            >
                              Shop
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              title="Remove from room"
                              onClick={() => handleRemoveItem(placed.instanceId)}
                              className="p-1.5 text-[#696660] hover:text-red-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* ABOUT / COMPANY PROFILE VIEW */}
        {activeView === "about" && (
          <AboutCompanyView onOpenStudio={() => setActiveView("studio")} />
        )}
      </main>

        <footer className="hidden md:block border-t border-[#171614]/10 mt-12">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-6 flex flex-wrap items-start justify-between gap-6 text-xs text-[#696660]">
            <div className="space-y-1">
              <div className="flex items-baseline gap-2.5">
                <span className="font-editorial text-lg text-[#171614]">
                  {COMPANY_INFO.legalName}
                </span>
                <span className="font-mono text-[11px] text-[#4E5B4C]">
                  Est. {COMPANY_INFO.foundedYear} · GSTIN: {COMPANY_INFO.gstin}
                </span>
              </div>
              <div>{COMPANY_INFO.tagline}</div>
              <div>
                No.2/23, Nehru Street, ThandhaiPeriyar Nagar, Thirumullaivoyul, Chennai – 600 062 ·{" "}
                <a href={COMPANY_INFO.cellHref} className="hover:text-[#171614]">
                  {COMPANY_INFO.cell}
                </a>{" "}
                ·{" "}
                <a href={COMPANY_INFO.phoneHref} className="hover:text-[#171614]">
                  {COMPANY_INFO.phone}
                </a>{" "}
                ·{" "}
                <a href={COMPANY_INFO.emailHref} className="hover:text-[#171614]">
                  {COMPANY_INFO.email}
                </a>
              </div>
            </div>
            <div className="flex items-center gap-5 pt-1">
              <button type="button" onClick={() => setActiveView("studio")} className="hover:text-[#171614]">
                Studio
              </button>
              <button type="button" onClick={() => setActiveView("preview3d")} className="hover:text-[#171614]">
                3D Preview
              </button>
              <button type="button" onClick={() => setActiveView("ar")} className="hover:text-[#171614]">
                AR Camera
              </button>
              <button type="button" onClick={() => setActiveView("shop")} className="hover:text-[#171614]">
                Shop List
              </button>
              <button type="button" onClick={() => setActiveView("about")} className="hover:text-[#171614]">
                About
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Stable Mobile Bottom Tab Bar (Flex-pinned outside scroll container) */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden shrink-0 relative z-40 bg-[#F7F6F3] border-t border-[#171614]/10 pb-safe select-none"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {navItems.map(({ id, mobileLabel, Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveView(id)}
                className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? "text-[#171614]" : "text-[#696660]"
                }`}
              >
                {active && (
                  <span className="absolute top-0 inset-x-5 h-[2px] rounded-full bg-[#171614]" />
                )}
                <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.7} />
                <span className={`text-[10px] tracking-tight ${active ? "font-semibold" : "font-medium"}`}>
                  {mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineBanner />

      <ShopDrawer
        item={shopItem}
        styleName={activeConcept?.name ?? "Modern"}
        cachedResult={shopItem ? shopCache[shopItem.id] : undefined}
        onSaveCache={(itemId, result) =>
          setShopCache((prev) => ({ ...prev, [itemId]: result }))
        }
        onClose={() => setShopItem(null)}
      />

      <NewRoomModal
        open={newRoomOpen}
        initialImageUrl={pendingCameraPhoto}
        onClose={() => setNewRoomOpen(false)}
        onRoomReady={handleRoomReady}
      />
    </div>
  );
}
