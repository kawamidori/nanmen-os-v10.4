"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { analyzeFormulaComplete } from "@/lib/v8CoreEngine";
import { createMezzotintPaperTexture } from "@/lib/mezzotintEngine";
import { OLFACTORY_FAMILY_META, PERFUME_CONCENTRATION_PRESETS } from "@/lib/v8LibraryData";
import { FormulaAnalysis, UserSession, WorkspaceState } from "@/types/formula";
import { Plus, Trash2, Edit3, Check, Lock, Sparkles, ArrowUpRight } from "lucide-react";

interface GalaxyOverviewLayerProps {
  lang: "zh" | "en";
  user: UserSession;
  workspace: WorkspaceState;
  subView: "GALAXY" | "TABLE";
  onUpdateWorkspace: (next: WorkspaceState) => void;
  onSelectModForCultivation: (modName: string) => void;
  onUpgradeRequest: (reason: string) => void;
}

/**
 * Renders an individual Mezzotint Copperplate Galaxy Thumbnail with 3 distinct tonal levels:
 * Deep velvet black ink, midtone cross-hatch volume, and burnished white stipple/lines.
 */
function MezzotintGalaxyPlate({ analysis }: { analysis: FormulaAnalysis }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const grain = createMezzotintPaperTexture(160, 160);

    // Tone 1: Deep velvet black ink
    ctx.fillStyle = "#060608";
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h / 2);

    // Tone 2: Midtone rocker halo
    const midGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, 84);
    midGrad.addColorStop(0, "rgba(244, 241, 234, 0.36)");
    midGrad.addColorStop(0.5, "rgba(155, 150, 142, 0.18)");
    midGrad.addColorStop(1, "rgba(6, 6, 8, 0)");
    ctx.fillStyle = midGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 84, 0, Math.PI * 2);
    ctx.fill();

    // Engraved drypoint white boundary rings
    [28, 52, 76].forEach((r, idx) => {
      ctx.strokeStyle = idx === 2 ? "rgba(255, 255, 255, 0.38)" : "rgba(244, 241, 234, 0.22)";
      ctx.lineWidth = 0.7;
      ctx.setLineDash(idx === 1 ? [3, 3] : []);
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.62, 0.25, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Tone 3: Burnished white stipple & subtle family tint highlights
    const families = Object.entries(analysis.family_pct);
    families.forEach(([fam, pct], fIdx) => {
      const meta = OLFACTORY_FAMILY_META[fam as keyof typeof OLFACTORY_FAMILY_META] || OLFACTORY_FAMILY_META.Woody;
      const dots = Math.max(18, Math.round(pct * 1.4));
      for (let d = 0; d < dots; d++) {
        const a = meta.angleRad + (d / dots) * 1.6 + fIdx * 0.4;
        const dist = 16 + ((d * 19 + fIdx * 7) % 58);
        const px = Math.cos(a) * dist;
        const py = Math.sin(a) * dist * 0.64;

        if (d % 4 === 0) {
          // Crisp white stipple & drypoint line defining volume edge
          ctx.fillStyle = "rgba(255, 253, 248, 0.9)";
          ctx.fillRect(px, py, d % 8 === 0 ? 4.2 : 1.3, 1.0);
        } else {
          // Midtone engraved tint
          ctx.fillStyle = meta.color + "88";
          ctx.fillRect(px, py, 1.3, 1.3);
        }
      }
    });

    // Dark etched core with white rim
    ctx.fillStyle = "#050507";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.restore();

    const pat = ctx.createPattern(grain, "repeat");
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
    }
  }, [analysis]);

  return <canvas ref={canvasRef} width={220} height={220} className="mx-auto my-3 h-44 w-44 rounded-full border border-white/25" />;
}

