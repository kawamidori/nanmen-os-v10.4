"use client";

import React, { useEffect, useRef, useState } from "react";
import { createMezzotintPaperTexture } from "@/lib/mezzotintEngine";
import { sensoryAudio } from "@/lib/sensoryAudio";
import { OLFACTORY_FAMILY_META } from "@/lib/v8LibraryData";
import { PublishedGalaxyItem } from "@/types/formula";
import { Sparkles, Heart, X, Compass } from "lucide-react";

interface SocialScentCosmosCanvasProps {
  lang: "zh" | "en";
  galaxies: PublishedGalaxyItem[];
  activeModName: string;
  isLockedForFree: boolean;
  publishing: boolean;
  publishSuccess: boolean;
  onPublishCurrent: () => void;
}

interface PositionedGalaxy extends PublishedGalaxyItem {
  wx: number;
  wz: number; // Deep Z-depth in vast compressed cosmic plane
  radius: number;
  seedOffset: number;
}

export default function SocialScentCosmosCanvas({
  lang,
  galaxies,
  activeModName,
  isLockedForFree,
  publishing,
  publishSuccess,
  onPublishCurrent,
}: SocialScentCosmosCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});

  // Distribute galaxies across a vast, deep 3D cosmic plane with overhead perspective compression
  const positionedGalaxies: PositionedGalaxy[] = React.useMemo(() => {
    const goldenAngle = 2.39996323;
    return galaxies.map((g, idx) => {
      if (idx === 0) {
        return { ...g, wx: 0, wz: 40, radius: g.is_featured ? 68 : 58, seedOffset: 17 };
      }
      const dist = 165 + Math.sqrt(idx) * 145;
      const angle = idx * goldenAngle + 0.55;
      return {
        ...g,
        wx: Math.cos(angle) * dist,
        wz: Math.sin(angle) * dist,
        radius: g.is_featured ? 64 : 50 + (idx % 3) * 6,
        seedOffset: (idx + 1) * 31,
      };
    });
  }, [galaxies]);

  const posRef = useRef(positionedGalaxies);
  posRef.current = positionedGalaxies;

  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

  // Overhead perspective camera state:
  // pitchCompression = 0.44 creates an expansive, foreshortened "looking down at an infinite galactic disc" compression
  const camRef = useRef({
    x: 0,
    z: 0,
    zoom: 0.78,
    pitch: 0.44,
    targetX: 0,
    targetZ: 0,
    targetZoom: 0.78,
    targetPitch: 0.44,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    camStartX: 0,
    camStartZ: 0,
    movedDist: 0,
  });

  useEffect(() => {
    if (!selectedId) {
      camRef.current.targetX = 0;
      camRef.current.targetZ = 0;
      camRef.current.targetZoom = 0.78;
      camRef.current.targetPitch = 0.44;
      return;
    }
    const found = positionedGalaxies.find((g) => g.id === selectedId);
    if (found) {
      camRef.current.targetX = found.wx;
      camRef.current.targetZ = found.wz + 45;
      camRef.current.targetZoom = 1.52; // Medium-close inspection distance
      camRef.current.targetPitch = 0.62; // Slightly steeper angle when inspecting selected star
    }
  }, [selectedId, positionedGalaxies]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const grainOverlay = createMezzotintPaperTexture(320, 320);

    // Multi-layered deep cosmos background dust & distant horizon nebulae
    const bgStars = Array.from({ length: 420 }, (_, i) => ({
      x: Math.sin(i * 19.31) * 1400,
      z: Math.cos(i * 47.17) * 1400,
      size: i % 11 === 0 ? 1.8 : 1.0,
      alpha: 0.12 + (i % 5) * 0.07,
    }));

    let frame = 0;
    const intervalId = window.setInterval(() => {
      frame = (frame + 1) % 360;
      const cam = camRef.current;
      cam.x += (cam.targetX - cam.x) * 0.2;
      cam.z += (cam.targetZ - cam.z) * 0.2;
      cam.zoom += (cam.targetZoom - cam.zoom) * 0.2;
      cam.pitch += (cam.targetPitch - cam.pitch) * 0.2;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.save();

      // Deep velvet cosmos void with faint horizon gradient for infinite depth
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, "#030305");
      skyGrad.addColorStop(0.28, "#09090D");
      skyGrad.addColorStop(1, "#050507");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      const jitterX = Math.sin(frame * 2.5) * 0.65 * dpr;
      const jitterY = Math.cos(frame * 3.1) * 0.65 * dpr;

      // Overhead foreshortening projection helper: maps (wx, wz) -> screen (sx, sy, depthScale)
      const projectPoint = (wx: number, wz: number) => {
        const relX = wx - cam.x;
        const relZ = wz - cam.z;
        // Perspective depth foreshortening: further away (-relZ) compresses vertically & scales smaller
        const depthFactor = Math.max(0.32, Math.min(1.65, 1 / (1 - relZ * 0.00085)));
        const sx = w / 2 + jitterX + relX * cam.zoom * depthFactor * dpr;
        const sy = h * 0.46 + jitterY + relZ * cam.pitch * cam.zoom * depthFactor * dpr;
        return { sx, sy, scale: cam.zoom * depthFactor * dpr };
      };

      // Vast Cosmic Longitude/Latitude Horizon Grid (Reinforces overhead perspective compression)
      ctx.strokeStyle = "rgba(244, 241, 234, 0.07)";
      ctx.lineWidth = 0.7 * dpr;
      [280, 560, 880, 1240].forEach((ringR) => {
        ctx.beginPath();
        for (let deg = 0; deg <= 360; deg += 6) {
          const rad = (deg * Math.PI) / 180;
          const p = projectPoint(Math.cos(rad) * ringR, Math.sin(rad) * ringR);
          if (deg === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.closePath();
        ctx.stroke();
      });

      // Infinite background dust stars projected on the compressed galactic plane
      bgStars.forEach((st) => {
        const p = projectPoint(st.x, st.z);
        if (p.sx < -20 || p.sx > w + 20 || p.sy < -20 || p.sy > h + 20) return;
        ctx.fillStyle = `rgba(244, 241, 234, ${st.alpha})`;
        ctx.fillRect(p.sx, p.sy, st.size * p.scale, st.size * p.scale);
      });

      // Sort galaxies back-to-front by wz for true painter's algorithm depth occlusion
      const sortedList = [...posRef.current].sort((a, b) => a.wz - b.wz);
      const activeSel = selectedIdRef.current;
      const rot = (frame / 360) * Math.PI * 2;

      // Constellation filaments across depth plane
      ctx.strokeStyle = "rgba(244, 241, 234, 0.16)";
      ctx.lineWidth = 0.75 * dpr;
      ctx.setLineDash([3 * dpr, 5 * dpr]);
      for (let i = 0; i < sortedList.length; i++) {
        for (let j = i + 1; j < sortedList.length; j++) {
          const d = Math.hypot(sortedList[i].wx - sortedList[j].wx, sortedList[i].wz - sortedList[j].wz);
          if (d < 420) {
            const p1 = projectPoint(sortedList[i].wx, sortedList[i].wz);
            const p2 = projectPoint(sortedList[j].wx, sortedList[j].wz);
            ctx.beginPath();
            ctx.moveTo(p1.sx, p1.sy);
            ctx.lineTo(p2.sx, p2.sy);
            ctx.stroke();
          }
        }
      }
      ctx.setLineDash([]);

      // Render each published scent galaxy foreshortened by overhead perspective
      sortedList.forEach((gal) => {
        const isSelected = gal.id === activeSel;
        const proj = projectPoint(gal.wx, gal.wz);
        const r = gal.radius * proj.scale;
        const squashY = cam.pitch * 1.15; // Overhead disc perspective compression

        ctx.save();
        ctx.translate(proj.sx, proj.sy);

        // Midtone volume halo
        const halo = ctx.createRadialGradient(0, 0, 4 * proj.scale, 0, 0, r * 1.35);
        halo.addColorStop(0, isSelected ? "rgba(255, 253, 248, 0.45)" : "rgba(244, 241, 234, 0.25)");
        halo.addColorStop(0.55, "rgba(150, 145, 136, 0.12)");
        halo.addColorStop(1, "rgba(6, 6, 8, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.35, r * 1.35 * squashY, 0, 0, Math.PI * 2);
        ctx.fill();

        // Drypoint white boundary ellipses
        [0.48, 0.8, 1.06].forEach((mult, idx) => {
          ctx.strokeStyle = isSelected
            ? "rgba(255, 255, 255, 0.72)"
            : idx === 2
            ? "rgba(244, 241, 234, 0.34)"
            : "rgba(244, 241, 234, 0.16)";
          ctx.lineWidth = (isSelected && idx === 2 ? 1.1 : 0.65) * dpr;
          ctx.setLineDash(idx === 1 ? [3 * dpr, 3 * dpr] : []);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * mult, r * mult * squashY, rot * 0.2 + gal.seedOffset * 0.02, 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.setLineDash([]);

        // Burnished white stipple & spectral family highlights
        const famEntries = Object.entries(gal.family_pct || {});
        const totalDots = isSelected ? 150 : 85;
        for (let d = 0; d < totalDots; d++) {
          const arm = d % 3;
          const frac = d / totalDots;
          const a = frac * Math.PI * 3.4 + (arm * Math.PI * 2) / 3 + rot * (gal.is_featured ? 1 : -0.85);
          const dist = (8 + frac * gal.radius * 0.96 + Math.sin(d * 7.3 + gal.seedOffset) * 5) * proj.scale;
          const px = Math.cos(a) * dist;
          const py = Math.sin(a) * dist * squashY;

          if (d % 4 === 0) {
            ctx.fillStyle = "rgba(255, 253, 248, 0.92)";
            ctx.fillRect(px, py, (d % 12 === 0 ? 4.2 : 1.3) * dpr, 1.0 * dpr);
          } else if (famEntries.length > 0) {
            const [famKey] = famEntries[d % famEntries.length];
            const meta = OLFACTORY_FAMILY_META[famKey as keyof typeof OLFACTORY_FAMILY_META] || OLFACTORY_FAMILY_META.Woody;
            ctx.fillStyle = meta.color + (isSelected ? "CC" : "88");
            ctx.fillRect(px, py, 1.4 * dpr, 1.4 * dpr);
          }
        }

        // Etched dark receptor core
        ctx.fillStyle = "#050507";
        ctx.beginPath();
        ctx.arc(0, 0, (isSelected ? 6.5 : 4.8) * proj.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 0.9 * dpr;
        ctx.stroke();

        // Compact Engraved Title & Handle (No clutter)
        ctx.fillStyle = isSelected ? "#FFFFFF" : "rgba(244, 241, 234, 0.88)";
        ctx.font = `${isSelected ? "bold " : ""}${Math.max(9, Math.round(10 * proj.scale))}px Georgia, serif`;
        ctx.textAlign = "center";
        ctx.fillText(gal.mod_name, 0, r * squashY + 13 * dpr);

        ctx.fillStyle = "rgba(214, 210, 200, 0.55)";
        ctx.font = `${Math.max(7, Math.round(8 * proj.scale))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillText(`@${gal.username}${gal.is_featured ? " · ★" : ""}`, 0, r * squashY + 23 * dpr);

        ctx.restore();
      });

      ctx.restore();

      const pat = ctx.createPattern(grainOverlay, "repeat");
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
      }
    }, 83);

    return () => clearInterval(intervalId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cam = camRef.current;
    cam.isDragging = true;
    cam.dragStartX = e.clientX;
    cam.dragStartY = e.clientY;
    cam.camStartX = cam.targetX;
    cam.camStartZ = cam.targetZ;
    cam.movedDist = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cam = camRef.current;
    if (!cam.isDragging) return;
    const dx = e.clientX - cam.dragStartX;
    const dy = e.clientY - cam.dragStartY;
    cam.movedDist = Math.hypot(dx, dy);
    if (cam.movedDist > 5) {
      cam.targetX = cam.camStartX - dx / cam.zoom;
      cam.targetZ = cam.camStartZ - dy / (cam.zoom * cam.pitch);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cam = camRef.current;
    cam.isDragging = false;
    if (cam.movedDist > 8) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    let hit: PositionedGalaxy | null = null;
    for (const g of posRef.current) {
      const relX = g.wx - cam.x;
      const relZ = g.wz - cam.z;
      const depthFactor = Math.max(0.32, Math.min(1.65, 1 / (1 - relZ * 0.00085)));
      const gx = rect.width / 2 + relX * cam.zoom * depthFactor;
      const gy = rect.height * 0.46 + relZ * cam.pitch * cam.zoom * depthFactor;
      const hitR = g.radius * cam.zoom * depthFactor * 1.15;
      if (Math.hypot(sx - gx, sy - gy) <= hitR) {
        hit = g;
        break;
      }
    }
    if (hit) {
      sensoryAudio.playCrystalTap(1.15);
      setSelectedId(hit.id);
    } else {
      setSelectedId(null);
    }
  };

  const selectedGalaxy = positionedGalaxies.find((g) => g.id === selectedId) || null;

  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-[#060608] text-[#F4F1EA]">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Minimalist Top Bar (Symbols & Title Only) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4 sm:p-6">
        <div>
          <div className="font-mono text-[9px] tracking-[0.28em] text-[#A1A1AA]">
            03 // COSMOS
          </div>
          <h2 className="mt-0.5 font-serif text-xl font-normal text-[#F4F1EA] sm:text-2xl">
            {lang === "zh" ? "氣味銀河" : "SCENT COSMOS"}
          </h2>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {selectedGalaxy && (
            <button
              onClick={() => {
                sensoryAudio.playCrystalTap(0.88);
                setSelectedId(null);
              }}
              className="inline-flex items-center gap-1 border border-white/35 bg-[#060608]/85 px-3 py-2 font-mono text-[10px] text-[#F4F1EA] hover:border-white"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>{lang === "zh" ? "俯瞰全圖" : "OVERVIEW"}</span>
            </button>
          )}
          <button
            onClick={() => {
              sensoryAudio.playCrystalTap(1.22);
              onPublishCurrent();
            }}
            disabled={publishing}
            className="inline-flex items-center gap-1.5 border border-[#F4F1EA] bg-[#F4F1EA] px-4 py-2 font-mono text-[10px] font-semibold text-[#060608] transition hover:bg-transparent hover:text-[#F4F1EA] sm:text-[11px]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {publishSuccess
                ? "✓ PUBLISHED"
                : isLockedForFree
                ? lang === "zh"
                  ? `發表《${activeModName}》`
                  : `PUBLISH`
                : lang === "zh"
                ? `發表《${activeModName}》`
                : `PUBLISH`}
            </span>
          </button>
        </div>
      </div>

      {/* Compact Symbolic Inspection Card */}
      {selectedGalaxy && (
        <div className="absolute bottom-5 left-1/2 w-[92%] max-w-md -translate-x-1/2 border border-[#F4F1EA]/45 bg-[#08080A]/92 p-4 backdrop-blur-md">
          <div className="flex items-start justify-between border-b border-white/15 pb-2.5">
            <div>
              <div className="flex items-center gap-2 font-mono text-[10px] text-white/60">
                <span>@{selectedGalaxy.username}</span>
                <span>·</span>
                <span>{selectedGalaxy.tier_id}</span>
                {selectedGalaxy.is_featured && <span className="text-amber-300">★</span>}
              </div>
              <h3 className="mt-0.5 font-serif text-lg text-[#F4F1EA]">{selectedGalaxy.mod_name}</h3>
            </div>
            <button onClick={() => setSelectedId(null)} className="p-1 text-white/60 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>

          {selectedGalaxy.mod_note && (
            <p className="mt-2 font-serif text-xs italic text-white/75">“{selectedGalaxy.mod_note}”</p>
          )}

          <div className="mt-3 grid grid-cols-2 gap-4 border-t border-white/15 pt-2.5 font-mono text-[10px]">
            <div className="space-y-1">
              {Object.entries(selectedGalaxy.family_pct || {}).map(([fam, pct]) => {
                const meta = OLFACTORY_FAMILY_META[fam as keyof typeof OLFACTORY_FAMILY_META] || OLFACTORY_FAMILY_META.Woody;
                return (
                  <div key={fam} className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                      {lang === "zh" ? meta.zhLabel : meta.label}
                    </span>
                    <span>{Number(pct).toFixed(0)}%</span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col justify-between">
              <div className="space-y-0.5 text-white/75">
                <div>
                  T {selectedGalaxy.notes_pct?.Top?.toFixed(0) ?? 25}% · M{" "}
                  {selectedGalaxy.notes_pct?.Mid?.toFixed(0) ?? 35}% · B{" "}
                  {selectedGalaxy.notes_pct?.Base?.toFixed(0) ?? 40}%
                </div>
                <div>
                  TENACITY {selectedGalaxy.tenacity_score} · {selectedGalaxy.all_ifra_pass ? "IFRA ✓" : "DRAFT"}
                </div>
              </div>

              <button
                onClick={() => {
                  sensoryAudio.playCrystalTap(1.3);
                  setLikedIds((prev) => ({ ...prev, [selectedGalaxy.id]: !prev[selectedGalaxy.id] }));
                }}
                className="mt-2 inline-flex items-center justify-center gap-1.5 border border-white/30 py-1 text-[10px] transition hover:border-white hover:bg-white hover:text-[#060608]"
              >
                <Heart className={`h-3 w-3 ${likedIds[selectedGalaxy.id] ? "fill-current" : ""}`} />
                <span>{selectedGalaxy.likes + (likedIds[selectedGalaxy.id] ? 1 : 0)}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
