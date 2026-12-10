export type OlfactoryFamily = "Woody" | "Floral" | "Citrus" | "Spicy" | "Sweet";

export interface CoreChemicalSpec {
  cas: string;
  name_cn: string;
  name_en: string;
  note: string;
  family: OlfactoryFamily;
  type: string;
  mol_w: number;
  vapor_pressure_mmhg: number;
  sg_pure: number;
  ifra_cat4_max: number;
  eu_banned: boolean;
  baseline_allergens: Record<string, number>;
  desc_zh: string;
  desc_en: string;
}

export interface CommercialSkuSpec {
  sku_id: string;
  cas: string;
  trade_name_cn: string;
  trade_name_en: string;
  supplier_zh: string;
  supplier_en: string;
  lot_no: string;
  exp_date: string;
  dilution_pct: number;
  solvent: string;
  sg: number;
  cost_per_g: number;
  docs: { COA: boolean; SDS: boolean; IFRA: boolean };
  allergens: Record<string, number>;
}

export interface CustomMaterialSpec {
  custom_id: string;
  cas: string;
  name_cn: string;
  name_en: string;
  note: string;
  family: OlfactoryFamily;
  dilution_pct: number;
  solvent: string;
  sg_pure: number;
  cost_per_g: number;
  ifra_cat4_max: number;
  allergens: Record<string, number>;
  lot_no: string;
  exp_date: string;
}

export interface FormulaEntry {
  layer: "L1_CORE" | "L2_SKU" | "L3_CUSTOM";
  cas: string;
  sku_id?: string | null;
  custom_id?: string | null;
  gross_g: number;
  dilution_pct: number;
  solvent: string;
}

export type FormulaMap = Record<string, FormulaEntry>;

export interface UserSession {
  username: string;
  display_name: string;
  email?: string;
  role: "admin" | "perfumer" | string;
  plan_tier: "Free" | "Pro" | "Enterprise" | string;
  status: string;
}

export interface WorkspaceState {
  mods: Record<string, FormulaMap>;
  active_mod: string;
  mod_notes: Record<string, string>;
  custom_materials: Record<string, CustomMaterialSpec>;
  dosed_checklist: Record<string, Record<string, boolean>>;
  region_id: "EU" | "TW" | "US";
  tier_id: "EdC_5" | "EdT_10" | "EdP_15" | "EdP_18" | "Extrait_25";
}

export interface ResolvedFormulaRow {
  line_id: string;
  layer: "L1_CORE" | "L2_SKU" | "L3_CUSTOM";
  is_mapped: boolean;
  cas: string;
  sku_id?: string | null;
  lot_no: string;
  exp_date: string;
  name_disp: string;
  core_name_disp: string;
  supplier: string;
  note: string;
  family: OlfactoryFamily;
  type: string;
  mol_w: number;
  vapor_pressure_mmhg: number;
  ifra_cat4_max: number;
  eu_banned: boolean;
  allergens: Record<string, number>;
  gross_g: number;
  dilution_pct: number;
  solvent: string;
  eff_sg: number;
  cost_per_g: number;
  priority: number;
  drops: number;
  active_g: number;
  carrier_g: number;
  seq: number;
  cumulative_g: number;
  cumulative_drops: number;
  pct: number;
  ppt: number;
  cost: number;
  mos_value: number;
}

export interface IfraLineStatus {
  cas: string;
  name_disp: string;
  layer: string;
  active_share_pct: number;
  finished_pct: number;
  limit: number;
  risk_ratio: number;
  eu_banned: boolean;
  is_safe: boolean;
  is_warn: boolean;
  mos: number;
}

export interface DeclaredAllergenItem {
  name: string;
  ppm: number;
  pct_finished: number;
  sources: string[];
  eu_82_status: "EU_26_CORE" | "EU_82_EXPANDED";
}

export interface FormulaAnalysis {
  total_active_g: number;
  total_carrier_g: number;
  total_gross_g: number;
  jus_sg: number;
  total_cost: number;
  natural_pct: number;
  tenacity_score: number;
  max_safe_dosage_pct: number;
  min_mos: number;
  has_banned: boolean;
  all_ifra_pass: boolean;
  ifra_status: Record<string, IfraLineStatus>;
  ifra_categories: { category: string; application: string; max_conc_pct: number }[];
  allergen_summary: Record<string, number>;
  allergen_sources: Record<string, string[]>;
  declared_allergens: DeclaredAllergenItem[];
  inci_string: string;
  notes_pct: { Top: number; Mid: number; Base: number };
  family_pct: Record<string, number>;
  eight_radar: { axis: string; value: number }[];
  maceration: { days: number; desc: string };
  filtration_alerts: { level: "danger" | "success"; msg: string }[];
  compounding_rows: ResolvedFormulaRow[];
  trajectory: { hour: number; Top: number; Mid: number; Base: number }[];
}

export interface MicroClimateState {
  enabled: boolean;
  cityLabel: string;
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
  conditionLabel: string;
}

export interface PublishedGalaxyItem {
  id: string;
  username: string;
  display_name: string;
  mod_name: string;
  mod_note: string;
  tier_id: string;
  family_pct: Record<string, number>;
  notes_pct: { Top: number; Mid: number; Base: number };
  tenacity_score: number;
  all_ifra_pass: boolean;
  likes: number;
  is_featured: boolean;
  published_at: string;
}

export interface MaterialOrderItem {
  cas: string;
  name_disp: string;
  supplier: string;
  pack_size_g: number;
  quantity: number;
  unit_price_ntd: number;
  subtotal_ntd: number;
}

export interface MaterialKitOrder {
  order_id: string;
  username: string;
  display_name: string;
  mod_name: string;
  items: MaterialOrderItem[];
  total_ntd: number;
  status: "Pending_Quote" | "Quoted" | "Dispatched";
  created_at: string;
}
