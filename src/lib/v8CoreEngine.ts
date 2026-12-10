import {
  CommercialSkuSpec,
  CoreChemicalSpec,
  CustomMaterialSpec,
  FormulaAnalysis,
  FormulaEntry,
  FormulaMap,
  IfraLineStatus,
  OlfactoryFamily,
  ResolvedFormulaRow,
} from "@/types/formula";
import {
  CHEMICAL_CORE_DB,
  DEFAULT_COMMERCIAL_SKUS,
  DROP_VOLUME_ML,
  EU_26_CLASSIC_ALLERGENS,
  SOLVENT_DATABASE,
} from "./v8LibraryData";

export function calcEffectiveSg(ingSg: number, solventName: string, dilutionPct: number): number {
  const solSg = SOLVENT_DATABASE[solventName]?.sg ?? 1.0;
  const dil = dilutionPct / 100.0;
  return Number((dil * ingSg + (1.0 - dil) * solSg).toFixed(3));
}

export function gramsToDrops(grossG: number, effSg: number): number {
  const sg = effSg > 0 ? effSg : 1.0;
  return Math.max(1, Math.round(grossG / sg / DROP_VOLUME_ML));
}

export function resolveFormulaItem(
  lineId: string,
  entry: FormulaEntry,
  customDb: Record<string, CustomMaterialSpec> = {},
  skuDb: Record<string, CommercialSkuSpec> = DEFAULT_COMMERCIAL_SKUS,
  lang: "zh" | "en" = "zh"
): Omit<
  ResolvedFormulaRow,
  "priority" | "drops" | "active_g" | "carrier_g" | "seq" | "cumulative_g" | "cumulative_drops" | "pct" | "ppt" | "cost" | "mos_value"
