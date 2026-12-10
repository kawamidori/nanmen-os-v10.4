import * as XLSX from "xlsx";
import { FormulaAnalysis, WorkspaceState } from "@/types/formula";

function canonicalStringify(obj: unknown): string {
  if (Array.isArray(obj)) return "[" + obj.map(canonicalStringify).join(",") + "]";
  if (obj !== null && typeof obj === "object") {
    const record = obj as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonicalStringify(record[k])).join(",") + "}";
  }
  return JSON.stringify(obj);
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function exportNslArchiveFile(username: string, displayName: string, workspace: WorkspaceState) {
  const cleanUser = username.trim().toLowerCase();
  const checksum = await sha256Hex(canonicalStringify(workspace));
  const archive = {
    format_signature: "NANMEN_SCENT_LAB_OS_ARCHIVE",
    schema_version: "10.0",
    owner_username: cleanUser,
    owner_display_name: displayName,
    exported_at: new Date().toISOString().slice(0, 19).replace("T", " "),
    checksum_sha256: checksum,
    payload: workspace,
  };
  const blob = new Blob([JSON.stringify(archive, null, 2)], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Nanmen_Workspace_${cleanUser}_${new Date().toISOString().slice(0, 10)}.nsl`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importNslArchiveFile(
  file: File,
  expectedUsername: string,
  isAdmin: boolean
): Promise<{ workspace?: WorkspaceState; error?: string }> {
  try {
    const data = JSON.parse(await file.text());
    if (!data || data.format_signature !== "NANMEN_SCENT_LAB_OS_ARCHIVE" || !data.payload?.mods) {
      return { error: "檔案格式不符：此檔案非 Nanmen Scent Lab OS 專屬結構檔（.nsl）。" };
    }
    if (data.checksum_sha256) {
      const actualHash = await sha256Hex(canonicalStringify(data.payload));
      if (actualHash !== data.checksum_sha256) {
        return { error: "檔案完整性驗證失敗（SHA-256 Checksum Mismatch）。" };
      }
    }
    const fileOwner = String(data.owner_username || "").trim().toLowerCase();
    const cleanExpected = expectedUsername.trim().toLowerCase();
    if (!isAdmin && fileOwner && fileOwner !== cleanExpected) {
      return { error: `⛔ 權限拒絕：此檔案屬於調香師 @${fileOwner}。` };
    }
    return { workspace: data.payload as WorkspaceState };
  } catch {
    return { error: "無法解析此 .nsl 檔案。" };
  }
}

export function exportTfdaPifExcel(
  modName: string,
  perfumerName: string,
  dosageRatio: number,
  analysis: FormulaAnalysis
) {
  const wb = XLSX.utils.book_new();
  const today = new Date().toISOString().slice(0, 10);

  const infoSheet = XLSX.utils.aoa_to_sheet([
    ["欄位 (Field)", "內容 (Content)"],
    ["產品名稱 (Product Name)", `${modName} (${(dosageRatio * 100).toFixed(1)}%)`],
    ["建立日期 (Date)", today],
    ["建檔人員 (Prepared By)", perfumerName],
    ["最低安全邊際 (Min MoS)", analysis.min_mos >= 100 ? `${analysis.min_mos} (>=100 Safe)` : `${analysis.min_mos} (Review Required)`],
    ["文件類型 (Doc Type)", "TFDA 化粧品產品資訊檔案 (PIF) - 第 3 & 16 項：全成分、MoS 安全邊際與歐盟 82 項致敏原暴露量草案"],
  ]);
  XLSX.utils.book_append_sheet(wb, infoSheet, "01_基本資訊");

  const compRows = analysis.compounding_rows.map((r) => {
    const shareInPure = analysis.total_active_g > 0 ? (r.active_g / analysis.total_active_g) * 100 : 0;
    const finishedPct = shareInPure * dosageRatio;
    return {
      "INCI / 原料名稱": r.name_disp,
      "CAS No.": r.cas,
      "供應商": r.supplier,
      "純香精佔比 (%)": `${shareInPure.toFixed(3)}%`,
      "成品暴露濃度 (%)": `${finishedPct.toFixed(4)}%`,
      "安全邊際 (MoS)": r.mos_value,
    };
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(compRows), "02_全成分與MoS暴露量");

  const allgRows =
    analysis.declared_allergens.length > 0
      ? analysis.declared_allergens.map((a) => ({
          "致敏原 INCI Name": a.name.toUpperCase(),
          "法規分類": a.eu_82_status,
          "主要來源": a.sources.join(", "),
          "成品濃度 (ppm)": a.ppm,
          "成品濃度 (%)": `${a.pct_finished.toFixed(4)}%`,
          "標示判定": "超過 10 ppm，駐留型產品須強制標示於外盒",
        }))
      : [{ "致敏原 INCI Name": "無 (None > 10 ppm)", "法規分類": "-", "主要來源": "-", "成品濃度 (ppm)": 0, "成品濃度 (%)": "0%", "標示判定": "免標示" }];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(allgRows), "03_歐盟82項致敏原清單");

  XLSX.writeFile(wb, `TFDA_PIF_16_MoS_${modName}_${today}.xlsx`);
}

export function openTfda16PrintableDossier(params: {
  modName: string;
  perfumerName: string;
  brandName: string;
  saName: string;
  ndaRefNo: string;
  tierLabel: string;
  dosageRatio: number;
  regionLabel: string;
  analysis: FormulaAnalysis;
}) {
  const { modName, perfumerName, brandName, saName, ndaRefNo, tierLabel, dosageRatio, regionLabel, analysis } = params;
  const today = new Date().toISOString().slice(0, 10);
  const verdict = analysis.has_banned
    ? "🚨 不合格 (檢出 EU Annex II 禁用成分)"
    : analysis.all_ifra_pass
    ? `✅ 符合 IFRA 51st 限值 (Cat.4 上限 ${analysis.max_safe_dosage_pct.toFixed(2)}% ｜ 最低 MoS = ${analysis.min_mos})`
    : `❌ 超出 IFRA 51st 限值 (Cat.4 上限 ${analysis.max_safe_dosage_pct.toFixed(2)}%)`;

  const compHtml = analysis.compounding_rows
    .map((r, idx) => {
      const sharePure = analysis.total_active_g > 0 ? (r.active_g / analysis.total_active_g) * 100 : 0;
      const finPct = sharePure * dosageRatio;
      return `<tr>
        <td>${idx + 1}</td>
        <td>${r.cas}</td>
        <td>${r.name_disp}</td>
        <td>${sharePure.toFixed(3)}%</td>
        <td><b>${finPct.toFixed(4)}%</b></td>
        <td>${r.mos_value >= 100 ? `${r.mos_value} (Safe)` : `<b>${r.mos_value}</b>`}</td>
      </tr>`;
    })
    .join("");

  const allgHtml =
    analysis.declared_allergens.length > 0
      ? analysis.declared_allergens
          .map(
            (a) =>
              `<tr><td><b>${a.name.toUpperCase()}</b></td><td>${a.eu_82_status}</td><td>${a.ppm.toFixed(1)} ppm</td><td>${a.pct_finished.toFixed(
                4
              )}%</td><td>⚠️ 超過 10 ppm（駐留型須於外盒標示）</td></tr>`
          )
          .join("")
      : `<tr><td colspan="5">✅ 經歐盟 82 項致敏原展開計算，最終成品中無任何項目超過 10 ppm 標示門檻。</td></tr>`;

  const win = window.open("", "_blank");
  if (!win) return;

  win.document.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>TFDA PIF 16項完整法規彙整報告書 — ${modName}</title>
<style>
  body { font-family: "Noto Sans TC", "Microsoft JhengHei", sans-serif; font-size: 11px; color: #111; line-height: 1.5; padding: 24px; max-width: 900px; margin: 0 auto; }
  .banner { background: #111; color: #fff; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; }
  .disclaimer { border: 1px solid #111; background: #FAF9F6; padding: 10px 12px; margin: 12px 0; font-size: 10px; }
  .sec { background: #18181B; color: #fff; padding: 5px 10px; font-weight: bold; margin-top: 14px; font-size: 11px; }
  table { width: 100%; border-collapse: collapse; margin-top: 4px; font-size: 10.5px; }
  th, td { border: 1px solid #A1A1AA; padding: 5px 7px; text-align: left; }
  th { background: #F4F4F5; font-weight: bold; }
  .lbl { background: #FAF9F6; font-weight: bold; width: 26%; }
  .blank { color: #71717A; }
  @media print { .no-print { display: none; } }
</style>
</head>
<body>
  <div class="no-print" style="margin-bottom:12px; text-align:right;">
    <button onclick="window.print()" style="background:#111; color:#fff; border:none; padding:8px 16px; cursor:pointer; font-weight:bold;">🖨️ 列印 / 另存為 PDF</button>
  </div>
  <div class="banner">
    <div>
      <div style="font-size:14px; font-weight:bold;">NANMEN SCENT LAB OS v10.0 — 化粧品產品資訊檔案 (PIF) 16 項法規彙整報告書</div>
      <div style="font-size:10px; color:#A1A1AA;">Taiwan TFDA Cosmetic PIF (16 Statutory Items) · EU 82-Allergens · SCCS Margin of Safety (MoS)</div>
    </div>
    <div style="text-align:right; font-size:10px;">
      <div><b>NDA Ref: ${ndaRefNo}</b></div>
      <div>製表日期: ${today} ｜ 版次: ${modName}</div>
    </div>
  </div>
  <div class="disclaimer">
    <b>【Part A 法規預審草案與三方保密隔離聲明】</b><br/>
    本文件依據台灣衛生福利部《化粧品產品資訊檔案管理辦法》第 4 條規定之 <b>16 項法定項目</b> 彙整編製。系統已自動帶入全成分定量暴露量、安全邊際（MoS = NOAEL / SED）與歐盟 82 項致敏原展開數據；須經合格安全資料簽署人員（SA）於第 16 項完成 Part B 毒理評估並親筆簽署後，始具備完整法定效力。
  </div>

  <div class="sec">第 1–2 項｜產品基本資料與建檔人員</div>
  <table>
    <tr><td class="lbl">產品中文／英文品名</td><td class="blank">（請填寫正式上市品名）</td><td class="lbl">劑型與賦香率</td><td>駐留型液態香水 (${tierLabel} · ${(dosageRatio * 100).toFixed(1)}%)</td></tr>
    <tr><td class="lbl">配方設計建檔人員</td><td>${perfumerName}</td><td class="lbl">國內負責廠商</td><td class="blank">${brandName || "（品牌商名稱、統編及地址）"}</td></tr>
  </table>

  <div class="sec">第 3 項｜產品成分資料 — 全成分定量展開與 MoS 安全邊際</div>
  <table>
    <thead><tr><th>#</th><th>CAS No.</th><th>成分名稱 / INCI</th><th>純香精佔比</th><th>成品最終濃度</th><th>安全邊際 (MoS)</th></tr></thead>
    <tbody>${compHtml}</tbody>
  </table>

  <div class="sec">第 4–9 項｜外盒 INCI 標示、製程工藝與物化性質</div>
  <table>
    <tr><td class="lbl">外盒 INCI 標示字串</td><td style="font-family:monospace;">${analysis.inci_string}</td></tr>
    <tr><td class="lbl">製程與熟成冷濾</td><td>依 Base ➔ Mid ➔ Top 投料，熟成建議 <b>${analysis.maceration.days} 天</b>，-4°C 低溫 0.45μm 過濾；混合比重 <b>ρ = ${analysis.jus_sg}</b>。</td></tr>
  </table>

  <div class="sec">第 10 項｜成分毒理資料、IFRA 51st 與歐盟 82 項致敏原評估</div>
  <table>
    <tr><td class="lbl">綜合合規結論</td><td colspan="4"><b>${verdict}</b></td></tr>
    <thead><tr><th>致敏原 INCI 名稱</th><th>清單來源</th><th>成品濃度 (ppm)</th><th>成品濃度 (%)</th><th>法規標示判定</th></tr></thead>
    <tbody>${allgHtml}</tbody>
  </table>

  <div class="sec">第 11–16 項｜安定性、包材與安全資料簽署人員 (SA) Part B 親筆簽署欄</div>
  <table>
    <tr><td class="lbl">三方 NDA 核對</td><td colspan="3">調香師：${perfumerName} × 品牌方：${brandName || "待填"} × 安全評估人員 (SA)：${saName || "待填"}（NDA: ${ndaRefNo}）</td></tr>
    <tr><td class="lbl">SA 姓名與訓練證號</td><td class="blank">${saName || "（SA 姓名／54小時訓練證號）"}</td><td class="lbl">SA 親筆簽名及日期</td><td class="blank">簽名：________________　日期：____年__月__日</td></tr>
  </table>
</body>
</html>`);
  win.document.close();
}