export default function GalaxyOverviewLayer({
  lang,
  user,
  workspace,
  subView,
  onUpdateWorkspace,
  onSelectModForCultivation,
  onUpgradeRequest,
}: GalaxyOverviewLayerProps) {
  const [editingMod, setEditingMod] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  const [newModName, setNewModName] = useState("");

  const modEntries = useMemo(() => {
    const tierInfo = PERFUME_CONCENTRATION_PRESETS[workspace.tier_id] || PERFUME_CONCENTRATION_PRESETS.EdP_15;
    return Object.entries(workspace.mods).map(([name, formula]) => ({
      name,
      note: workspace.mod_notes?.[name] || "",
      formula,
      analysis: analyzeFormulaComplete(formula, tierInfo.ratio, workspace.custom_materials || {}),
    }));
  }, [workspace]);

  const isFreeTier = user.role !== "admin" && user.plan_tier === "Free";
  const maxAllowedMods = isFreeTier ? 3 : 999;

  const handleCreateMod = () => {
    if (modEntries.length >= maxAllowedMods) {
      onUpgradeRequest("免費版方案上限為 3 個配方星系（Mod）。升級 Pro 版即可解鎖無限星系培養與第三層發表訂購功能。");
      return;
    }
    const title = newModName.trim() || `Mod ${modEntries.length + 1} · 新氣味星系`;
    if (workspace.mods[title]) return;

    onUpdateWorkspace({
      ...workspace,
      mods: {
        ...workspace.mods,
        [title]: {
          "L1_54464-57-2": {
            layer: "L1_CORE",
            cas: "54464-57-2",
            sku_id: null,
            gross_g: 1.0,
            dilution_pct: 50,
            solvent: "DPG (二丙二醇)",
          },
          "L1_89957-91-5": {
            layer: "L1_CORE",
            cas: "89957-91-5",
            sku_id: null,
            gross_g: 0.4,
            dilution_pct: 100,
            solvent: "None (100%純原液)",
          },
        },
      },
      mod_notes: {
        ...workspace.mod_notes,
        [title]: "全新建立的嗅覺星系草稿",
      },
      active_mod: title,
    });
    setNewModName("");
  };

  const handleRenameMod = (oldName: string) => {
    const trimmed = renameText.trim();
    if (!trimmed || trimmed === oldName || workspace.mods[trimmed]) {
      setEditingMod(null);
      return;
    }
    const nextMods: WorkspaceState["mods"] = {};
    const nextNotes: Record<string, string> = {};
    Object.entries(workspace.mods).forEach(([k, v]) => {
      const targetKey = k === oldName ? trimmed : k;
      nextMods[targetKey] = v;
      nextNotes[targetKey] = workspace.mod_notes?.[k] || "";
    });
    onUpdateWorkspace({
      ...workspace,
      mods: nextMods,
      mod_notes: nextNotes,
      active_mod: workspace.active_mod === oldName ? trimmed : workspace.active_mod,
    });
    setEditingMod(null);
  };

  const handleDeleteMod = (targetName: string) => {
    if (modEntries.length <= 1) return;
    const nextMods = { ...workspace.mods };
    const nextNotes = { ...workspace.mod_notes };
    delete nextMods[targetName];
    delete nextNotes[targetName];
    const fallback = Object.keys(nextMods)[0];
    onUpdateWorkspace({
      ...workspace,
      mods: nextMods,
      mod_notes: nextNotes,
      active_mod: workspace.active_mod === targetName ? fallback : workspace.active_mod,
    });
  };

  if (subView === "GALAXY") {
    return (
      <div className="min-h-full w-full bg-[#08080A] px-5 py-8 text-[#F4F1EA]">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col justify-between gap-4 border-b border-white/20 pb-5 md:flex-row md:items-end">
            <div>
              <div className="font-mono text-[10px] tracking-[0.25em] text-[#A1A1AA]">
                LAYER 01 // MEZZOTINT SPECIMEN CABINET（星系藏書櫃全貌）
              </div>
              <h2 className="mt-1.5 font-serif text-2xl font-normal text-[#F4F1EA] sm:text-3xl">
                {lang === "zh" ? "星系陳列室" : "GALAXY CABINET"}（{modEntries.length} / {isFreeTier ? "3" : "∞"}）
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newModName}
                onChange={(e) => setNewModName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateMod()}
                placeholder="輸入新星系名稱..."
                className="flex-1 border border-white/25 bg-black/70 px-3 py-2 font-serif text-xs text-white placeholder-white/40 focus:border-white focus:outline-none"
              />
              <button
                onClick={handleCreateMod}
                className="inline-flex shrink-0 items-center gap-1.5 border border-[#F4F1EA] bg-[#F4F1EA] px-4 py-2 font-mono text-[11px] font-semibold text-[#08080A] transition hover:bg-transparent hover:text-[#F4F1EA]"
              >
                {modEntries.length >= maxAllowedMods ? <Lock className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                <span>{lang === "zh" ? "新增" : "NEW"}</span>
              </button>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {modEntries.map(({ name, note, analysis }) => (
              <div
                key={name}
                onClick={() => onSelectModForCultivation(name)}
                className="group relative cursor-pointer border border-white/20 bg-[#0B0B0E] p-5 transition hover:border-[#F4F1EA]"
              >
                <div className="flex items-center justify-between font-mono text-[10px] text-white/55">
                  <span>{analysis.compounding_rows.length} MOLECULES</span>
                  <span>{analysis.all_ifra_pass ? "IFRA 51ST OK" : "REVIEW REQ."}</span>
                </div>

                <MezzotintGalaxyPlate analysis={analysis} />

                <div className="border-t border-white/15 pt-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg text-[#F4F1EA] group-hover:underline">{name}</h3>
                    <ArrowUpRight className="h-4 w-4 text-white/60 transition group-hover:text-white" />
                  </div>
                  <p className="mt-1 line-clamp-2 font-serif text-xs italic text-white/60">
                    {note || "點擊進入第二層立體水晶球培養"}
                  </p>
                  <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-white/65">
                    <span>留香 {analysis.tenacity_score}/100</span>
                    <span>母液 {analysis.total_gross_g.toFixed(2)}g</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full w-full bg-[#FAF9F6] px-5 py-8 text-[#111111]">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-4 border-b border-[#111111] pb-5 md:flex-row md:items-end">
          <div>
            <div className="font-mono text-[10px] tracking-[0.22em] text-[#71717A]">
              LAYER 01 // SANNA ARCHITECTURAL INDEX（全配方版本管理表）
            </div>
            <h2 className="mt-1.5 font-serif text-2xl font-normal sm:text-3xl">{lang === "zh" ? "配方星系總表" : "MODS DIRECTORY"}</h2>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newModName}
              onChange={(e) => setNewModName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreateMod()}
              placeholder="輸入新配方版本名稱..."
              className="flex-1 border border-[#111111] bg-white px-3 py-1.5 font-serif text-xs focus:outline-none"
            />
            <button
              onClick={handleCreateMod}
              className="inline-flex shrink-0 items-center gap-1 bg-[#111111] px-4 py-1.5 font-mono text-[11px] text-white transition hover:bg-[#27272A]"
            >
              {modEntries.length >= maxAllowedMods ? <Lock className="h-3 w-3" /> : <Plus className="h-3.5 w-3.5" />}
              <span>新增版本</span>
            </button>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto border-y border-[#111111] bg-white">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#111111] font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                <th className="py-3 pl-4">配方星系名稱 (Mod Name)</th>
                <th className="px-3 py-3">創作筆記</th>
                <th className="px-3 py-3 text-right">原料數</th>
                <th className="px-3 py-3 text-right">母液總重</th>
                <th className="px-3 py-3 text-right">留香指數</th>
                <th className="px-3 py-3 text-center">IFRA</th>
                <th className="py-3 pl-3 pr-4 text-right">管理與進入</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4E7] text-xs">
              {modEntries.map(({ name, note, analysis }) => (
                <tr key={name} className="hover:bg-[#FAF9F6]">
                  <td className="py-3.5 pl-4 font-serif text-sm font-medium">
                    {editingMod === name ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={renameText}
                          onChange={(e) => setRenameText(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleRenameMod(name)}
                          autoFocus
                          className="border-b border-[#111111] bg-transparent px-1 py-0.5 font-serif text-sm focus:outline-none"
                        />
                        <button onClick={() => handleRenameMod(name)} className="text-[#111111]">
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span onClick={() => onSelectModForCultivation(name)} className="cursor-pointer hover:underline">
                        {name}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3.5 font-serif italic text-[#71717A]">{note || "-"}</td>
                  <td className="px-3 py-3.5 text-right font-mono">{analysis.compounding_rows.length}</td>
                  <td className="px-3 py-3.5 text-right font-mono">{analysis.total_gross_g.toFixed(3)} g</td>
                  <td className="px-3 py-3.5 text-right font-mono">{analysis.tenacity_score}/100</td>
                  <td className="px-3 py-3.5 text-center font-mono text-[10px]">
                    {analysis.all_ifra_pass ? "PASS" : "ALERT"}
                  </td>
                  <td className="py-3.5 pl-3 pr-4 text-right">
                    <div className="inline-flex items-center gap-2.5">
                      <button
                        onClick={() => {
                          setEditingMod(name);
                          setRenameText(name);
                        }}
                        title="改名"
                        className="text-[#71717A] hover:text-[#111111]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      {modEntries.length > 1 && (
                        <button
                          onClick={() => handleDeleteMod(name)}
                          title="刪除"
                          className="text-[#71717A] hover:text-[#991B1B]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => onSelectModForCultivation(name)}
                        className="inline-flex items-center gap-1 border border-[#111111] px-2.5 py-1 font-mono text-[10px] hover:bg-[#111111] hover:text-white"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>培養</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