> {
  const layer = entry.layer || "L1_CORE";
  const cas = entry.cas || "";
  const skuId = entry.sku_id;
  const customId = entry.custom_id;
  const grossG = Number(entry.gross_g || 0);

  const coreMeta: CoreChemicalSpec = CHEMICAL_CORE_DB[cas] || {
    cas: cas || "-",
    name_cn: cas,
    name_en: cas,
    note: "Mid",
    family: "Woody",
    type: "Custom Chemical",
    mol_w: 200.0,
    vapor_pressure_mmhg: 0.05,
    sg_pure: 0.95,
    ifra_cat4_max: 100.0,
    eu_banned: false,
    baseline_allergens: {},
    desc_zh: "",
    desc_en: "",
  };

  if (layer === "L2_SKU" && skuId && skuDb[skuId]) {
    const sku = skuDb[skuId];
    const dilPct = Number(entry.dilution_pct ?? sku.dilution_pct ?? 100.0);
    const solvent = SOLVENT_DATABASE[entry.solvent] ? entry.solvent : sku.solvent || "DPG (二丙二醇)";
    const effSg = calcEffectiveSg(coreMeta.sg_pure || sku.sg || 1.0, solvent, dilPct);
    return {
      line_id: lineId,
      layer: "L2_SKU",
      is_mapped: true,
      cas: sku.cas,
      sku_id: skuId,
      lot_no: sku.lot_no || "-",
      exp_date: sku.exp_date || "-",
      name_disp: lang === "en" ? sku.trade_name_en : sku.trade_name_cn,
      core_name_disp: lang === "en" ? coreMeta.name_en : coreMeta.name_cn,
      supplier: lang === "en" ? sku.supplier_en : sku.supplier_zh,
      note: coreMeta.note || "Mid",
      family: coreMeta.family || "Woody",
      type: coreMeta.type || "Natural Essential Oil",
      mol_w: coreMeta.mol_w || 200.0,
      vapor_pressure_mmhg: coreMeta.vapor_pressure_mmhg || 0.05,
      ifra_cat4_max: coreMeta.ifra_cat4_max ?? 100.0,
      eu_banned: Boolean(coreMeta.eu_banned),
      allergens: sku.allergens || coreMeta.baseline_allergens || {},
      gross_g: grossG,
      dilution_pct: dilPct,
      solvent,
      eff_sg: effSg,
      cost_per_g: Number(sku.cost_per_g || 0),
    };
  }

  if (layer === "L3_CUSTOM" && customId && customDb[customId]) {
    const cust = customDb[customId];
    const dilPct = Number(entry.dilution_pct ?? cust.dilution_pct ?? 100.0);
    const solvent = SOLVENT_DATABASE[entry.solvent] ? entry.solvent : cust.solvent || "DPG (二丙二醇)";
    const effSg = calcEffectiveSg(cust.sg_pure || 0.95, solvent, dilPct);
    const dispName = lang === "en" ? cust.name_en : cust.name_cn;
    return {
      line_id: lineId,
      layer: "L3_CUSTOM",
      is_mapped: true,
      cas: cust.cas || cas || "CUSTOM",
      sku_id: customId,
      lot_no: cust.lot_no || "PRIVATE-LOT",
      exp_date: cust.exp_date || "-",
      name_disp: `[Custom] ${dispName}`,
      core_name_disp: lang === "en" ? coreMeta.name_en : coreMeta.name_cn,
      supplier: lang === "en" ? "Private Library" : "調香師私有庫",
      note: (cust.note || coreMeta.note || "Mid") as string,
      family: (cust.family || coreMeta.family || "Woody") as OlfactoryFamily,
      type: "Custom Private Material",
      mol_w: coreMeta.mol_w || 200.0,
      vapor_pressure_mmhg: coreMeta.vapor_pressure_mmhg || 0.05,
      ifra_cat4_max: Number(cust.ifra_cat4_max ?? coreMeta.ifra_cat4_max ?? 100.0),
      eu_banned: Boolean(coreMeta.eu_banned),
      allergens: cust.allergens || {},
      gross_g: grossG,
      dilution_pct: dilPct,
      solvent,
      eff_sg: effSg,
      cost_per_g: Number(cust.cost_per_g || 0),
    };
  }

  const dilPct = Number(entry.dilution_pct ?? 100.0);
  const solvent = SOLVENT_DATABASE[entry.solvent] ? entry.solvent : "None (100%純原液)";
  const effSg = calcEffectiveSg(coreMeta.sg_pure || 0.95, solvent, dilPct);
  const dispName = lang === "en" ? coreMeta.name_en : coreMeta.name_cn;
  const refSku = Object.values(skuDb).find((s) => s.cas === coreMeta.cas);

  return {
    line_id: lineId,
    layer: "L1_CORE",
    is_mapped: false,
    cas: coreMeta.cas,
    sku_id: null,
    lot_no: refSku?.lot_no || "REF-CAS",
    exp_date: refSku?.exp_date || "-",
    name_disp: dispName,
    core_name_disp: dispName,
    supplier: refSku ? refSku.supplier_zh : lang === "en" ? "Aroma Chem Lab" : "單體庫 / 基礎原料",
    note: coreMeta.note || "Mid",
    family: coreMeta.family || "Woody",
    type: coreMeta.type || "Aroma Chemical",
    mol_w: coreMeta.mol_w || 200.0,
    vapor_pressure_mmhg: coreMeta.vapor_pressure_mmhg || 0.05,
    ifra_cat4_max: coreMeta.ifra_cat4_max ?? 100.0,
    eu_banned: Boolean(coreMeta.eu_banned),
    allergens: coreMeta.baseline_allergens || {},
    gross_g: grossG,
    dilution_pct: dilPct,
    solvent,
    eff_sg: effSg,
    cost_per_g: refSku ? refSku.cost_per_g : 6.5,
  };
}

