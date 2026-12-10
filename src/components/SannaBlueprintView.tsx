"use client";

import React, { useMemo, useState } from "react";
import {
  CHEMICAL_CORE_DB,
  DEFAULT_COMMERCIAL_SKUS,
  DILUTION_TIERS,
  PERFUME_CONCENTRATION_PRESETS,
  REGULATORY_REGIONS,
  SOLVENT_CHOICES,
} from "@/lib/v8LibraryData";
import { parseNaturalLanguageFormula } from "@/lib/v8CoreEngine";
import { FormulaAnalysis, FormulaMap, WorkspaceState } from "@/types/formula";
import { Plus, Trash2, Sparkles, Search, ArrowRight } from "lucide-react";

interface SannaBlueprintViewProps {
  workspace: WorkspaceState;
  analysis: FormulaAnalysis;
  onUpdateWorkspace: (next: WorkspaceState) => void;
  onOpenPaintByOdor: () => void;
  onProceedToPublishLayer: () => void;
}

export default function SannaBlueprintView({
  workspace,
  analysis,
  onUpdateWorkspace,
  onOpenPaintByOdor,
  onProceedToPublishLayer,
}: SannaBlueprintViewProps) {
  const activeMod = workspace.active_mod;
  const currentFormula: FormulaMap = workspace.mods[activeMod] || {};
  const [noteInput, setNoteInput] = useState("");
  const [parseLogs, setParseLogs] = useState<string[]>([]);
  const [unmatchedWarnings, setUnmatchedWarnings] = useState<string[]>([]);

  const [libLayer, setLibLayer] = useState<"L1" | "L2" | "L3">("L1");
  const [libQuery, setLibQuery] = useState("");
  const [selectedLibKey, setSelectedLibKey] = useState<string>("54464-57-2");

  const filteredCoreList = useMemo(() => {
    const q = libQuery.trim().toLowerCase();
    return Object.values(CHEMICAL_CORE_DB).filter(
      (c) =>
        !q ||
        c.cas.toLowerCase().includes(q) ||
        c.name_cn.toLowerCase().includes(q) ||
        c.name_en.toLowerCase().includes(q)
    );
  }, [libQuery]);

  const filteredSkuList = useMemo(() => {
    const q = libQuery.trim().toLowerCase();
    return Object.values(DEFAULT_COMMERCIAL_SKUS).filter(
      (s) =>
        !q ||
        s.cas.toLowerCase().includes(q) ||
        s.trade_name_cn.toLowerCase().includes(q) ||
        s.supplier_zh.toLowerCase().includes(q)
    );
  }, [libQuery]);

  const customList = useMemo(() => Object.values(workspace.custom_materials || {}), [workspace.custom_materials]);

  const updateCurrentFormula = (nextFormula: FormulaMap) => {
    onUpdateWorkspace({
      ...workspace,
      mods: { ...workspace.mods, [activeMod]: nextFormula },
    });
  };

  const handleNoteParse = () => {
    if (!noteInput.trim()) return;
    const { parsedEntries, matchedLogs, unmatchedSegments } = parseNaturalLanguageFormula(noteInput);
    if (Object.keys(parsedEntries).length > 0) {
      updateCurrentFormula({ ...currentFormula, ...parsedEntries });
    }
    setParseLogs(matchedLogs);
    setUnmatchedWarnings(unmatchedSegments);
    if (unmatchedSegments.length === 0) setNoteInput("");
  };

  const handleAddFromLibrary = () => {
    if (libLayer === "L1") {
      const spec = CHEMICAL_CORE_DB[selectedLibKey] || filteredCoreList[0];
      if (!spec) return;
      updateCurrentFormula({
        ...currentFormula,
        [`L1_${spec.cas}`]: {
          layer: "L1_CORE",
          cas: spec.cas,
          sku_id: null,
          gross_g: 0.25,
          dilution_pct: spec.ifra_cat4_max > 5.0 ? 100.0 : 10.0,
          solvent: spec.ifra_cat4_max > 5.0 ? "None (100%純原液)" : "DPG (二丙二醇)",
        },
      });
    } else if (libLayer === "L2") {
      const sku = DEFAULT_COMMERCIAL_SKUS[selectedLibKey] || filteredSkuList[0];
      if (!sku) return;
      updateCurrentFormula({
        ...currentFormula,
        [`L2_${sku.sku_id}`]: {
          layer: "L2_SKU",
          cas: sku.cas,
          sku_id: sku.sku_id,
          gross_g: 0.25,
          dilution_pct: sku.dilution_pct,
          solvent: sku.solvent,
        },
      });
    } else {
      const cust = workspace.custom_materials[selectedLibKey] || customList[0];
      if (!cust) return;
      updateCurrentFormula({
        ...currentFormula,
        [`L3_${cust.custom_id}`]: {
          layer: "L3_CUSTOM",
          cas: cust.cas,
          custom_id: cust.custom_id,
          gross_g: 0.25,
          dilution_pct: cust.dilution_pct,
          solvent: cust.solvent,
        },
      });
    }
  };

  const radarGeometry = useMemo(() => {
    const cx = 130;
    const cy = 130;
    const maxR = 88;
    const items = analysis.eight_radar;
    const maxVal = Math.max(40, ...items.map((i) => i.value));

    const points = items.map((item, idx) => {
      const angle = (idx / items.length) * Math.PI * 2 - Math.PI / 2;
      const ratio = Math.min(1, item.value / maxVal);
      const r = ratio * maxR;
      return {
        x: cx + Math.cos(angle) * r,
        y: cy + Math.sin(angle) * r,
        lx: cx + Math.cos(angle) * (maxR + 22),
        ly: cy + Math.sin(angle) * (maxR + 22),
        axis: item.axis,
        value: item.value,
      };
    });
    const polygon = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    return { cx, cy, maxR, points, polygon };
  }, [analysis.eight_radar]);

  return (
    <div className="min-h-full w-full bg-[#FDFDFB] text-[#18181B]">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-col justify-between gap-4 border-b border-[#18181B]/30 pb-6 md:flex-row md:items-end">
          <div>
            <div className="font-mono text-[10px] tracking-[0.25em] text-[#71717A]">
              LAYER 02 // SANNA ARCHITECTURAL FORMULA SHEET（精密結構製圖）
            </div>
            <h1 className="mt-2 font-serif text-3xl font-normal tracking-tight text-[#18181B]">{activeMod}</h1>
            <input
              type="text"
              value={workspace.mod_notes?.[activeMod] || ""}
              onChange={(e) =>
                onUpdateWorkspace({
                  ...workspace,
                  mod_notes: { ...workspace.mod_notes, [activeMod]: e.target.value },
                })
              }
              placeholder="輸入本版氣味設計筆記..."
              className="mt-1 w-full bg-transparent font-serif text-xs italic text-[#71717A] focus:text-[#18181B] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={onOpenPaintByOdor}
              className="border border-[#18181B]/40 bg-white px-3.5 py-2 font-mono text-[10px] tracking-wider text-[#18181B] transition hover:border-[#18181B]"
            >
              銅版等高線視覺卡
            </button>
            <button
              onClick={onProceedToPublishLayer}
              className="inline-flex items-center gap-1.5 border border-[#18181B] bg-[#18181B] px-4 py-2 font-mono text-[10px] tracking-wider text-white transition hover:bg-white hover:text-[#18181B]"
            >
              <span>定案進入第三層：發表與原料訂購</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <div className="border border-[#18181B]/20 bg-white p-4">
              <div className="flex items-center justify-between font-mono text-[10px] text-[#71717A]">
                <span>01 // NOTE & CAS PARSER</span>
                <span>支援 180 筆 CAS · 自動區分稀釋 % 與克數</span>
              </div>
              <div className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleNoteParse()}
                  placeholder="例如：rose ketone 10% 0.05g, 檀香 0.6g, 佛手柑 0.4g"
                  className="flex-1 border-b border-[#18181B]/30 bg-transparent px-2 py-1.5 text-xs focus:border-[#18181B] focus:outline-none"
                />
                <button
                  onClick={handleNoteParse}
                  className="inline-flex items-center gap-1 border border-[#18181B] px-4 py-1.5 font-mono text-[10px] hover:bg-[#18181B] hover:text-white"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>解析寫入</span>
                </button>
              </div>
              {parseLogs.length > 0 && (
                <div className="mt-2.5 space-y-0.5 font-mono text-[10px] text-[#18181B]">
                  {parseLogs.map((l, i) => (
                    <div key={i}>{l}</div>
                  ))}
                </div>
              )}
              {unmatchedWarnings.length > 0 && (
                <div className="mt-2.5 font-mono text-[10px] text-[#991B1B]">
                  ⚠️ 未比對到：「{unmatchedWarnings.join("、")}」 — 請從下方原料庫選單加入。
                </div>
              )}
            </div>

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#71717A]">
                <span>02 // PROPORTION BLUEPRINT</span>
                <div className="flex items-center gap-3">
                  <select
                    value={workspace.region_id}
                    onChange={(e) =>
                      onUpdateWorkspace({ ...workspace, region_id: e.target.value as WorkspaceState["region_id"] })
                    }
                    className="border-b border-[#18181B]/40 bg-transparent text-[#18181B] focus:outline-none"
                  >
                    {Object.entries(REGULATORY_REGIONS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.code}
                      </option>
                    ))}
                  </select>
                  <select
                    value={workspace.tier_id}
                    onChange={(e) =>
                      onUpdateWorkspace({ ...workspace, tier_id: e.target.value as WorkspaceState["tier_id"] })
                    }
                    className="border-b border-[#18181B]/40 bg-transparent text-[#18181B] focus:outline-none"
                  >
                    {Object.entries(PERFUME_CONCENTRATION_PRESETS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.zh}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto border-y border-[#18181B]/40 bg-white">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#18181B]/20 font-mono text-[9px] uppercase tracking-widest text-[#71717A]">
                      <th className="py-3 pl-3">原料名稱 / 香階</th>
                      <th className="px-2 py-3">CAS</th>
                      <th className="px-2 py-3 text-right">稀釋 %</th>
                      <th className="px-2 py-3">溶劑</th>
                      <th className="px-2 py-3 text-right">投料 (g)</th>
                      <th className="px-2 py-3 text-right">純油佔比</th>
                      <th className="py-3 pr-3 text-right">刪</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#18181B]/10 text-xs">
                    {analysis.compounding_rows.map((row) => {
                      const entry = currentFormula[row.line_id];
                      const stat = analysis.ifra_status[row.line_id];
                      const isAlert = stat && (stat.eu_banned || !stat.is_safe);
                      return (
                        <tr key={row.line_id} className={isAlert ? "bg-[#FEF2F2]/70" : "hover:bg-[#FAF9F6]"}>
                          <td className="py-2.5 pl-3">
                            <div className="font-serif text-[13px] text-[#18181B]">{row.name_disp}</div>
                            <div className="font-mono text-[9px] text-[#71717A]">
                              {row.note} · MW {row.mol_w.toFixed(0)} · {row.supplier}
                            </div>
                          </td>
                          <td className="px-2 py-2.5 font-mono text-[10px] text-[#71717A]">{row.cas}</td>
                          <td className="px-2 py-2.5 text-right">
                            <select
                              value={row.dilution_pct}
                              onChange={(e) =>
                                updateCurrentFormula({
                                  ...currentFormula,
                                  [row.line_id]: { ...entry, dilution_pct: parseFloat(e.target.value) },
                                })
                              }
                              className="border-b border-[#18181B]/20 bg-transparent font-mono text-[11px] focus:outline-none"
                            >
                              {DILUTION_TIERS.map((d) => (
                                <option key={d} value={d}>
                                  {d}%
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2 py-2.5">
                            <select
                              value={row.solvent}
                              onChange={(e) =>
                                updateCurrentFormula({
                                  ...currentFormula,
                                  [row.line_id]: { ...entry, solvent: e.target.value },
                                })
                              }
                              className="max-w-[95px] border-b border-[#18181B]/20 bg-transparent font-mono text-[10px] focus:outline-none"
                            >
                              {SOLVENT_CHOICES.map((s) => (
                                <option key={s} value={s}>
                                  {s.split(" ")[0]}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2 py-2.5 text-right">
                            <input
                              type="number"
                              step="0.01"
                              min="0.001"
                              value={row.gross_g}
                              onChange={(e) =>
                                updateCurrentFormula({
                                  ...currentFormula,
                                  [row.line_id]: {
                                    ...entry,
                                    gross_g: Math.max(0.001, parseFloat(e.target.value) || 0),
                                  },
                                })
                              }
                              className="w-14 border-b border-[#18181B]/50 bg-transparent text-right font-mono text-xs tabular-nums focus:outline-none"
                            />
                          </td>
                          <td className={`px-2 py-2.5 text-right font-mono text-[11px] tabular-nums ${isAlert ? "font-semibold text-[#991B1B]" : "text-[#52525B]"}`}>
                            {row.pct}%
                          </td>
                          <td className="py-2.5 pr-3 text-right">
                            <button
                              onClick={() => {
                                const next = { ...currentFormula };
                                delete next[row.line_id];
                                updateCurrentFormula(next);
                              }}
                              className="text-[#A1A1AA] hover:text-[#18181B]"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div className="flex flex-wrap items-center gap-2 border-t border-[#18181B]/20 bg-[#FAF9F6] px-3 py-3">
                  <div className="flex border border-[#18181B]/30 bg-white font-mono text-[9px]">
                    {(["L1", "L2", "L3"] as const).map((layer) => (
                      <button
                        key={layer}
                        onClick={() => {
                          setLibLayer(layer);
                          if (layer === "L1") setSelectedLibKey("54464-57-2");
                          if (layer === "L2") setSelectedLibKey(Object.keys(DEFAULT_COMMERCIAL_SKUS)[0]);
                          if (layer === "L3" && customList[0]) setSelectedLibKey(customList[0].custom_id);
                        }}
                        className={`px-2 py-1 ${libLayer === layer ? "bg-[#18181B] text-white" : "text-[#71717A]"}`}
                      >
                        {layer}
                      </button>
                    ))}
                  </div>

                  <div className="relative flex-1 min-w-[130px]">
                    <Search className="pointer-events-none absolute left-2 top-1.5 h-3 w-3 text-[#71717A]" />
                    <input
                      type="text"
                      value={libQuery}
                      onChange={(e) => setLibQuery(e.target.value)}
                      placeholder="搜尋 CAS / 名稱..."
                      className="w-full border-b border-[#18181B]/30 bg-transparent py-1 pl-6 pr-2 font-mono text-[11px] focus:outline-none"
                    />
                  </div>

                  <select
                    value={selectedLibKey}
                    onChange={(e) => setSelectedLibKey(e.target.value)}
                    className="max-w-xs border-b border-[#18181B]/30 bg-transparent px-2 py-1 font-mono text-[11px] focus:outline-none"
                  >
                    {libLayer === "L1" &&
                      filteredCoreList.map((c) => (
                        <option key={c.cas} value={c.cas}>
                          [{c.cas}] {c.name_cn}
                        </option>
                      ))}
                    {libLayer === "L2" &&
                      filteredSkuList.map((s) => (
                        <option key={s.sku_id} value={s.sku_id}>
                          [{s.supplier_zh}] {s.trade_name_cn}
                        </option>
                      ))}
                    {libLayer === "L3" &&
                      (customList.length > 0 ? (
                        customList.map((cu) => (
                          <option key={cu.custom_id} value={cu.custom_id}>
                            {cu.name_cn}
                          </option>
                        ))
                      ) : (
                        <option value="">（尚無私有原料）</option>
                      ))}
                  </select>

                  <button
                    onClick={handleAddFromLibrary}
                    className="inline-flex items-center gap-1 border border-[#18181B] bg-white px-3 py-1 font-mono text-[10px] hover:bg-[#18181B] hover:text-white"
                  >
                    <Plus className="h-3 w-3" />
                    <span>加入</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-4">
            <div className="border border-[#18181B]/20 bg-white p-5">
              <div className="border-b border-[#18181B]/15 pb-2 font-mono text-[10px] tracking-widest text-[#71717A]">
                03 // EIGHT-AXIS ODOR RADAR（八大香調光譜）
              </div>
              <svg viewBox="0 0 260 260" className="mx-auto mt-3 h-60 w-60">
                {[0.33, 0.66, 1.0].map((scale) => (
                  <circle
                    key={scale}
                    cx={radarGeometry.cx}
                    cy={radarGeometry.cy}
                    r={radarGeometry.maxR * scale}
                    fill="none"
                    stroke="#18181B"
                    strokeOpacity={0.12}
                    strokeWidth={0.6}
                  />
                ))}
                {radarGeometry.points.map((pt, i) => {
                  const angle = (i / radarGeometry.points.length) * Math.PI * 2 - Math.PI / 2;
                  return (
                    <g key={pt.axis}>
                      <line
                        x1={radarGeometry.cx}
                        y1={radarGeometry.cy}
                        x2={radarGeometry.cx + Math.cos(angle) * radarGeometry.maxR}
                        y2={radarGeometry.cy + Math.sin(angle) * radarGeometry.maxR}
                        stroke="#18181B"
                        strokeOpacity={0.14}
                        strokeWidth={0.6}
                      />
                      <text
                        x={pt.lx}
                        y={pt.ly}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        className="fill-[#52525B] font-mono text-[8px]"
                      >
                        {pt.axis.split(" ")[0]}
                      </text>
                    </g>
                  );
                })}
                <polygon
                  points={radarGeometry.polygon}
                  fill="#18181B"
                  fillOpacity={0.12}
                  stroke="#18181B"
                  strokeWidth={1.1}
                />
              </svg>
            </div>

            <div className="border border-[#18181B]/20 bg-white p-5 space-y-3 font-mono text-xs">
              <div className="border-b border-[#18181B]/15 pb-2 text-[10px] tracking-widest text-[#71717A]">
                04 // ARCHITECTURAL METRICS
              </div>
              <div className="flex justify-between">
                <span className="text-[#71717A]">母液總重 (Gross)</span>
                <span>{analysis.total_gross_g.toFixed(3)} g</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71717A]">純香精淨重 (Active)</span>
                <span>{analysis.total_active_g.toFixed(3)} g</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71717A]">混合比重 (20°C)</span>
                <span>ρ = {analysis.jus_sg}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71717A]">留香動力學指數</span>
                <span>{analysis.tenacity_score} / 100</span>
              </div>
              <div className="flex justify-between border-t border-[#18181B]/15 pt-2.5">
                <span className="text-[#71717A]">法規預審狀態</span>
                <span className={analysis.all_ifra_pass ? "text-[#18181B]" : "text-[#991B1B]"}>
                  {analysis.all_ifra_pass ? "PASS (可進第三層發表)" : "需修正超標原料"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
