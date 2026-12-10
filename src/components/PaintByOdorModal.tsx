"use client";

import React, { useEffect, useRef, useState } from "react";
import { FormulaAnalysis } from "@/types/formula";
import { createMezzotintPaperTexture } from "@/lib/mezzotintEngine";
import { X, Download } from "lucide-react";

interface PaintByOdorModalProps {
  modName: string;
  dosageLabel: string;
  initialNote: string;
  analysis: FormulaAnalysis;
  onClose: () => void;
}

export default function PaintByOdorModal({
  modName,
  dosageLabel,
  initialNote,
  analysis,
  onClose,
}: PaintByOdorModalProps) {
  const [motifStyle, setMotifStyle] = useState<"TOPO_BOTANICAL" | "PURE_TOPO">("TOPO_BOTANICAL");
  const [moodPrompt, setMoodPrompt] = useState(initialNote || "霧林等高線與冷冽樹脂的靜謐印記");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const paperGrain = createMezzotintPaperTexture(320, 320);

    // Tone 1: Deep velvet copperplate black
    ctx.fillStyle = "#060608";
    ctx.fillRect(0, 0, w, h);

    const seed = moodPrompt.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const fam = analysis.family_pct;

    const peaks = [
      { cx: w * 0.38, cy: h * 0.36, strength: Math.max(20, analysis.notes_pct.Base + 25), label: "BASE RIDGE" },
      { cx: w * 0.64, cy: h * 0.52, strength: Math.max(18, analysis.notes_pct.Mid + 20), label: "HEART CONTOUR" },
      { cx: w * 0.46, cy: h * 0.68, strength: Math.max(15, analysis.notes_pct.Top + 18), label: "TOP ESCARPMENT" },
    ];

    // Tone 2: Midtone cross-hatched topographic ridges + Tone 3: Crisp white burnished contour lines & stipple
    peaks.forEach((pk, pIdx) => {
      // Midtone volume glow
      const midGlow = ctx.createRadialGradient(pk.cx, pk.cy, 10, pk.cx, pk.cy, 175);
      midGlow.addColorStop(0, "rgba(244, 241, 234, 0.24)");
      midGlow.addColorStop(0.55, "rgba(140, 136, 128, 0.11)");
      midGlow.addColorStop(1, "rgba(6, 6, 8, 0)");
      ctx.fillStyle = midGlow;
      ctx.beginPath();
      ctx.arc(pk.cx, pk.cy, 175, 0, Math.PI * 2);
      ctx.fill();

      const rings = 12;
      for (let r = 1; r <= rings; r++) {
        const baseR = r * (13 + pk.strength * 0.14);
        const isMajorContour = r % 3 === 0;
        ctx.strokeStyle = isMajorContour ? "rgba(255, 253, 248, 0.72)" : "rgba(214, 210, 200, 0.26)";
        ctx.lineWidth = isMajorContour ? 1.25 : 0.65;
        ctx.setLineDash(r % 2 === 1 ? [5, 3, 1.5, 3] : []);
        ctx.beginPath();

        for (let deg = 0; deg <= 360; deg += 4) {
          const rad = (deg * Math.PI) / 180;
          const harmonic1 = Math.sin(rad * 3 + seed * 0.05 + pIdx) * (8 + r * 0.9);
          const harmonic2 = Math.cos(rad * 5 - r * 0.3) * 5;
          const radDist = baseR + harmonic1 + harmonic2;
          const px = pk.cx + Math.cos(rad) * radDist;
          const py = pk.cy + Math.sin(rad) * radDist * 0.86;
          if (deg === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        // White stipple dots along major contour boundary to accentuate 3D relief
        if (isMajorContour) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
          for (let deg = 0; deg < 360; deg += 12) {
            const rad = (deg * Math.PI) / 180;
            const radDist = baseR + Math.sin(rad * 3 + seed * 0.05 + pIdx) * (8 + r * 0.9);
            ctx.fillRect(pk.cx + Math.cos(rad) * radDist, pk.cy + Math.sin(rad) * radDist * 0.86, 1.4, 1.4);
          }
        }
      }
    });
    ctx.setLineDash([]);

    // Rocker drypoint white horizontal & diagonal hatching
    ctx.strokeStyle = "rgba(244, 241, 234, 0.16)";
    ctx.lineWidth = 0.6;
    for (let line = 0; line < 85; line++) {
      const yBase = (line / 85) * h;
      ctx.beginPath();
      for (let x = 24; x < w - 24; x += 8) {
        const dy = Math.sin(x * 0.015 + line * 0.2 + seed * 0.02) * 6;
        if (x === 24) ctx.moveTo(x, yBase + dy);
        else ctx.lineTo(x, yBase + dy);
      }
      ctx.stroke();
    }

    // Tone 3: High-contrast white engraved botanical / fruit / timber lines
    if (motifStyle === "TOPO_BOTANICAL") {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.46);
      ctx.strokeStyle = "rgba(255, 253, 248, 0.92)";
      ctx.lineWidth = 1.25;

      const dominant = Object.entries(fam).sort((a, b) => b[1] - a[1])[0]?.[0] || "Woody";

      if (dominant === "Floral" || dominant === "Sweet") {
        for (let layer = 1; layer <= 5; layer++) {
          const petals = 5 + layer;
          const rad = layer * 24;
          for (let p = 0; p < petals; p++) {
            const a = (p / petals) * Math.PI * 2 + layer * 0.35;
            ctx.beginPath();
            ctx.ellipse(
              Math.cos(a) * rad * 0.55,
              Math.sin(a) * rad * 0.55,
              rad * 0.52,
              rad * 0.28,
              a,
              0,
              Math.PI * 2
            );
            ctx.stroke();
          }
        }
      } else if (dominant === "Citrus") {
        ctx.beginPath();
        ctx.arc(0, 0, 118, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 106, 0, Math.PI * 2);
        ctx.stroke();
        for (let seg = 0; seg < 10; seg++) {
          const a = (seg / 10) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
          ctx.lineTo(Math.cos(a) * 102, Math.sin(a) * 102);
          ctx.stroke();
        }
      } else {
        for (let ring = 1; ring <= 8; ring++) {
          ctx.beginPath();
          for (let deg = 0; deg <= 360; deg += 6) {
            const rad = (deg * Math.PI) / 180;
            const r = ring * 14 + Math.sin(rad * 4 + ring) * 3;
            const px = Math.cos(rad) * r;
            const py = Math.sin(rad) * r * 0.78;
            if (deg === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Apply overall copperplate rocker noise texture
    const pat = ctx.createPattern(paperGrain, "repeat");
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
    }

    // Engraved double plate border
    ctx.strokeStyle = "rgba(255, 253, 248, 0.75)";
    ctx.lineWidth = 1.1;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = "rgba(244, 241, 234, 0.3)";
    ctx.strokeRect(23, 23, w - 46, h - 46);
  }, [analysis, motifStyle, moodPrompt]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `${modName.replace(/\s+/g, "_")}_Mezzotint_Topography.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto border border-[#F4F1EA]/40 bg-[#08080A] text-[#F4F1EA]">
        <div className="flex items-center justify-between border-b border-[#F4F1EA]/20 px-5 py-3.5">
          <span className="font-mono text-[10px] tracking-[0.2em]">
            PAINT BY ODOR // MEZZOTINT & TOPOGRAPHIC ENGRAVING
          </span>
          <button onClick={onClose} className="p-1 text-white/70 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-12">
          <div className="md:col-span-6">
            <div className="relative aspect-[4/5] w-full border border-white/25 bg-black">
              <canvas ref={canvasRef} width={640} height={800} className="h-full w-full object-cover" />
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-7">
                <div className="flex justify-between font-mono text-[9px] tracking-widest text-[#F4F1EA]/85">
                  <span>PLATE NO. {analysis.compounding_rows.length}</span>
                  <span>{analysis.all_ifra_pass ? "IFRA 51ST EDITION" : "STUDY PROOF"}</span>
                </div>
                <div className="border-t border-[#F4F1EA]/40 bg-[#08080A]/85 pt-2.5">
                  <div className="font-mono text-[9px] text-[#F4F1EA]/70">{dosageLabel}</div>
                  <h3 className="mt-0.5 font-serif text-lg text-[#F4F1EA]">{modName}</h3>
                  <p className="mt-1 font-serif text-xs italic text-[#F4F1EA]/85">“{moodPrompt}”</p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between space-y-5 md:col-span-6">
            <div className="space-y-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-widest text-white/65">
                  1. 銅版畫等高線模式（Engraving Mode）
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setMotifStyle("TOPO_BOTANICAL")}
                    className={`border px-3 py-2.5 text-left text-xs transition ${
                      motifStyle === "TOPO_BOTANICAL"
                        ? "border-[#F4F1EA] bg-[#F4F1EA] text-[#08080A]"
                        : "border-white/25 text-white/75 hover:border-white"
                    }`}
                  >
                    <div className="font-semibold">等高線 × 植物線稿</div>
                    <div className="mt-0.5 text-[10px] opacity-80">依主香調疊印木輪、花瓣或柑橘切面白色銅版線</div>
                  </button>
                  <button
                    onClick={() => setMotifStyle("PURE_TOPO")}
                    className={`border px-3 py-2.5 text-left text-xs transition ${
                      motifStyle === "PURE_TOPO"
                        ? "border-[#F4F1EA] bg-[#F4F1EA] text-[#08080A]"
                        : "border-white/25 text-white/75 hover:border-white"
                    }`}
                  >
                    <div className="font-semibold">純粹氣味等高線地形</div>
                    <div className="mt-0.5 text-[10px] opacity-80">三階明暗銅版搖刀噪點與白色等高線地形圖</div>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-widest text-white/65">
                  2. 版畫題跋詩句（即時重塑地形等高線曲率）
                </label>
                <textarea
                  rows={3}
                  value={moodPrompt}
                  onChange={(e) => setMoodPrompt(e.target.value)}
                  className="mt-2 w-full border border-white/25 bg-black p-3 font-serif text-sm text-[#F4F1EA] focus:border-[#F4F1EA] focus:outline-none"
                />
              </div>

              <div className="border border-white/15 bg-white/5 p-3.5 text-xs leading-relaxed text-white/75">
                <strong className="text-[#F4F1EA]">三階明暗銅版美柔汀：</strong> 結合深黑墨底、中間調交叉搖刀與高對比白色點刻線條，零比例洩密，可直接下載用於社群分享。
              </div>
            </div>

            <button
              onClick={handleDownloadPng}
              className="flex w-full items-center justify-center gap-2 border border-[#F4F1EA] bg-[#F4F1EA] py-3 font-mono text-xs font-semibold text-[#08080A] transition hover:bg-transparent hover:text-[#F4F1EA]"
            >
              <Download className="h-4 w-4" />
              <span>下載美柔汀版畫視覺卡 (PNG)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