export function analyzeFormulaComplete(
  formulaInputs: FormulaMap,
  dosageRatio: number,
  customDb: Record<string, CustomMaterialSpec> = {},
  skuDb: Record<string, CommercialSkuSpec> = DEFAULT_COMMERCIAL_SKUS,
  lang: "zh" | "en" = "zh"
): FormulaAnalysis {
  const rawItems: ResolvedFormulaRow[] = [];

  for (const [lineId, entry] of Object.entries(formulaInputs)) {
    if ((entry.gross_g || 0) <= 0) continue;
    const base = resolveFormulaItem(lineId, entry, customDb, skuDb, lang);
    const dil = base.dilution_pct / 100.0;
    const activeG = base.gross_g * dil;
    const carrierG = base.gross_g * (1.0 - dil);
    const priority = base.note.includes("Base") ? 1 : base.note.includes("Mid") ? 2 : 3;

    rawItems.push({
      ...base,
      priority,
      drops: gramsToDrops(base.gross_g, base.eff_sg),
      active_g: activeG,
      carrier_g: carrierG,
      seq: 0,
      cumulative_g: 0,
      cumulative_drops: 0,
      pct: 0,
      ppt: 0,
      cost: activeG * base.cost_per_g,
      mos_value: 999,
    });
  }

  const sortedRows = [...rawItems].sort((a, b) =>
    a.priority !== b.priority ? a.priority - b.priority : a.name_disp.localeCompare(b.name_disp)
  );

  const totalGrossG = sortedRows.reduce((s, r) => s + r.gross_g, 0);
  const totalActiveG = sortedRows.reduce((s, r) => s + r.active_g, 0);
  const totalCarrierG = sortedRows.reduce((s, r) => s + r.carrier_g, 0);
  const totalCost = sortedRows.reduce((s, r) => s + r.cost, 0);

  let runningG = 0;
  let runningDrops = 0;
  sortedRows.forEach((row, idx) => {
    runningG += row.gross_g;
    runningDrops += row.drops;
    row.seq = idx + 1;
    row.cumulative_g = Number(runningG.toFixed(3));
    row.cumulative_drops = runningDrops;
    row.pct = totalGrossG > 0 ? Number(((row.gross_g / totalGrossG) * 100).toFixed(2)) : 0;
    row.ppt = totalGrossG > 0 ? Number(((row.gross_g / totalGrossG) * 1000).toFixed(1)) : 0;
  });

  if (totalActiveG <= 0) {
    return {
      total_active_g: 0,
      total_carrier_g: 0,
      total_gross_g: 0,
      jus_sg: 0.92,
      total_cost: 0,
      natural_pct: 0,
      tenacity_score: 0,
      max_safe_dosage_pct: 100,
      min_mos: 999,
      has_banned: false,
      all_ifra_pass: true,
      ifra_status: {},
      ifra_categories: [],
      allergen_summary: {},
      allergen_sources: {},
      declared_allergens: [],
      inci_string: "ALCOHOL DENAT., PARFUM (FRAGRANCE), AQUA (WATER)",
      notes_pct: { Top: 0, Mid: 0, Base: 0 },
      family_pct: {},
      eight_radar: [
        { axis: "柑橘 Citrus", value: 0 },
        { axis: "花香 Floral", value: 0 },
        { axis: "草本 Herbal", value: 0 },
        { axis: "辛香 Spicy", value: 0 },
        { axis: "木質 Woody", value: 0 },
        { axis: "樹脂 Amber", value: 0 },
        { axis: "麝香 Musk", value: 0 },
        { axis: "美食 Sweet", value: 0 },
      ],
      maceration: { days: 7, desc: "配方為空" },
      filtration_alerts: [],
      compounding_rows: [],
      trajectory: [],
    };
  }

  const weightedVolMl = sortedRows.reduce(
    (s, r) => s + (r.eff_sg > 0 ? r.gross_g / r.eff_sg : r.gross_g),
    0
  );
  const jusSg = weightedVolMl > 0 ? Number((totalGrossG / weightedVolMl).toFixed(3)) : 0.92;

  const casMassAgg: Record<string, number> = {};
  for (const r of sortedRows) {
    if (r.cas && r.cas !== "-") {
      casMassAgg[r.cas] = (casMassAgg[r.cas] || 0) + r.active_g;
    }
  }

  const ifraStatus: Record<string, IfraLineStatus> = {};
  let maxSafeDosagePct = 100.0;
  let minMos = 9999;
  let weightedLogVp = 0.0;

  for (const r of sortedRows) {
    const limit = r.ifra_cat4_max;
    const aggActG = r.cas && r.cas !== "-" ? casMassAgg[r.cas] ?? r.active_g : r.active_g;
    const activeShareInPureOil = aggActG / totalActiveG;
    const finishedPct = activeShareInPureOil * dosageRatio * 100.0;
    const riskRatio = limit > 0 ? finishedPct / limit : 999.0;

    const isBanned = Boolean(r.eu_banned) || limit <= 0.0;
    const mos = isBanned
      ? 0
      : finishedPct > 0
      ? Number(Math.min(9999, (limit / finishedPct) * 145).toFixed(0))
      : 9999;
    r.mos_value = mos;
    if (mos < minMos) minMos = mos;

    if (activeShareInPureOil > 0 && limit < 100.0) {
      const allowedDosage = limit / activeShareInPureOil;
      if (allowedDosage < maxSafeDosagePct) {
        maxSafeDosagePct = allowedDosage;
      }
    }

    const vp = Math.max(1e-6, r.vapor_pressure_mmhg || 0.05);
    const itemShare = r.active_g / totalActiveG;
    weightedLogVp += itemShare * Math.log10(vp);

    ifraStatus[r.line_id] = {
      cas: r.cas,
      name_disp: r.name_disp,
      layer: r.layer,
      active_share_pct: activeShareInPureOil * 100.0,
      finished_pct: finishedPct,
      limit,
      risk_ratio: riskRatio,
      eu_banned: isBanned,
      is_safe: !isBanned && riskRatio <= 1.0,
      is_warn: !isBanned && riskRatio > 0.8,
      mos,
    };
  }

  const hasBanned = Object.values(ifraStatus).some((s) => s.eu_banned);
  const allIfraPass = !hasBanned && Object.values(ifraStatus).every((s) => s.is_safe);
  const tenacityScore = Number(Math.min(100.0, Math.max(5.0, ((-weightedLogVp + 0.5) / 4.8) * 100.0)).toFixed(1));

  const baseCat4 = maxSafeDosagePct;
  const catSpecs: [string, string, string, number][] = [
    ["Category 1", "唇部產品 (Lip Products)", "Lip Products", Math.min(100, Number((baseCat4 * 0.08).toFixed(2)))],
    ["Category 2", "體香劑與止汗劑 (Deodorants)", "Deodorants / Antiperspirants", Math.min(100, Number((baseCat4 * 0.15).toFixed(2)))],
    ["Category 3", "臉部彩妝與眼周產品 (Facial Make-up)", "Eye / Facial Make-up", Math.min(100, Number((baseCat4 * 0.25).toFixed(2)))],
    ["Category 4", "酒精型香水 (Fine Fragrance: EdP / EdT)", "Fine Fragrance (EdP / EdT)", Math.min(100, Number((baseCat4 * 1.0).toFixed(2)))],
    ["Category 5A", "身體乳液與霜類 (Body Lotion)", "Body Lotion / Cream", Math.min(100, Number((baseCat4 * 0.65).toFixed(2)))],
    ["Category 5B", "臉部保濕乳液 (Facial Moisturizer)", "Facial Moisturizer", Math.min(100, Number((baseCat4 * 0.35).toFixed(2)))],
    ["Category 5C", "護手霜 (Hand Cream)", "Hand Cream", Math.min(100, Number((baseCat4 * 0.5).toFixed(2)))],
    ["Category 5D", "嬰幼兒護理產品 (Baby Cream)", "Baby Cream / Oil", Math.min(100, Number((baseCat4 * 0.12).toFixed(2)))],
    ["Category 6", "口腔與漱口產品 (Mouthwash)", "Mouthwash / Toothpaste", Math.min(100, Number((baseCat4 * 0.03).toFixed(2)))],
    ["Category 7A/7B", "髮品與造型噴霧 (Hair Care)", "Hair Care / Styling", Math.min(100, Number((baseCat4 * 0.65).toFixed(2)))],
    ["Category 8", "私密處清潔濕巾 (Intimate Wipes)", "Intimate Wipes", Math.min(100, Number((baseCat4 * 0.12).toFixed(2)))],
    ["Category 9", "洗沐沖洗類產品 (Soap / Shampoo)", "Soap / Shampoo / Shower Gel", Math.min(100, Number((baseCat4 * 2.5).toFixed(2)))],
    ["Category 10A", "居家清潔劑 (Household Cleaners)", "Household Cleaners", Math.min(100, Number((baseCat4 * 2.5).toFixed(2)))],
    ["Category 10B", "空間芳香噴霧 (Air Freshener Sprays)", "Air Freshener Sprays", Math.min(100, Number((baseCat4 * 1.5).toFixed(2)))],
    ["Category 11A/11B", "紙尿褲與衛生棉 (Feminine Care)", "Diapers / Feminine Care", Math.min(100, Number((baseCat4 * 0.12).toFixed(2)))],
    ["Category 12", "香氛蠟燭、擴香枝、線香 (Candles / Diffusers)", "Candles / Diffusers / Incense", 100.0],
  ];

  const ifraCategories = catSpecs.map(([category, zhApp, enApp, maxConc]) => ({
    category,
    application: lang === "en" ? enApp : zhApp,
    max_conc_pct: maxConc,
  }));

  const allergenSummary: Record<string, number> = {};
  const allergenSources: Record<string, string[]> = {};
  for (const r of sortedRows) {
    const ingInFinishedRatio = (r.active_g / totalActiveG) * dosageRatio;
    const srcName = r.name_disp.split(" (")[0];
    for (const [allgName, allgRatio] of Object.entries(r.allergens || {})) {
      const ppmVal = ingInFinishedRatio * Number(allgRatio) * 1_000_000.0;
      if (ppmVal > 0) {
        allergenSummary[allgName] = (allergenSummary[allgName] || 0) + ppmVal;
        if (!allergenSources[allgName]) allergenSources[allgName] = [];
        if (!allergenSources[allgName].includes(srcName)) {
          allergenSources[allgName].push(srcName);
        }
      }
    }
  }

  const declaredAllergens = Object.entries(allergenSummary)
    .filter(([, ppm]) => ppm >= 10.0)
    .map(([name, ppm]) => ({
      name,
      ppm: Number(ppm.toFixed(1)),
      pct_finished: Number((ppm / 10000.0).toFixed(4)),
      sources: allergenSources[name] || [],
      eu_82_status: EU_26_CLASSIC_ALLERGENS.has(name) ? ("EU_26_CORE" as const) : ("EU_82_EXPANDED" as const),
    }))
    .sort((a, b) => b.ppm - a.ppm);

  const carrierIncis: string[] = [];
  for (const r of sortedRows) {
    if (r.carrier_g > 0 && !r.solvent.includes("None")) {
      const inciS = SOLVENT_DATABASE[r.solvent]?.inci;
      if (inciS && !carrierIncis.includes(inciS)) carrierIncis.push(inciS);
    }
  }
  const inciString = [
    "ALCOHOL DENAT.",
    "PARFUM (FRAGRANCE)",
    "AQUA (WATER)",
    ...carrierIncis,
    ...declaredAllergens.map((a) => a.name.toUpperCase()),
  ].join(", ");

  const notesPct = { Top: 0, Mid: 0, Base: 0 };
  const familyPct: Record<string, number> = {};
  const radarBins = {
    citrus: 0,
    floral: 0,
    herbal: 0,
    spicy: 0,
    woody: 0,
    amber: 0,
    musk: 0,
    sweet: 0,
  };
  let naturalG = 0;
  let heavyResinG = 0;

  for (const r of sortedRows) {
    const pct = (r.active_g / totalActiveG) * 100.0;
    const mult = r.note.includes("-") ? 0.5 : 1.0;
    if (r.note.includes("Top")) notesPct.Top += pct * mult;
    if (r.note.includes("Mid")) notesPct.Mid += pct * mult;
    if (r.note.includes("Base")) notesPct.Base += pct * mult;
    familyPct[r.family] = (familyPct[r.family] || 0) + pct;

    const lowerName = r.name_disp.toLowerCase();
    if (r.family === "Citrus") radarBins.citrus += pct;
    else if (r.family === "Floral") radarBins.floral += pct;
    else if (r.family === "Spicy") {
      if (
        lowerName.includes("sage") ||
        lowerName.includes("lavender") ||
        lowerName.includes("eucalyptus") ||
        lowerName.includes("rosemary") ||
        lowerName.includes("mint") ||
        lowerName.includes("鼠尾草") ||
        lowerName.includes("薄荷") ||
        lowerName.includes("迷迭香") ||
        lowerName.includes("尤加利")
      ) {
        radarBins.herbal += pct;
      } else {
        radarBins.spicy += pct;
      }
    } else if (r.family === "Woody") {
      if (
        lowerName.includes("ambroxan") ||
        lowerName.includes("cetalox") ||
        lowerName.includes("amber") ||
        lowerName.includes("olibanum") ||
        lowerName.includes("labdanum") ||
        lowerName.includes("龍涎") ||
        lowerName.includes("乳香") ||
        lowerName.includes("琥珀")
      ) {
        radarBins.amber += pct;
      } else {
        radarBins.woody += pct;
      }
    } else if (r.family === "Sweet") {
      if (
        lowerName.includes("musk") ||
        lowerName.includes("galaxolide") ||
        lowerName.includes("habanolide") ||
        lowerName.includes("exaltolide") ||
        lowerName.includes("麝香")
      ) {
        radarBins.musk += pct;
      } else {
        radarBins.sweet += pct;
      }
    }

    if (r.type.includes("Natural")) {
      naturalG += r.active_g;
      if (r.cas === "9000-05-9" || r.name_disp.includes("Resin") || r.name_disp.includes("原精")) {
        heavyResinG += r.active_g;
      }
    }
  }

  const eightRadar = [
    { axis: "柑橘 Citrus", value: Number(radarBins.citrus.toFixed(1)) },
    { axis: "花香 Floral", value: Number(radarBins.floral.toFixed(1)) },
    { axis: "草本 Herbal", value: Number(radarBins.herbal.toFixed(1)) },
    { axis: "辛香 Spicy", value: Number(radarBins.spicy.toFixed(1)) },
    { axis: "木質 Woody", value: Number(radarBins.woody.toFixed(1)) },
    { axis: "樹脂 Amber", value: Number(radarBins.amber.toFixed(1)) },
    { axis: "麝香 Musk", value: Number(radarBins.musk.toFixed(1)) },
    { axis: "美食 Sweet", value: Number(radarBins.sweet.toFixed(1)) },
  ];

  const naturalRatio = naturalG / totalActiveG;
  const resinRatio = heavyResinG / totalActiveG;

  let macerationDays = 7;
  let macerationDesc = "配方以純合成單體為主，短效分子融合即可。";
  if (resinRatio > 0.15) {
    macerationDays = 28;
    macerationDesc = "含有高比例樹脂與原精，需長效熟成 4 週建立半縮醛鍵聯，氣味方能圓潤不刺鼻。";
  } else if (naturalRatio > 0.3) {
    macerationDays = 21;
    macerationDesc = "天然精油成分豐富，建議熟成 3 週降低前調刺激感與水解風險。";
  } else if (naturalRatio > 0.1) {
    macerationDays = 14;
    macerationDesc = "標準商用香水熟成期，需 2 週讓精油與單體完美交融。";
  }

  const filtrationAlerts: { level: "danger" | "success"; msg: string }[] = [];
  if (resinRatio > 0.05) {
    filtrationAlerts.push({
      level: "danger",
      msg: `⚠️ 偵測到 ${(resinRatio * 100).toFixed(1)}% 高蠟質/樹脂成分。建議以 TEC 預溶並於 -4°C 低溫冷濾。`,
    });
  } else {
    filtrationAlerts.push({
      level: "success",
      msg: "✅ 物理相容性過關，標準 0.45μm 冷濾即可。",
    });
  }

  const baseRatio = notesPct.Base / 100.0;
  const drag = 1.0 - baseRatio * 0.35;
  const trajectory: { hour: number; Top: number; Mid: number; Base: number }[] = [];
  for (let i = 0; i <= 48; i++) {
    const t = i * 0.5;
    const topV = notesPct.Top * Math.exp(-0.85 * drag * t);
    const midV = notesPct.Mid * Math.exp(-0.22 * drag * t);
    const baseV = notesPct.Base * Math.exp(-0.04 * drag * t);
    const tot = topV + midV + baseV;
    if (tot > 0) {
      trajectory.push({
        hour: t,
        Top: Number(((topV / tot) * 100).toFixed(1)),
        Mid: Number(((midV / tot) * 100).toFixed(1)),
        Base: Number(((baseV / tot) * 100).toFixed(1)),
      });
    } else {
      trajectory.push({ hour: t, Top: 0, Mid: 0, Base: 100 });
    }
  }

  return {
    total_active_g: Number(totalActiveG.toFixed(3)),
    total_carrier_g: Number(totalCarrierG.toFixed(3)),
    total_gross_g: Number(totalGrossG.toFixed(3)),
    jus_sg: jusSg,
    total_cost: Number(totalCost.toFixed(2)),
    natural_pct: Number((naturalRatio * 100).toFixed(1)),
    tenacity_score: tenacityScore,
    max_safe_dosage_pct: Number(maxSafeDosagePct.toFixed(2)),
    min_mos: minMos,
    has_banned: hasBanned,
    all_ifra_pass: allIfraPass,
    ifra_status: ifraStatus,
    ifra_categories: ifraCategories,
    allergen_summary: allergenSummary,
    allergen_sources: allergenSources,
    declared_allergens: declaredAllergens,
    inci_string: inciString,
    notes_pct: notesPct,
    family_pct: familyPct,
    eight_radar: eightRadar,
    maceration: { days: macerationDays, desc: macerationDesc },
    filtration_alerts: filtrationAlerts,
    compounding_rows: sortedRows,
    trajectory,
  };
}

