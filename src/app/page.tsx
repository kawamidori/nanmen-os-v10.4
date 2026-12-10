"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { analyzeFormulaComplete } from "@/lib/v8CoreEngine";
import { PERFUME_CONCENTRATION_PRESETS } from "@/lib/v8LibraryData";
import { sensoryAudio } from "@/lib/sensoryAudio";
import { MicroClimateState, UserSession, WorkspaceState } from "@/types/formula";
import MezzotintEntryCanvas from "@/components/MezzotintEntryCanvas";
import GalaxyOverviewLayer from "@/components/GalaxyOverviewLayer";
import SannaBlueprintView from "@/components/SannaBlueprintView";
import PublishAndOrderLayer from "@/components/PublishAndOrderLayer";
import PaintByOdorModal from "@/components/PaintByOdorModal";
import AdminConsoleModal from "@/components/AdminConsoleModal";
import { Play, Pause, X, Shield, LogOut, Lock, Sliders, ArrowLeft, Volume2, VolumeX } from "lucide-react";

const VortexNebulaScene = dynamic(() => import("@/components/VortexNebulaScene"), { ssr: false });

const LOCAL_STORAGE_KEY = "nanmen_os_v10_workspace";
const LOCAL_USER_KEY = "nanmen_os_v10_user";

const INITIAL_WORKSPACE: WorkspaceState = {
  mods: {
    "Mod 1 · 阿里山霧林肖楠": {
      "L1_54464-57-2": { layer: "L1_CORE", cas: "54464-57-2", sku_id: null, gross_g: 1.5, dilution_pct: 50.0, solvent: "DPG (二丙二醇)" },
      "L1_24851-98-7": { layer: "L1_CORE", cas: "24851-98-7", sku_id: null, gross_g: 1.2, dilution_pct: 50.0, solvent: "DPG (二丙二醇)" },
      "L1_6790-58-5": { layer: "L1_CORE", cas: "6790-58-5", sku_id: null, gross_g: 0.3, dilution_pct: 10.0, solvent: "DPG (二丙二醇)" },
      "L1_89957-91-5": { layer: "L1_CORE", cas: "89957-91-5", sku_id: null, gross_g: 0.35, dilution_pct: 100.0, solvent: "None (100%純原液)" },
      "L1_91770-58-0": { layer: "L1_CORE", cas: "91770-58-0", sku_id: null, gross_g: 0.45, dilution_pct: 100.0, solvent: "None (100%純原液)" },
    },
    "Mod 2 · 夜霧大馬士革玫瑰": {
      "L1_8007-75-8": { layer: "L1_CORE", cas: "8007-75-8", sku_id: null, gross_g: 0.25, dilution_pct: 100.0, solvent: "None (100%純原液)" },
      "L1_8007-01-0": { layer: "L1_CORE", cas: "8007-01-0", sku_id: null, gross_g: 0.65, dilution_pct: 100.0, solvent: "None (100%純原液)" },
      "L1_23696-85-7": { layer: "L1_CORE", cas: "23696-85-7", sku_id: null, gross_g: 0.05, dilution_pct: 10.0, solvent: "DPG (二丙二醇)" },
      "L1_1222-05-5": { layer: "L1_CORE", cas: "1222-05-5", sku_id: null, gross_g: 1.4, dilution_pct: 50.0, solvent: "IPM (肉豆蔻酸異丙酯)" },
    },
  },
  active_mod: "Mod 1 · 阿里山霧林肖楠",
  mod_notes: {
    "Mod 1 · 阿里山霧林肖楠": "清晨高海拔針葉林濕潤木質氣息，伴隨無光敏佛手柑與透明龍涎結構。",
    "Mod 2 · 夜霧大馬士革玫瑰": "露水玫瑰花瓣與白麝香包裹，微量大馬士革酮點亮果醬層次。",
  },
  custom_materials: {},
  dosed_checklist: {},
  region_id: "EU",
  tier_id: "EdP_15",
};

