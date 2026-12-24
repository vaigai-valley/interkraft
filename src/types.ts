export type FurnitureCategory =
  | "Seating"
  | "Tables"
  | "Lighting"
  | "Textiles"
  | "Storage"
  | "Decor";

export type FurnitureModelType =
  | "sofa"
  | "armchair"
  | "coffee_table"
  | "side_table"
  | "floor_lamp"
  | "rug"
  | "sideboard"
  | "dining_table"
  | "plant"
  | "wall_art"
  | "bed"
  | "bookshelf";

export interface DesignConcept {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  palette: string[];
  materials: string[];
}

export interface FurnitureItem {
  id: string;
  name: string;
  brandHint: string;
  category: FurnitureCategory;
  modelType: FurnitureModelType;
  priceUsd: number;
  material: string;
  colorHex: string;
  accentHex: string;
  widthCm: number;
  depthCm: number;
  heightCm: number;
  rationale: string;
  searchQuery: string;
  imageUrl?: string;
  suggested2D: {
    xPct: number;
    yPct: number;
    scale: number;
    zIndex: number;
  };
  suggested3D: {
    x: number;
    z: number;
    rotationDeg: number;
  };
}

export interface PlacedItem {
  instanceId: string;
  item: FurnitureItem;
  xPct: number;
  yPct: number;
  scale: number;
  rotation2D: number;
  flipX: boolean;
  zIndex: number;
  x3D: number;
  z3D: number;
  rotationYDeg: number;
  opacity: number;
}

export interface DetectedColors {
  wallHex: string;
  floorHex: string;
  trimHex: string;
  windowSide: "left" | "right" | "back" | "none";
}

export interface RoomAnalysis {
  roomTitle: string;
  roomType: string;
  architectureSummary: string;
  detectedColors: DetectedColors;
  designConcepts: DesignConcept[];
  recommendations: FurnitureItem[];
}

export interface RetailSource {
  url: string;
  title: string;
  domain: string;
}

export interface ShopLookupResult {
  summary: string;
  sources: RetailSource[];
  fetchedAt: number;
}

export interface SavedRoomProject {
  id: string;
  name: string;
  imageUrl: string;
  analysis: RoomAnalysis;
  activeConceptId: string;
  placedItems: PlacedItem[];
  updatedAt: number;
}

export type ActiveView = "studio" | "preview3d" | "ar" | "shop" | "about";