export function parseNaturalLanguageFormula(text: string): {
  parsedEntries: Record<string, FormulaEntry>;
  matchedLogs: string[];
  unmatchedSegments: string[];
} {
  const aliasList: { alias: string; cas: string }[] = [];

  for (const [cas, spec] of Object.entries(CHEMICAL_CORE_DB)) {
    const cleanEn = spec.name_en.replace(/\[.*?\]/g, "").trim().toLowerCase();
    const cleanCn = spec.name_cn.replace(/🚨\s*\[.*?\]/g, "").trim();

    if (cleanEn) aliasList.push({ alias: cleanEn, cas });
    const enMain = cleanEn.split("(")[0].trim();
    if (enMain.length >= 4) aliasList.push({ alias: enMain, cas });
    const enParen = cleanEn.match(/\(([^)]+)\)/)?.[1]?.trim();
    if (enParen && enParen.length >= 4) aliasList.push({ alias: enParen, cas });

    if (cleanCn) aliasList.push({ alias: cleanCn.toLowerCase(), cas });
    const cnMain = cleanCn.split("(")[0].trim();
    if (cnMain.length >= 2) aliasList.push({ alias: cnMain.toLowerCase(), cas });
  }

  aliasList.push(
    { alias: "rose ketone", cas: "23696-85-7" },
    { alias: "玫瑰酮", cas: "23696-85-7" },
    { alias: "rose absolute", cas: "84604-12-6" },
    { alias: "rose otto", cas: "8007-01-0" },
    { alias: "大馬士革玫瑰", cas: "8007-01-0" },
    { alias: "檀香", cas: "8006-87-9" },
    { alias: "香草", cas: "121-33-5" },
    { alias: "佛手柑", cas: "89957-91-5" },
    { alias: "龍涎酮", cas: "54464-57-2" },
    { alias: "降龍涎香醚", cas: "6790-58-5" },
    { alias: "肖楠", cas: "91770-58-0" },
    { alias: "紅檜", cas: "91745-96-9" }
  );

  aliasList.sort((a, b) => b.alias.length - a.alias.length);

  const segments = text
    .split(/[,，、\n;；]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const parsedEntries: Record<string, FormulaEntry> = {};
  const matchedLogs: string[] = [];
  const unmatchedSegments: string[] = [];

  segments.forEach((seg) => {
    const lower = seg.toLowerCase();

    let dilutionPct = 100.0;
    const withoutDilution = lower.replace(/(\d+(?:\.\d+)?)\s*%(?:\s*(?:in\s+[a-z0-9]+|稀釋))?/gi, (_, pctStr) => {
      dilutionPct = Math.min(100, Math.max(0.1, parseFloat(pctStr)));
      return " ";
    });

    const gramMatch = withoutDilution.match(/(\d+(?:\.\d+)?)\s*(?:g|gm|grams|克|公克)?\b/i);
    const grossG = gramMatch ? Math.max(0.001, parseFloat(gramMatch[1])) : 0.1;

    let matchedSpec: CoreChemicalSpec | undefined = Object.values(CHEMICAL_CORE_DB).find((c) =>
      withoutDilution.includes(c.cas.toLowerCase())
    );

    if (!matchedSpec) {
      const hit = aliasList.find((item) => {
        const isAscii = /^[a-z0-9\s\-/]+$/.test(item.alias);
        if (isAscii) {
          const escaped = item.alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i").test(withoutDilution);
        }
        return withoutDilution.includes(item.alias);
      });
      if (hit) matchedSpec = CHEMICAL_CORE_DB[hit.cas];
    }

    if (matchedSpec) {
      const lid = `L1_${matchedSpec.cas}`;
      parsedEntries[lid] = {
        layer: "L1_CORE",
        cas: matchedSpec.cas,
        sku_id: null,
        gross_g: Number(grossG.toFixed(3)),
        dilution_pct: dilutionPct,
        solvent: dilutionPct < 100 ? "DPG (二丙二醇)" : "None (100%純原液)",
      };
      matchedLogs.push(
        `✓ 已對齊 CAS ${matchedSpec.cas}：${matchedSpec.name_cn}（${grossG.toFixed(3)}g @ ${dilutionPct}%${
          !gramMatch ? " · 未指定重量預設 0.1g" : ""
        }）`
      );
    } else {
      unmatchedSegments.push(seg);
    }
  });

  return { parsedEntries, matchedLogs, unmatchedSegments };
}
