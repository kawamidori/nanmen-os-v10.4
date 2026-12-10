"use client";

import React, { useEffect, useRef, useState } from "react";
import { createMezzotintPaperTexture } from "@/lib/mezzotintEngine";
import { sensoryAudio } from "@/lib/sensoryAudio";

interface MezzotintEntryCanvasProps {
  lang: "zh" | "en";
  onEnterWorkspace: () => void;
}

export default function MezzotintEntryCanvas({ lang, onEnterWorkspace }: MezzotintEntryCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoomMode, setZoomMode] = useState<"SINGLE_GALAXY" | "COSMOS_CLUSTER">("SINGLE_GALAXY");
  const modeRef = useRef(zoomMode);
  modeRef.current = zoomMode;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const grainOverlay = createMezzotintPaperTexture(320, 320);

    const singleSeeds = Array.from({ length: 580 }, (_, i) => {
      const arm = i % 3;
      const t = (i / 580) * Math.PI * 3.8;
      const r = 16 + (i / 580) * 195 + Math.sin(i * 13.7) * 15;
      const toneTier = i % 5 === 0 ? 3 : i % 2 === 0 ? 2 : 1;
      return {
        angle: t + (arm * Math.PI * 2) / 3,
        radius: r,
        toneTier,
        scratchLen: i % 11 === 0 ? 7 + (i % 8) : 1.3,
      };
    });

    const cosmosGalaxies = [
      { x: 0, y: 0, scale: 1.0, code: "01 // EdP 15%", primary: true },
      { x: -230, y: -115, scale: 0.44, code: "02 // WOODY", primary: false },
      { x: 225, y: -95, scale: 0.38, code: "03 // FLORAL", primary: false },
      { x: -185, y: 130, scale: 0.36, code: "04 // SPICY", primary: false },
      { x: 205, y: 120, scale: 0.45, code: "05 // CITRUS", primary: false },
      { x: 12, y: -178, scale: 0.3, code: "06 // RESIN", primary: false },
    ];

    let frameIndex = 0;
    let currentZoom = 1.0;

    const intervalId = window.setInterval(() => {
      frameIndex = (frameIndex + 1) % 180;
      const targetZoom = modeRef.current === "COSMOS_CLUSTER" ? 0.46 : 1.0;
      currentZoom += (targetZoom - currentZoom) * 0.24;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.save();

      ctx.fillStyle = "#060608";
      ctx.fillRect(0, 0, w, h);

      const jitterX = Math.sin(frameIndex * 2.7) * 1.1 * dpr;
      const jitterY = Math.cos(frameIndex * 3.1) * 1.1 * dpr;
      ctx.translate(w / 2 + jitterX, h / 2 + jitterY);
      ctx.scale(currentZoom * dpr, currentZoom * dpr);

      const rot = (frameIndex / 180) * Math.PI * 2;

      if (currentZoom < 0.78) {
        ctx.strokeStyle = "rgba(244, 241, 234, 0.28)";
        ctx.lineWidth = 0.85;
        ctx.setLineDash([2, 4]);
        cosmosGalaxies.slice(1).forEach((g) => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(g.x, g.y);
          ctx.stroke();
        });
        ctx.setLineDash([]);
      }

      const activeList = currentZoom < 0.88 ? cosmosGalaxies : [cosmosGalaxies[0]];
      activeList.forEach((gal, gIdx) => {
        ctx.save();
        ctx.translate(gal.x, gal.y);
        ctx.scale(gal.scale, gal.scale);

        const midHalo = ctx.createRadialGradient(0, 0, 14, 0, 0, 205);
        midHalo.addColorStop(0, "rgba(244, 241, 234, 0.36)");
        midHalo.addColorStop(0.42, "rgba(150, 146, 138, 0.16)");
        midHalo.addColorStop(0.78, "rgba(82, 79, 74, 0.06)");
        midHalo.addColorStop(1, "rgba(6, 6, 8, 0)");
        ctx.fillStyle = midHalo;
        ctx.beginPath();
        ctx.arc(0, 0, 205, 0, Math.PI * 2);
        ctx.fill();

        [62, 118, 174, 202].forEach((r, rIdx) => {
          ctx.strokeStyle = rIdx === 3 ? "rgba(255, 255, 255, 0.36)" : `rgba(244, 241, 234, ${0.26 - rIdx * 0.04})`;
          ctx.lineWidth = rIdx === 3 ? 0.95 : 0.65;
          ctx.setLineDash(rIdx % 2 === 1 ? [4, 3, 1, 3] : []);
          ctx.beginPath();
          ctx.ellipse(0, 0, r, r * 0.56, rot * 0.15, 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.setLineDash([]);

        singleSeeds.forEach((s, idx) => {
          if (!gal.primary && idx % 2 === 1) return;
          const a = s.angle + rot * (gal.primary ? 1 : -0.8 + gIdx * 0.2);
          const px = Math.cos(a) * s.radius;
          const py = Math.sin(a) * s.radius * 0.56;

          if (s.toneTier === 3) {
            ctx.fillStyle = "rgba(255, 253, 248, 0.94)";
            ctx.fillRect(px, py, s.scratchLen, 1.1);
          } else if (s.toneTier === 2) {
            ctx.fillStyle = "rgba(214, 210, 200, 0.52)";
            ctx.fillRect(px, py, 1.3, 1.3);
          } else {
            ctx.fillStyle = "rgba(125, 121, 114, 0.32)";
            ctx.fillRect(px, py, 1.1, 1.1);
          }
        });

        ctx.fillStyle = "#050507";
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.fillStyle = "rgba(255, 253, 248, 0.82)";
        ctx.font = "9px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.fillText(gal.code, 0, 142);

        ctx.restore();
      });

      ctx.restore();

      const pattern = ctx.createPattern(grainOverlay, "repeat");
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, w, h);
      }
    }, 83);

    return () => clearInterval(intervalId);
  }, []);

  const handleToggleZoom = () => {
    sensoryAudio.playCrystalTap(zoomMode === "SINGLE_GALAXY" ? 0.82 : 1.18);
    setZoomMode((m) => (m === "SINGLE_GALAXY" ? "COSMOS_CLUSTER" : "SINGLE_GALAXY"));
  };

  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-[#060608]">
      <canvas ref={canvasRef} onClick={handleToggleZoom} className="h-full w-full cursor-pointer" />

      {/* Ultra-minimalist Symbol + Title Only (Zero explanatory prose) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-10 flex flex-col items-center px-5 text-center">
        <div className="font-mono text-[9px] tracking-[0.35em] text-[#F4F1EA]/55">
          12 FPS · MEZZOTINT PLATE
        </div>
        <h1 className="mt-2 font-serif text-2xl font-normal tracking-wider text-[#F4F1EA] sm:text-3xl">
          {lang === "zh" ? "氣味星系" : "OLFACTORY GALAXY"}
        </h1>

        <div className="pointer-events-auto mt-5 flex items-center gap-3">
          <button
            onClick={handleToggleZoom}
            className="border border-[#F4F1EA]/45 bg-[#060608]/80 px-4 py-2 font-mono text-[11px] tracking-widest text-[#F4F1EA] transition hover:border-[#F4F1EA] hover:bg-[#F4F1EA] hover:text-[#060608]"
          >
            {zoomMode === "SINGLE_GALAXY"
              ? lang === "zh"
                ? "◎ 銀河視角"
                : "◎ COSMOS"
              : lang === "zh"
              ? "◉ 單星視角"
              : "◉ GALAXY"}
          </button>
          <button
            onClick={() => {
              sensoryAudio.playCrystalTap(1.25);
              onEnterWorkspace();
            }}
            className="border border-[#F4F1EA] bg-[#F4F1EA] px-6 py-2 font-mono text-[11px] font-semibold tracking-widest text-[#060608] transition hover:bg-transparent hover:text-[#F4F1EA]"
          >
            {lang === "zh" ? "進入 ➔" : "ENTER ➔"}
          </button>
        </div>
      </div>
    </div>
  );
}