export default function NanmenOsV10App() {
  const [lang, setLang] = useState<"zh" | "en">("zh");
  const [muted, setMuted] = useState(false);

  const [stage, setStage] = useState<0 | 1 | 2 | 3>(0);
  const [dualAxis, setDualAxis] = useState<"GALAXY" | "TABLE">("GALAXY");

  const [user, setUser] = useState<UserSession>({
    username: "guest_perfumer",
    display_name: "獨立調香師",
    role: "perfumer",
    plan_tier: "Free",
    status: "Active",
  });
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [workspace, setWorkspace] = useState<WorkspaceState>(INITIAL_WORKSPACE);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authTab, setAuthTab] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [usernameIn, setUsernameIn] = useState("");
  const [passwordIn, setPasswordIn] = useState("");
  const [displayNameIn, setDisplayNameIn] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [showRulesModal, setShowRulesModal] = useState(false);
  const [upgradePrompt, setUpgradePrompt] = useState<string | null>(null);
  const [showPaintByOdor, setShowPaintByOdor] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);

  const [timeHours, setTimeHours] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showAxisGrid, setShowAxisGrid] = useState(false);
  const [microClimate, setMicroClimate] = useState<MicroClimateState>({
    enabled: false,
    cityLabel: "TAIPEI",
    temperatureC: 24,
    humidityPct: 78,
    windKmh: 12,
    conditionLabel: "AMBIENT",
  });

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem(LOCAL_USER_KEY);
      const savedWs = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (savedUser) {
        const parsedU = JSON.parse(savedUser);
        setUser(parsedU);
        if (parsedU.username !== "guest_perfumer") setIsLoggedIn(true);
      }
      if (savedWs) {
        setWorkspace(JSON.parse(savedWs));
      }
    } catch {}
  }, []);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    sensoryAudio.muted = next;
    if (!next) sensoryAudio.playCrystalTap(1.2);
  };

  const sendTelemetry = (eventType: string, payload?: unknown) => {
    const deviceType =
      typeof window !== "undefined"
        ? window.innerWidth < 768
          ? "Mobile"
          : window.innerWidth < 1024
          ? "Tablet"
          : "Desktop"
        : "Desktop";

    fetch("/api/telemetry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: user.username,
        device_type: deviceType,
        city_label: microClimate.enabled ? microClimate.cityLabel : "",
        temp_c: microClimate.enabled ? microClimate.temperatureC : null,
        humidity_pct: microClimate.enabled ? microClimate.humidityPct : null,
        event_type: eventType,
        payload,
      }),
    }).catch(() => {});
  };

  const handleToggleMicroClimate = () => {
    if (microClimate.enabled) {
      setMicroClimate((prev) => ({ ...prev, enabled: false }));
      return;
    }
    if (!navigator.geolocation) {
      setMicroClimate((prev) => ({ ...prev, enabled: true }));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(3)}&longitude=${longitude.toFixed(
            3
          )}&current=temperature_2m,relative_humidity_2m,wind_speed_10m`;
          const res = await fetch(url);
          const data = await res.json();
          const cur = data?.current;
          const nextClimate: MicroClimateState = {
            enabled: true,
            cityLabel: `${latitude.toFixed(1)}°N`,
            temperatureC: cur?.temperature_2m ?? 24,
            humidityPct: cur?.relative_humidity_2m ?? 78,
            windKmh: cur?.wind_speed_10m ?? 12,
            conditionLabel: (cur?.relative_humidity_2m ?? 78) > 75 ? "HUMID" : "CRISP",
          };
          setMicroClimate(nextClimate);
          sendTelemetry("MICRO_CLIMATE_SYNC", nextClimate);
        } catch {
          setMicroClimate((prev) => ({ ...prev, enabled: true }));
        }
      },
      () => {
        setMicroClimate((prev) => ({ ...prev, enabled: true }));
      }
    );
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: authTab === "REGISTER" ? "register" : "login",
          username: usernameIn,
          password: passwordIn,
          display_name: displayNameIn,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "登入失敗");
      } else {
        setUser(data.user);
        setIsLoggedIn(true);
        setWorkspace(data.workspace);
        localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(data.user));
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data.workspace));
        setShowAuthModal(false);
        sensoryAudio.playCrystalTap(1.3);
        if (stage === 0) setStage(1);
      }
    } catch {
      setAuthError("網路連線異常");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUpdateWorkspace = async (nextWs: WorkspaceState) => {
    setWorkspace(nextWs);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(nextWs));
    } catch {}
    if (isLoggedIn) {
      fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: user.username, workspace: nextWs }),
      }).catch(() => {});
    }
  };

  const handleBackOneLayer = () => {
    sensoryAudio.playCrystalTap(0.85);
    setIsPlaying(false);
    if (stage === 3) setStage(2);
    else if (stage === 2) setStage(1);
    else if (stage === 1) setStage(0);
  };

  const backLabel =
    stage === 3
      ? lang === "zh"
        ? "培養"
        : "CULTIVATE"
      : stage === 2
      ? lang === "zh"
        ? "星系庫"
        : "CABINET"
      : stage === 1
      ? lang === "zh"
        ? "入口"
        : "ENTRY"
      : "";

  const activeMod = workspace.active_mod;
  const currentFormula = workspace.mods[activeMod] || {};
  const tierInfo = PERFUME_CONCENTRATION_PRESETS[workspace.tier_id] || PERFUME_CONCENTRATION_PRESETS.EdP_15;

  const analysis = useMemo(
    () => analyzeFormulaComplete(currentFormula, tierInfo.ratio, workspace.custom_materials || {}, undefined, lang),
    [currentFormula, tierInfo.ratio, workspace.custom_materials, lang]
  );

  const isDarkSurface = stage === 0 || dualAxis === "GALAXY";

  return (
    <div className={`flex h-screen w-screen flex-col overflow-hidden ${isDarkSurface ? "bg-[#060608] text-[#F4F1EA]" : "bg-[#FDFDFB] text-[#18181B]"}`}>
      <header
        className={`z-30 flex h-12 shrink-0 items-center justify-between px-3 sm:px-5 transition-colors ${
          isDarkSurface ? "border-b border-white/15 bg-[#060608]/95" : "border-b border-[#18181B]/20 bg-[#FDFDFB]"
        }`}
      >
        {/* Left: Back Button (Layers 1,2,3) or Brand Title (Entry Layer 0) */}
        <div className="flex items-center gap-2">
          {stage > 0 ? (
            <button
              onClick={handleBackOneLayer}
              className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[10px] tracking-wider transition ${
                isDarkSurface
                  ? "border-white/30 text-[#F4F1EA] hover:bg-[#F4F1EA] hover:text-[#060608]"
                  : "border-[#18181B]/40 text-[#18181B] hover:bg-[#18181B] hover:text-white"
              }`}
            >
              <ArrowLeft className="h-3 w-3" />
              <span>{backLabel}</span>
            </button>
          ) : (
            <span className="font-mono text-xs font-bold tracking-[0.22em]">
              NANMEN <span className="font-normal opacity-50">10.3</span>
            </span>
          )}

          {stage > 0 && (
            <nav className="hidden items-center gap-1 font-mono text-[10px] tracking-wider lg:flex">
              <button
                onClick={() => setStage(1)}
                className={`px-1.5 py-0.5 ${stage === 1 ? "underline underline-offset-4 font-semibold" : "opacity-50 hover:opacity-100"}`}
              >
                01
              </button>
              <span className="opacity-30">/</span>
              <button
                onClick={() => setStage(2)}
                className={`px-1.5 py-0.5 ${stage === 2 ? "underline underline-offset-4 font-semibold" : "opacity-50 hover:opacity-100"}`}
              >
                02
              </button>
              <span className="opacity-30">/</span>
              <button
                onClick={() => setStage(3)}
                className={`px-1.5 py-0.5 ${stage === 3 ? "underline underline-offset-4 font-semibold" : "opacity-50 hover:opacity-100"}`}
              >
                03
              </button>
            </nav>
          )}
        </div>

        {/* Center: Symmetrical Galaxy <-> Table Toggle */}
        {stage > 0 && (
          <div className={`flex items-center border font-mono text-[10px] tracking-wider ${isDarkSurface ? "border-white/35" : "border-[#18181B]/45"}`}>
            <button
              onClick={() => {
                sensoryAudio.playCrystalTap(1.08);
                setDualAxis("GALAXY");
              }}
              className={`px-2.5 py-1 transition sm:px-4 ${
                dualAxis === "GALAXY"
                  ? isDarkSurface
                    ? "bg-[#F4F1EA] font-semibold text-[#060608]"
                    : "bg-[#18181B] font-semibold text-white"
                  : "opacity-65 hover:opacity-100"
              }`}
            >
              {lang === "zh" ? "星系" : "GALAXY"}
            </button>
            <button
              onClick={() => {
                sensoryAudio.playCrownTick();
                setDualAxis("TABLE");
              }}
              className={`px-2.5 py-1 transition sm:px-4 ${
                dualAxis === "TABLE"
                  ? isDarkSurface
                    ? "bg-[#F4F1EA] font-semibold text-[#060608]"
                    : "bg-[#18181B] font-semibold text-white"
                  : "opacity-65 hover:opacity-100"
              }`}
            >
              {lang === "zh" ? "極簡表" : "TABLE"}
            </button>
          </div>
        )}

        {/* Right: Sound Toggle, ZH/EN Switch, Rules Icon, Admin & Login */}
        <div className="flex items-center gap-2 font-mono text-[10px]">
          <button
            onClick={toggleSound}
            title={muted ? "Unmute" : "Mute"}
            className="p-1 opacity-70 hover:opacity-100"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>

          <button
            onClick={() => {
              sensoryAudio.playCrownTick();
              setLang((l) => (l === "zh" ? "en" : "zh"));
            }}
            className="border-b border-current/40 pb-0.5 opacity-80 hover:opacity-100"
          >
            {lang === "zh" ? "EN" : "中"}
          </button>

          <button
            onClick={() => setShowRulesModal(true)}
            title="NDA & Rules"
            className="p-1 opacity-70 hover:opacity-100"
          >
            <Shield className="h-3.5 w-3.5" />
          </button>

          {user.role === "admin" && (
            <button
              onClick={() => setShowAdminModal(true)}
              className="inline-flex items-center gap-1 border border-amber-400/60 bg-amber-500/15 px-1.5 py-0.5 text-amber-300"
            >
              <Sliders className="h-3 w-3" />
            </button>
          )}

          {isLoggedIn ? (
            <button
              onClick={() => {
                localStorage.removeItem(LOCAL_USER_KEY);
                setIsLoggedIn(false);
                setUser({ username: "guest_perfumer", display_name: "獨立調香師", role: "perfumer", plan_tier: "Free", status: "Active" });
              }}
              title={`@${user.username}`}
              className="opacity-70 hover:opacity-100"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              onClick={() => setShowAuthModal(true)}
              className={`border px-2 py-0.5 font-semibold transition ${
                isDarkSurface
                  ? "border-[#F4F1EA] bg-[#F4F1EA] text-[#060608] hover:bg-transparent hover:text-[#F4F1EA]"
                  : "border-[#18181B] bg-[#18181B] text-white hover:bg-transparent hover:text-[#18181B]"
              }`}
            >
              {lang === "zh" ? "登入" : "IN"}
            </button>
          )}
        </div>
      </header>

      <main className="relative flex-1 overflow-y-auto">
        {stage === 0 && (
          <MezzotintEntryCanvas
            lang={lang}
            onEnterWorkspace={() => {
              setStage(1);
              sendTelemetry("ENTER_STAGE_1_FROM_MEZZOTINT");
            }}
          />
        )}

        {stage === 1 && (
          <GalaxyOverviewLayer
            lang={lang}
            user={user}
            workspace={workspace}
            subView={dualAxis}
            onUpdateWorkspace={handleUpdateWorkspace}
            onSelectModForCultivation={(modName) => {
              sensoryAudio.playCrystalTap(1.1);
              handleUpdateWorkspace({ ...workspace, active_mod: modName });
              setTimeHours(0);
              setIsPlaying(false);
              setStage(2);
            }}
            onUpgradeRequest={(msg) => setUpgradePrompt(msg)}
          />
        )}

        {stage === 2 && dualAxis === "GALAXY" && (
          <div className="relative h-full w-full">
            <VortexNebulaScene
              lang={lang}
              modName={activeMod}
              tierId={workspace.tier_id}
              analysis={analysis}
              timeHours={timeHours}
              isPlaying={isPlaying}
              showAxisGrid={showAxisGrid}
              microClimate={microClimate}
              onTimeUpdate={(h) => setTimeHours(h)}
              onPlaybackComplete={() => setIsPlaying(false)}
              onToggleMicroClimate={handleToggleMicroClimate}
              onChangeTier={(nextTier) => {
                handleUpdateWorkspace({ ...workspace, tier_id: nextTier });
                sendTelemetry("CHANGE_ETHANOL_TIER", { tier: nextTier, mod: activeMod });
              }}
              onSensorPing={sendTelemetry}
            />

            {/* Symbolic Left Corner Header */}
            <div className="pointer-events-none absolute left-4 top-4 max-w-[54%] space-y-1.5 sm:left-6 sm:top-6 sm:max-w-none">
              <div className="font-mono text-[9px] tracking-[0.25em] text-white/45">02 // GLOBE</div>
              <h2 className="truncate font-serif text-lg font-normal text-[#F4F1EA] sm:text-2xl">{activeMod}</h2>
              <div className="pointer-events-auto flex flex-wrap items-center gap-3 pt-1 font-mono text-[10px] sm:text-[11px]">
                <button
                  onClick={() => {
                    sensoryAudio.playCrownTick();
                    setShowAxisGrid((v) => !v);
                  }}
                  className={`border-b pb-0.5 transition ${
                    showAxisGrid ? "border-[#F4F1EA] text-[#F4F1EA]" : "border-white/25 text-white/55 hover:text-white"
                  }`}
                >
                  {lang === "zh" ? `格點：${showAxisGrid ? "ON" : "OFF"}` : `GRID: ${showAxisGrid ? "ON" : "OFF"}`}
                </button>
                <button
                  onClick={() => {
                    sensoryAudio.playCrystalTap(1.2);
                    setShowPaintByOdor(true);
                  }}
                  className="border-b border-white/25 pb-0.5 text-white/75 hover:border-white hover:text-white"
                >
                  {lang === "zh" ? "版畫卡" : "PLATE"}
                </button>
                <button
                  onClick={() => {
                    sensoryAudio.playCrystalTap(1.3);
                    setStage(3);
                  }}
                  className="border-b border-sky-300/60 pb-0.5 text-sky-200 hover:border-sky-300"
                >
                  {lang === "zh" ? "發表 ➔" : "PUBLISH ➔"}
                </button>
              </div>
            </div>

            {/* Bottom Symbolic 45s Inhalation Timeline with Watch-Crown Audio Ticks */}
            <div className="absolute bottom-5 left-1/2 w-[92%] max-w-xl -translate-x-1/2">
              <div className="flex items-center gap-3.5 border-t border-white/25 pt-3">
                <button
                  onClick={() => {
                    sensoryAudio.playCrystalTap(1.1);
                    if (!isPlaying && timeHours >= 7.9) setTimeHours(0);
                    setIsPlaying((p) => !p);
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#F4F1EA]/70 text-[#F4F1EA] transition hover:bg-[#F4F1EA] hover:text-[#060608]"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
                </button>
                <div className="flex-1">
                  <div className="mb-1 flex justify-between font-mono text-[10px] text-white/75">
                    <span>t = {timeHours.toFixed(1)}h</span>
                    <span>0h — 8h</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="8"
                    step="0.1"
                    value={timeHours}
                    onChange={(e) => {
                      sensoryAudio.playCrownTick();
                      setIsPlaying(false);
                      setTimeHours(parseFloat(e.target.value));
                    }}
                    className="h-[2px] w-full cursor-pointer appearance-none bg-white/30 accent-[#F4F1EA]"
                  />
                </div>
                {timeHours > 0 && !isPlaying && (
                  <button
                    onClick={() => {
                      sensoryAudio.playCrownTick();
                      setTimeHours(0);
                    }}
                    className="font-mono text-[10px] text-white/70 underline hover:text-white"
                  >
                    ↺
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {stage === 2 && dualAxis === "TABLE" && (
          <SannaBlueprintView
            workspace={workspace}
            analysis={analysis}
            onUpdateWorkspace={handleUpdateWorkspace}
            onOpenPaintByOdor={() => setShowPaintByOdor(true)}
            onProceedToPublishLayer={() => setStage(3)}
          />
        )}

        {stage === 3 && (
          <PublishAndOrderLayer
            lang={lang}
            user={user}
            workspace={workspace}
            analysis={analysis}
            subView={dualAxis}
            onUpdateWorkspace={handleUpdateWorkspace}
            onUpgradeRequest={(msg) => setUpgradePrompt(msg)}
            onTelemetry={sendTelemetry}
          />
        )}
      </main>

      {/* Popup 1: Mutual NDA & Usage Rules Modal */}
      {showRulesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg border border-[#F4F1EA]/40 bg-[#08080A] p-6 text-[#F4F1EA]">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <div className="flex items-center gap-2 font-mono text-xs">
                <Shield className="h-4 w-4" />
                <span>{lang === "zh" ? "調香師保密與使用準則" : "CONFIDENTIALITY & USAGE PROTOCOL"}</span>
              </div>
              <button onClick={() => setShowRulesModal(false)} className="text-white/60 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-white/80">
              {lang === "zh" ? (
                <>
                  <p>1. <strong>配方絕對保密</strong>：您的單體克數與比例僅儲存於您的獨立加密工作區，發表至社交宇宙時僅展示氣味光譜星雲，絕不外洩原始配方。</p>
                  <p>2. <strong>跨裝置微氣候數據</strong>：主動啟用「氣候感應」時，僅擷取城市級氣溫、濕度與風速模擬香氣擴散。</p>
                  <p>3. <strong>方案分級</strong>：基礎方案免費培養 3 座氣味星系；升級 Pro 解鎖無限星系、社交發表、TFDA PIF 16 項報告與原廠分裝原料組包訂購。</p>
                </>
              ) : (
                <>
                  <p>1. <strong>Zero-Leakage Formula Protection</strong>: Exact ingredient weights stay isolated in your private workspace; published galaxies reveal spectral ratios only.</p>
                  <p>2. <strong>Micro-Climate Telemetry</strong>: Enabling climate sync fetches city-level temperature, humidity, and wind vectors to model olfactory diffusion.</p>
                  <p>3. <strong>Tiers</strong>: Cultivate up to 3 galaxies free; upgrade to Pro for unlimited galaxies, cosmos publishing, TFDA 16-item PIF dossiers, and DIY material kit ordering.</p>
                </>
              )}
            </div>
            <button
              onClick={() => setShowRulesModal(false)}
              className="mt-5 w-full border border-[#F4F1EA] bg-[#F4F1EA] py-2 font-mono text-xs font-semibold text-[#08080A]"
            >
              CLOSE
            </button>
          </div>
        </div>
      )}

      {/* Popup 2: Compact Login / Register Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm border border-[#F4F1EA]/40 bg-[#08080A] p-6 text-[#F4F1EA]">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <div className="flex gap-4 font-mono text-xs">
                <button
                  onClick={() => setAuthTab("LOGIN")}
                  className={authTab === "LOGIN" ? "underline font-bold" : "opacity-50"}
                >
                  {lang === "zh" ? "登入" : "LOGIN"}
                </button>
                <button
                  onClick={() => setAuthTab("REGISTER")}
                  className={authTab === "REGISTER" ? "underline font-bold" : "opacity-50"}
                >
                  {lang === "zh" ? "註冊" : "REGISTER"}
                </button>
              </div>
              <button onClick={() => setShowAuthModal(false)} className="text-white/60 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAuthSubmit} className="mt-4 space-y-3 text-xs">
              <input
                type="text"
                required
                value={usernameIn}
                onChange={(e) => setUsernameIn(e.target.value)}
                placeholder="Username"
                className="w-full border border-white/25 bg-black px-3 py-2 text-white focus:border-white focus:outline-none"
              />
              {authTab === "REGISTER" && (
                <input
                  type="text"
                  value={displayNameIn}
                  onChange={(e) => setDisplayNameIn(e.target.value)}
                  placeholder="Atelier / Display Name"
                  className="w-full border border-white/25 bg-black px-3 py-2 text-white focus:border-white focus:outline-none"
                />
              )}
              <input
                type="password"
                required
                value={passwordIn}
                onChange={(e) => setPasswordIn(e.target.value)}
                placeholder="Password"
                className="w-full border border-white/25 bg-black px-3 py-2 text-white focus:border-white focus:outline-none"
              />
              {authError && <div className="text-amber-300">{authError}</div>}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full border border-[#F4F1EA] bg-[#F4F1EA] py-2 font-mono text-xs font-semibold text-[#08080A]"
              >
                {authLoading ? "..." : authTab === "LOGIN" ? "ENTER" : "CREATE"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Popup 3: Upgrade Gate */}
      {upgradePrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md border border-[#111111] bg-[#FAF9F6] p-6 text-[#111111]">
            <div className="flex items-center justify-between border-b border-[#111111]/20 pb-3">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold">
                <Lock className="h-4 w-4" />
                <span>NANMEN PRO</span>
              </div>
              <button onClick={() => setUpgradePrompt(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-[#3F3F46]">{upgradePrompt}</p>
            <div className="mt-5 flex gap-2">
              {!isLoggedIn ? (
                <button
                  onClick={() => {
                    setUpgradePrompt(null);
                    setShowAuthModal(true);
                  }}
                  className="flex-1 bg-[#111111] py-2.5 font-mono text-[11px] text-white"
                >
                  {lang === "zh" ? "登入 / 註冊" : "LOGIN / REGISTER"}
                </button>
              ) : (
                <button
                  onClick={() => {
                    setUser((u) => ({ ...u, plan_tier: "Pro" }));
                    setUpgradePrompt(null);
                    sendTelemetry("REQUEST_UPGRADE_PRO");
                  }}
                  className="flex-1 bg-[#111111] py-2.5 font-mono text-[11px] text-white"
                >
                  {lang === "zh" ? "開通 PRO 權限" : "ACTIVATE PRO"}
                </button>
              )}
              <button
                onClick={() => setUpgradePrompt(null)}
                className="border border-[#111111] px-4 py-2.5 font-mono text-[11px]"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {showPaintByOdor && (
        <PaintByOdorModal
          modName={activeMod}
          dosageLabel={tierInfo.zh}
          initialNote={workspace.mod_notes?.[activeMod] || ""}
          analysis={analysis}
          onClose={() => setShowPaintByOdor(false)}
        />
      )}

      {showAdminModal && <AdminConsoleModal onClose={() => setShowAdminModal(false)} />}
    </div>
  );
}
