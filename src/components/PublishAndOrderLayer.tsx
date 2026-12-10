"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_COMMERCIAL_SKUS,
  OLFACTORY_FAMILY_META,
  PERFUME_CONCENTRATION_PRESETS,
  REGULATORY_REGIONS,
} from "@/lib/v8LibraryData";
import { exportTfdaPifExcel, openTfda16PrintableDossier } from "@/lib/clientExport";
import {
  FormulaAnalysis,
  MaterialOrderItem,
  PublishedGalaxyItem,
  UserSession,
  WorkspaceState,
} from "@/types/formula";
import SocialScentCosmosCanvas from "./SocialScentCosmosCanvas";
import {
  Lock,
  Sparkles,
  Printer,
  FileSpreadsheet,
  ShoppingBag,
  Scale,
  Send,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

interface PublishAndOrderLayerProps {
  lang: "zh" | "en";
  user: UserSession;
  workspace: WorkspaceState;
  analysis: FormulaAnalysis;
  subView: "GALAXY" | "TABLE";
  onUpdateWorkspace: (next: WorkspaceState) => void;
  onUpgradeRequest: (reason: string) => void;
  onTelemetry: (eventType: string, payload?: unknown) => void;
}

const PACK_SIZES = [5, 10, 30, 50];

export default function PublishAndOrderLayer({
  lang,
  user,
  workspace,
  analysis,
  subView,
  onUpdateWorkspace,
  onUpgradeRequest,
  onTelemetry,
}: PublishAndOrderLayerProps) {
  const activeMod = workspace.active_mod;
  const tierInfo = PERFUME_CONCENTRATION_PRESETS[workspace.tier_id] || PERFUME_CONCENTRATION_PRESETS.EdP_15;
  const regionInfo = REGULATORY_REGIONS[workspace.region_id] || REGULATORY_REGIONS.EU;

  const isLockedForFree = user.role !== "admin" && user.plan_tier === "Free";

  const [galaxies, setGalaxies] = useState<PublishedGalaxyItem[]>([]);
  const [publishing, setPublishing] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState(false);

  const [packSelection, setPackSelection] = useState<Record<string, { supplier: string; sizeG: number; qty: number }>>({});
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [submittedOrderId, setSubmittedOrderId] = useState<string | null>(null);

  const [brandName, setBrandName] = useState("");
  const [saName, setSaName] = useState("");
  const [ndaRefNo] = useState(`NDA-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-10`);
  const [saDispatched, setSaDispatched] = useState(false);

  useEffect(() => {
    fetch("/api/publish")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.galaxies)) setGalaxies(d.galaxies);
      })
      .catch(() => {});
  }, []);

  const orderItems: MaterialOrderItem[] = useMemo(() => {
    return analysis.compounding_rows.map((row) => {
      const matchingSkus = Object.values(DEFAULT_COMMERCIAL_SKUS).filter((s) => s.cas === row.cas);
      const defaultSupplier = matchingSkus[0]?.supplier_zh || row.supplier || "單體庫 / 基礎原料";
      const sel = packSelection[row.line_id] || {
        supplier: defaultSupplier,
        sizeG: row.gross_g > 5 ? 30 : 10,
        qty: 1,
      };
      const unitBase = row.cost_per_g > 0 ? row.cost_per_g : 12.0;
      const unitPriceNtd = Math.round(unitBase * sel.sizeG + 45);
      return {
        cas: row.cas,
        name_disp: row.name_disp,
        supplier: sel.supplier,
        pack_size_g: sel.sizeG,
        quantity: sel.qty,
        unit_price_ntd: unitPriceNtd,
        subtotal_ntd: unitPriceNtd * sel.qty,
      };
    });
  }, [analysis.compounding_rows, packSelection]);

  const totalOrderNtd = useMemo(() => orderItems.reduce((s, it) => s + it.subtotal_ntd, 0), [orderItems]);

  const handlePublishToCosmos = async () => {
    if (isLockedForFree) {
      onUpgradeRequest("免費用戶可預覽香氛社交宇宙，升級 Pro 版即可將您的配方星系正式發表並與其他調香師交流。");
      return;
    }
    setPublishing(true);
    try {
      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: user.username,
          display_name: user.display_name,
          mod_name: activeMod,
          mod_note: workspace.mod_notes?.[activeMod] || "",
          tier_id: workspace.tier_id,
          family_pct: analysis.family_pct,
          notes_pct: analysis.notes_pct,
          tenacity_score: analysis.tenacity_score,
          all_ifra_pass: analysis.all_ifra_pass,
        }),
      });
      const data = await res.json();
      if (data.galaxy) {
        setGalaxies((prev) => [data.galaxy, ...prev]);
        setPublishSuccess(true);
        onTelemetry("PUBLISH_GALAXY", { mod_name: activeMod, tier_id: workspace.tier_id });
      }
    } finally {
      setPublishing(false);
    }
  };

  const handleSubmitMaterialOrder = async () => {
    if (isLockedForFree) {
      onUpgradeRequest("升級 Pro 版即可直接送出「DIY 原料組包訂購單」，由認證供應商分裝寄出原料與 SDS 安全資料表，低門檻在家或工作室自行調配。");
      return;
    }
    setOrderSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: user.username,
          display_name: user.display_name,
          mod_name: activeMod,
          items: orderItems,
          total_ntd: totalOrderNtd,
        }),
      });
      const data = await res.json();
      if (data.order?.order_id) {
        setSubmittedOrderId(data.order.order_id);
        onTelemetry("SUBMIT_MATERIAL_ORDER", {
          mod_name: activeMod,
          total_ntd: totalOrderNtd,
          item_count: orderItems.length,
        });
      }
    } finally {
      setOrderSubmitting(false);
    }
  };

  const checkedMap = workspace.dosed_checklist?.[activeMod] || {};

  if (subView === "GALAXY") {
    return (
      <SocialScentCosmosCanvas
        lang={lang}
        galaxies={galaxies}
        activeModName={activeMod}
        isLockedForFree={isLockedForFree}
        publishing={publishing}
        publishSuccess={publishSuccess}
        onPublishCurrent={handlePublishToCosmos}
      />
    );
  }

  return (
    <div className="min-h-full w-full bg-[#FAF9F6] px-6 py-10 text-[#111111]">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#111111] pb-5 md:flex-row md:items-end">
          <div>
            <div className="font-mono text-[10px] tracking-[0.25em] text-[#71717A]">
              LAYER 03 // COMPLIANCE DOSSIER & DIY MATERIAL KIT ORDERING
            </div>
            <h1 className="mt-1.5 font-serif text-3xl font-normal">
              {activeMod} — 合規檔案與原料組包訂購
            </h1>
          </div>
          {isLockedForFree && (
            <button
              onClick={() =>
                onUpgradeRequest("免費用戶可預覽第三層完整法規報表與原料訂購單，升級 Pro 版即可下載 PIF 文件並送出材料訂購。")
              }
              className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#111111] px-4 py-2 font-mono text-[11px] text-white"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>FREE 預覽模式 · 升級 PRO 解鎖下載與下單</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="border border-[#111111] bg-white p-6">
              <div className="flex items-center justify-between border-b border-[#111111]/20 pb-3">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold">
                  <ShoppingBag className="h-4 w-4" />
                  <span>01 // 研發原料組包訂購（DIY MATERIAL KIT ORDERING）</span>
                </div>
                <span className="font-mono text-[10px] text-[#71717A]">低法規門檻 · 附 COA / SDS 原廠分裝直寄</span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[#52525B]">
                無需承擔整批成品代工高起訂量與複雜工廠登錄門檻。系統已自動將本配方所需單體與精油轉換為分裝採購清單，您可自由選擇供應商與瓶裝規格（5g–50g）：
              </p>

              <div className="mt-4 overflow-x-auto border-y border-[#111111]/30">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#111111]/20 font-mono text-[9px] uppercase text-[#71717A]">
                      <th className="py-2.5 pl-2">原料 / CAS</th>
                      <th className="px-2 py-2.5">供應商選擇</th>
                      <th className="px-2 py-2.5">分裝規格</th>
                      <th className="px-2 py-2.5 text-center">數量</th>
                      <th className="py-2.5 pr-2 text-right">小計 (NTD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7] text-xs">
                    {analysis.compounding_rows.map((row, idx) => {
                      const item = orderItems[idx];
                      const matchingSkus = Object.values(DEFAULT_COMMERCIAL_SKUS).filter((s) => s.cas === row.cas);
                      const supplierOptions = Array.from(
                        new Set([row.supplier, ...matchingSkus.map((s) => s.supplier_zh), "中興化工", "單體庫 / IFF 規格"])
                      );

                      return (
                        <tr key={row.line_id}>
                          <td className="py-2.5 pl-2">
                            <div className="font-serif text-[13px]">{row.name_disp}</div>
                            <div className="font-mono text-[9px] text-[#71717A]">
                              配方需 {row.gross_g.toFixed(2)}g · {row.cas}
                            </div>
                          </td>
                          <td className="px-2 py-2.5">
                            <select
                              value={item.supplier}
                              onChange={(e) =>
                                setPackSelection((prev) => ({
                                  ...prev,
                                  [row.line_id]: {
                                    supplier: e.target.value,
                                    sizeG: item.pack_size_g,
                                    qty: item.quantity,
                                  },
                                }))
                              }
                              className="max-w-[115px] border-b border-[#111111]/30 bg-transparent font-mono text-[10px] focus:outline-none"
                            >
                              {supplierOptions.map((sup) => (
                                <option key={sup} value={sup}>
                                  {sup}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2 py-2.5">
                            <select
                              value={item.pack_size_g}
                              onChange={(e) =>
                                setPackSelection((prev) => ({
                                  ...prev,
                                  [row.line_id]: {
                                    supplier: item.supplier,
                                    sizeG: parseInt(e.target.value, 10),
                                    qty: item.quantity,
                                  },
                                }))
                              }
                              className="border-b border-[#111111]/30 bg-transparent font-mono text-[10px] focus:outline-none"
                            >
                              {PACK_SIZES.map((sz) => (
                                <option key={sz} value={sz}>
                                  {sz}g 避光瓶
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2 py-2.5 text-center">
                            <input
                              type="number"
                              min={1}
                              max={20}
                              value={item.quantity}
                              onChange={(e) =>
                                setPackSelection((prev) => ({
                                  ...prev,
                                  [row.line_id]: {
                                    supplier: item.supplier,
                                    sizeG: item.pack_size_g,
                                    qty: Math.max(1, parseInt(e.target.value, 10) || 1),
                                  },
                                }))
                              }
                              className="w-10 border-b border-[#111111]/40 bg-transparent text-center font-mono text-xs"
                            />
                          </td>
                          <td className="py-2.5 pr-2 text-right font-mono tabular-nums">
                            NT$ {item.subtotal_ntd.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="font-mono text-xs">
                  <span className="text-[#71717A]">原料組包預估總額（含 SDS/COA）：</span>
                  <span className="text-base font-bold">NT$ {totalOrderNtd.toLocaleString()}</span>
                </div>

                <button
                  onClick={handleSubmitMaterialOrder}
                  disabled={orderSubmitting}
                  className="inline-flex items-center gap-2 bg-[#111111] px-5 py-2.5 font-mono text-[11px] text-white transition hover:bg-[#27272A]"
                >
                  {isLockedForFree ? <Lock className="h-3.5 w-3.5" /> : <ShoppingBag className="h-3.5 w-3.5" />}
                  <span>
                    {submittedOrderId
                      ? `✓ 已送出訂單 (${submittedOrderId})`
                      : isLockedForFree
                      ? "送出材料組包訂購單（Pro 解鎖）"
                      : "送出材料組包訂購單"}
                  </span>
                </button>
              </div>
            </div>

            <div className="border border-[#111111] bg-white p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#111111]/20 pb-3">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold">
                  {analysis.all_ifra_pass ? <ShieldCheck className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4 text-[#991B1B]" />}
                  <span>02 // ONE-CLICK COMPLIANCE（IFRA · 歐盟 82 項過敏原 · MoS · PIF 16 項）</span>
                </div>
                <span className="font-mono text-[10px]">MIN MoS: {analysis.min_mos}</span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 font-mono text-xs">
                <div className="border border-[#E4E4E7] bg-[#FAF9F6] p-3">
                  <div className="text-[10px] text-[#71717A]">IFRA 51ST CAT.4</div>
                  <div className="mt-1 font-semibold">{analysis.all_ifra_pass ? "PASS 合規" : "BREACH 需調整"}</div>
                </div>
                <div className="border border-[#E4E4E7] bg-[#FAF9F6] p-3">
                  <div className="text-[10px] text-[#71717A]">安全邊際 (MoS)</div>
                  <div className="mt-1 font-semibold">{analysis.min_mos >= 100 ? `${analysis.min_mos} (>=100 安全)` : `${analysis.min_mos} (警戒)`}</div>
                </div>
                <div className="border border-[#E4E4E7] bg-[#FAF9F6] p-3">
                  <div className="text-[10px] text-[#71717A]">EU 82 項需標示致敏原</div>
                  <div className="mt-1 font-semibold">{analysis.declared_allergens.length} 項 (&gt;10 ppm)</div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="品牌方名稱（PIF 第1項）"
                  className="border border-[#D4D4D8] bg-[#FAF9F6] px-2.5 py-1.5"
                />
                <input
                  type="text"
                  value={saName}
                  onChange={(e) => setSaName(e.target.value)}
                  placeholder="合作安全評估師 SA 姓名"
                  className="border border-[#D4D4D8] bg-[#FAF9F6] px-2.5 py-1.5"
                />
                <button
                  onClick={() => {
                    if (isLockedForFree) {
                      onUpgradeRequest("升級 Pro 版即可在平台內一鍵派單給合作安全評估師（SA）進行 Part B 毒理簽署。");
                      return;
                    }
                    setSaDispatched(true);
                    onTelemetry("DISPATCH_SA_PART_B", { mod_name: activeMod, sa_name: saName });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 border border-[#111111] px-3 py-1.5 font-mono text-[10px] hover:bg-[#111111] hover:text-white"
                >
                  {isLockedForFree ? <Lock className="h-3 w-3" /> : <Send className="h-3 w-3" />}
                  <span>{saDispatched ? "✓ 已派單 SA 審核 Part B" : "平台內派單 SA 簽署"}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
                <button
                  onClick={() => {
                    if (isLockedForFree) {
                      onUpgradeRequest("免費用戶無法下載稽查級 PIF 16 項報告，請升級 Pro 版解鎖。");
                      return;
                    }
                    openTfda16PrintableDossier({
                      modName: activeMod,
                      perfumerName: user.display_name,
                      brandName,
                      saName,
                      ndaRefNo,
                      tierLabel: tierInfo.zh,
                      dosageRatio: tierInfo.ratio,
                      regionLabel: regionInfo.name_zh,
                      analysis,
                    });
                  }}
                  className="flex items-center justify-center gap-1.5 bg-[#111111] py-2.5 font-mono text-[11px] text-white hover:bg-[#27272A]"
                >
                  {isLockedForFree ? <Lock className="h-3.5 w-3.5" /> : <Printer className="h-3.5 w-3.5" />}
                  <span>匯出 TFDA PIF 16 項 Part A 報告書</span>
                </button>

                <button
                  onClick={() => {
                    if (isLockedForFree) {
                      onUpgradeRequest("免費用戶無法匯出暴露量 Excel，請升級 Pro 版解鎖。");
                      return;
                    }
                    exportTfdaPifExcel(activeMod, user.display_name, tierInfo.ratio, analysis);
                  }}
                  className="flex items-center justify-center gap-1.5 border border-[#111111] bg-white py-2.5 font-mono text-[11px] text-[#111111] hover:bg-[#F4F4F5]"
                >
                  {isLockedForFree ? <Lock className="h-3.5 w-3.5" /> : <FileSpreadsheet className="h-3.5 w-3.5" />}
                  <span>下載 MoS 與 82 項致敏原 Excel</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="border border-[#111111] bg-white p-6">
              <div className="flex items-center justify-between border-b border-[#111111]/20 pb-3">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold">
                  <Scale className="h-4 w-4" />
                  <span>03 // 調製智能 CHECK 表（SMART LAB SOP）</span>
                </div>
                <span className="font-mono text-[10px] text-[#71717A]">熟成 {analysis.maceration.days} 天</span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[#52525B]">
                收到原料組包後，請依工業標準投料順序（<strong>後調 Base ➔ 中調 Mid ➔ 前調 Top</strong>）於精密天平逐項歸零稱重並勾選核對：
              </p>

              <div className="mt-4 divide-y divide-[#E4E4E7] border-y border-[#111111]/30">
                {analysis.compounding_rows.map((row) => {
                  const isChecked = Boolean(checkedMap[row.line_id]);
                  return (
                    <label
                      key={row.line_id}
                      className="flex cursor-pointer items-center justify-between py-3 text-xs hover:bg-[#FAF9F6]"
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) =>
                            onUpdateWorkspace({
                              ...workspace,
                              dosed_checklist: {
                                ...workspace.dosed_checklist,
                                [activeMod]: {
                                  ...checkedMap,
                                  [row.line_id]: e.target.checked,
                                },
                              },
                            })
                          }
                          className="mt-0.5 h-3.5 w-3.5 accent-[#111111]"
                        />
                        <div>
                          <div className={isChecked ? "line-through text-[#A1A1AA]" : "font-serif text-[13px] text-[#111111]"}>
                            #{row.seq} [{row.note}] {row.name_disp}
                          </div>
                          <div className="font-mono text-[9px] text-[#71717A]">
                            {row.dilution_pct}% · {row.solvent.split(" ")[0]} · 比重 {row.eff_sg}
                          </div>
                        </div>
                      </div>

                      <div className="text-right font-mono tabular-nums">
                        <div className="font-semibold text-[#111111]">
                          +{row.gross_g.toFixed(3)}g <span className="font-normal text-[#71717A]">({row.drops}滴)</span>
                        </div>
                        <div className="text-[10px] text-[#71717A]">天平累計 {row.cumulative_g.toFixed(3)}g</div>
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="mt-4 border border-dashed border-[#111111]/30 bg-[#FAF9F6] p-3 text-[11px] leading-relaxed text-[#52525B]">
                <strong className="font-mono text-[#111111]">[熟成與冷濾工藝提示] </strong>
                {analysis.maceration.desc}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
