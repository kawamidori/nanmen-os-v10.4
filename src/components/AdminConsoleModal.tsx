"use client";

import React, { useEffect, useState } from "react";
import { X, Users, ShoppingBag, Sparkles, Activity } from "lucide-react";

interface AdminConsoleModalProps {
  onClose: () => void;
}

export default function AdminConsoleModal({ onClose }: AdminConsoleModalProps) {
  const [tab, setTab] = useState<"USERS" | "ORDERS" | "GALAXIES" | "TELEMETRY">("USERS");
  const [data, setData] = useState<{
    cloudConnected: boolean;
    users: any[];
    orders: any[];
    galaxies: any[];
    telemetry: any[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin");
      const json = await res.json();
      setData(json);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleAction = async (action: string, targetId: string, value = "") => {
    await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, targetId, value }),
    });
    await loadAdminData();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="flex h-[85vh] w-full max-w-6xl flex-col overflow-hidden border border-[#111111] bg-[#FAF9F6] text-[#111111]">
        <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] px-6 py-4 text-white">
          <div className="font-mono text-xs tracking-widest">
            NANMEN OS v10.0 // ADMIN OPERATIONS & TELEMETRY CONSOLE
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex border-b border-[#111111] bg-white font-mono text-xs">
          <button
            onClick={() => setTab("USERS")}
            className={`flex items-center gap-1.5 px-5 py-3 ${tab === "USERS" ? "bg-[#111111] text-white" : "text-[#52525B]"}`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>會員訂閱權限 ({data?.users?.length || 0})</span>
          </button>
          <button
            onClick={() => setTab("ORDERS")}
            className={`flex items-center gap-1.5 border-l border-[#111111] px-5 py-3 ${tab === "ORDERS" ? "bg-[#111111] text-white" : "text-[#52525B]"}`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>原料組包訂單 ({data?.orders?.length || 0})</span>
          </button>
          <button
            onClick={() => setTab("GALAXIES")}
            className={`flex items-center gap-1.5 border-l border-[#111111] px-5 py-3 ${tab === "GALAXIES" ? "bg-[#111111] text-white" : "text-[#52525B]"}`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>社交銀河審核 ({data?.galaxies?.length || 0})</span>
          </button>
          <button
            onClick={() => setTab("TELEMETRY")}
            className={`flex items-center gap-1.5 border-l border-[#111111] px-5 py-3 ${tab === "TELEMETRY" ? "bg-[#111111] text-white" : "text-[#52525B]"}`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>微氣候與行為數據 ({data?.telemetry?.length || 0})</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="font-mono text-xs text-[#71717A]">載入 Neon PostgreSQL 營運數據中...</div>
          ) : (
            <>
              {tab === "USERS" && (
                <table className="w-full border-collapse border border-[#111111] bg-white text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#111111] bg-[#F4F4F5] font-mono text-[10px]">
                      <th className="p-3">帳號</th>
                      <th className="p-3">名稱 / Email</th>
                      <th className="p-3">角色</th>
                      <th className="p-3">訂閱等級 (Free 限3星系 / Pro 全解鎖)</th>
                      <th className="p-3">註冊時間</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7]">
                    {(data?.users || []).map((u) => (
                      <tr key={u.username}>
                        <td className="p-3 font-mono font-semibold">@{u.username}</td>
                        <td className="p-3">{u.display_name} ({u.email || "-"})</td>
                        <td className="p-3 font-mono">{u.role}</td>
                        <td className="p-3">
                          <select
                            value={u.plan_tier}
                            onChange={(e) => handleAction("UPDATE_USER_TIER", u.username, e.target.value)}
                            className="border border-[#111111] px-2 py-1 font-mono text-xs"
                          >
                            <option value="Free">Free (3 Mods Limit)</option>
                            <option value="Pro">Pro (Full Unlock)</option>
                            <option value="Enterprise">Enterprise</option>
                          </select>
                        </td>
                        <td className="p-3 font-mono text-[11px] text-[#71717A]">{u.created_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {tab === "ORDERS" && (
                <div className="space-y-4">
                  {(data?.orders || []).length === 0 ? (
                    <div className="font-mono text-xs text-[#71717A]">目前尚無原料組包訂購單。</div>
                  ) : (
                    (data?.orders || []).map((ord) => (
                      <div key={ord.order_id} className="border border-[#111111] bg-white p-4 text-xs">
                        <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-2 font-mono">
                          <span>
                            <strong>{ord.order_id}</strong> · @{ord.username} · 《{ord.mod_name}》
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="font-bold">NT$ {Number(ord.total_ntd).toLocaleString()}</span>
                            <select
                              value={ord.status}
                              onChange={(e) => handleAction("UPDATE_ORDER_STATUS", ord.order_id, e.target.value)}
                              className="border border-[#111111] px-2 py-1 text-[11px]"
                            >
                              <option value="Pending_Quote">Pending_Quote (待確認)</option>
                              <option value="Quoted">Quoted (已報價)</option>
                              <option value="Dispatched">Dispatched (已出貨)</option>
                            </select>
                          </div>
                        </div>
                        <div className="mt-2 font-mono text-[11px] text-[#52525B]">
                          {(ord.items || []).map((it: any, idx: number) => (
                            <div key={idx}>
                              • {it.name_disp} ({it.cas}) — {it.supplier} · {it.pack_size_g}g × {it.quantity}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === "GALAXIES" && (
                <table className="w-full border-collapse border border-[#111111] bg-white text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#111111] bg-[#F4F4F5] font-mono text-[10px]">
                      <th className="p-3">星系名稱</th>
                      <th className="p-3">創作者</th>
                      <th className="p-3">精選狀態</th>
                      <th className="p-3 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7]">
                    {(data?.galaxies || []).map((g) => (
                      <tr key={g.id}>
                        <td className="p-3 font-serif text-sm">{g.mod_name}</td>
                        <td className="p-3 font-mono">@{g.username}</td>
                        <td className="p-3 font-mono">{g.is_featured ? "★ FEATURED" : "Standard"}</td>
                        <td className="p-3 text-right space-x-2 font-mono">
                          <button
                            onClick={() => handleAction("TOGGLE_GALAXY_FEATURED", g.id)}
                            className="border border-[#111111] px-2.5 py-1 text-[10px]"
                          >
                            切換精選
                          </button>
                          <button
                            onClick={() => handleAction("DELETE_GALAXY", g.id)}
                            className="border border-[#991B1B] px-2.5 py-1 text-[10px] text-[#991B1B]"
                          >
                            下架
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {tab === "TELEMETRY" && (
                <table className="w-full border-collapse border border-[#111111] bg-white text-left font-mono text-[11px]">
                  <thead>
                    <tr className="border-b border-[#111111] bg-[#F4F4F5] text-[10px]">
                      <th className="p-2.5">時間</th>
                      <th className="p-2.5">用戶</th>
                      <th className="p-2.5">裝置</th>
                      <th className="p-2.5">微氣候 (溫度 / 濕度)</th>
                      <th className="p-2.5">事件類型</th>
                      <th className="p-2.5">結構化數據</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7]">
                    {(data?.telemetry || []).map((ev) => (
                      <tr key={ev.id}>
                        <td className="p-2.5 text-[#71717A]">{ev.created_at}</td>
                        <td className="p-2.5">@{ev.username}</td>
                        <td className="p-2.5">{ev.device_type}</td>
                        <td className="p-2.5">
                          {ev.temp_c !== null ? `${ev.city_label} ${ev.temp_c}°C / ${ev.humidity_pct}%` : "-"}
                        </td>
                        <td className="p-2.5 font-semibold">{ev.event_type}</td>
                        <td className="p-2.5 text-[#52525B]">{ev.payload_json}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
