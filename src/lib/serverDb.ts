import { Pool } from "pg";
import crypto from "crypto";
import { MaterialKitOrder, PublishedGalaxyItem, WorkspaceState } from "@/types/formula";

let pool: Pool | null = null;

function getPool(): Pool | null {
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (!dbUrl) return null;
  if (!pool) {
    const normalizedUrl = dbUrl.startsWith("postgres://")
      ? "postgresql://" + dbUrl.slice("postgres://".length)
      : dbUrl;
    pool = new Pool({
      connectionString: normalizedUrl,
      ssl: { rejectUnauthorized: false },
    });
  }
  return pool;
}

export function hashPassword(password: string, salt?: string): string {
  const actualSalt = salt || crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.pbkdf2Sync(password, actualSalt, 100000, 32, "sha256").toString("hex");
  return `${actualSalt}$${derivedKey}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes("$")) return false;
  const [salt] = storedHash.split("$");
  return hashPassword(password, salt) === storedHash;
}

export function getDefaultWorkspace(): WorkspaceState {
  return {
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
}

export async function ensureTablesInitialized() {
  const db = getPool();
  if (!db) return;

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      username TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      email TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'perfumer',
      plan_tier TEXT NOT NULL DEFAULT 'Free',
      status TEXT NOT NULL DEFAULT 'Active',
      nda_accepted_at TEXT,
      created_at TEXT NOT NULL
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS workspaces (
      username TEXT PRIMARY KEY,
      workspace_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS published_galaxies (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      display_name TEXT NOT NULL,
      mod_name TEXT NOT NULL,
      mod_note TEXT,
      tier_id TEXT NOT NULL,
      family_json TEXT NOT NULL,
      notes_json TEXT NOT NULL,
      tenacity_score REAL NOT NULL,
      all_ifra_pass BOOLEAN NOT NULL DEFAULT TRUE,
      likes INTEGER NOT NULL DEFAULT 1,
      is_featured BOOLEAN NOT NULL DEFAULT FALSE,
      published_at TEXT NOT NULL
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS material_kit_orders (
      order_id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      display_name TEXT NOT NULL,
      mod_name TEXT NOT NULL,
      items_json TEXT NOT NULL,
      total_ntd REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending_Quote',
      created_at TEXT NOT NULL
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS user_telemetry_events (
      id SERIAL PRIMARY KEY,
      username TEXT,
      device_type TEXT,
      city_label TEXT,
      temp_c REAL,
      humidity_pct REAL,
      event_type TEXT NOT NULL,
      payload_json TEXT,
      created_at TEXT NOT NULL
    )
  `);

  const adminPwd = process.env.APP_PASSWORD || "nanmen2026";
  const nowStr = new Date().toISOString().slice(0, 19).replace("T", " ");
  await db.query(
    `INSERT INTO users (username, display_name, email, password_hash, role, plan_tier, status, nda_accepted_at, created_at)
     VALUES ($1, $2, $3, $4, 'admin', 'Enterprise', 'Active', $5, $5)
     ON CONFLICT (username) DO NOTHING`,
    ["admin", "Nanmen Lab Admin", "admin@nanmenscent.com", hashPassword(adminPwd), nowStr]
  );
}

export async function authenticateUser(username: string, password: string) {
  const cleanUser = username.trim().toLowerCase();
  const adminSecret = process.env.APP_PASSWORD || "nanmen2026";
  const db = getPool();

  if (!db) {
    return {
      user: {
        username: cleanUser || "perfumer_local",
        display_name: cleanUser || "Independent Perfumer",
        email: "",
        role: cleanUser === "admin" ? "admin" : "perfumer",
        plan_tier: cleanUser === "admin" ? "Enterprise" : "Free",
        status: "Active",
      },
      workspace: getDefaultWorkspace(),
      cloudSynced: false,
    };
  }

  await ensureTablesInitialized();
  const res = await db.query("SELECT * FROM users WHERE username = $1", [cleanUser]);
  if (res.rows.length === 0) throw new Error("找不到此帳號 / Account not found.");

  const userRow = res.rows[0];
  if (userRow.status !== "Active") throw new Error("此帳號已暫停使用 / Account suspended.");

  const isAdminDirect = cleanUser === "admin" && password === adminSecret;
  if (!isAdminDirect && !verifyPassword(password, userRow.password_hash)) {
    throw new Error("密碼錯誤 / Incorrect password.");
  }

  const wsRes = await db.query("SELECT workspace_json FROM workspaces WHERE username = $1", [cleanUser]);
  let workspace = getDefaultWorkspace();
  if (wsRes.rows.length > 0) {
    try {
      workspace = { ...workspace, ...JSON.parse(wsRes.rows[0].workspace_json) };
    } catch {}
  } else {
    const nowStr = new Date().toISOString().slice(0, 19).replace("T", " ");
    await db.query("INSERT INTO workspaces (username, workspace_json, updated_at) VALUES ($1, $2, $3)", [
      cleanUser,
      JSON.stringify(workspace),
      nowStr,
    ]);
  }

  delete userRow.password_hash;
  return { user: userRow, workspace, cloudSynced: true };
}

export async function registerPerfumer(username: string, displayName: string, email: string, password: string) {
  const cleanUser = username.trim().toLowerCase();
  if (cleanUser.length < 3) throw new Error("帳號長度至少需 3 個字元");
  if (password.length < 4) throw new Error("密碼長度至少需 4 個字元");
  if (cleanUser === "admin") throw new Error("此帳號名稱為系統保留字");

  const db = getPool();
  if (!db) return authenticateUser(cleanUser, password);

  await ensureTablesInitialized();
  const exists = await db.query("SELECT username FROM users WHERE username = $1", [cleanUser]);
  if (exists.rows.length > 0) throw new Error("此帳號已被註冊");

  const nowStr = new Date().toISOString().slice(0, 19).replace("T", " ");
  const defaultWs = getDefaultWorkspace();

  await db.query(
    `INSERT INTO users (username, display_name, email, password_hash, role, plan_tier, status, nda_accepted_at, created_at)
     VALUES ($1, $2, $3, $4, 'perfumer', 'Free', 'Active', $5, $5)`,
    [cleanUser, displayName.trim() || cleanUser, email.trim(), hashPassword(password), nowStr]
  );
  await db.query("INSERT INTO workspaces (username, workspace_json, updated_at) VALUES ($1, $2, $3)", [
    cleanUser,
    JSON.stringify(defaultWs),
    nowStr,
  ]);

  return authenticateUser(cleanUser, password);
}

export async function saveUserWorkspace(username: string, workspaceData: unknown) {
  const cleanUser = username.trim().toLowerCase();
  if (!cleanUser || cleanUser === "guest_perfumer") return { cloudSynced: false };
  const db = getPool();
  if (!db) return { cloudSynced: false };

  await ensureTablesInitialized();
  const nowStr = new Date().toISOString().slice(0, 19).replace("T", " ");
  await db.query(
    `INSERT INTO workspaces (username, workspace_json, updated_at)
     VALUES ($1, $2, $3)
     ON CONFLICT (username) DO UPDATE SET workspace_json = EXCLUDED.workspace_json, updated_at = EXCLUDED.updated_at`,
    [cleanUser, JSON.stringify(workspaceData), nowStr]
  );
  return { cloudSynced: true, updatedAt: nowStr };
}

const SEED_GALAXIES: PublishedGalaxyItem[] = [
  {
    id: "GAL-SEED-01",
    username: "nanmen_atelier",
    display_name: "Nanmen Atelier",
    mod_name: "檜木霧雨 · Hinoki Mist No.04",
    mod_note: "清晨阿里山雲海與冷冽紅檜樹脂交織",
    tier_id: "EdP_15",
    family_pct: { Woody: 62, Citrus: 22, Spicy: 16 },
    notes_pct: { Top: 22, Mid: 28, Base: 50 },
    tenacity_score: 78.4,
    all_ifra_pass: true,
    likes: 42,
    is_featured: true,
    published_at: "2026-12-01 14:20:00",
  },
  {
    id: "GAL-SEED-02",
    username: "claire_scent",
    display_name: "Claire Scent Lab",
    mod_name: "絲絨鳶尾與白麝 · Velvet Orris",
    mod_note: "陽光曬暖的亞麻布與鳶尾根粉質木質",
    tier_id: "EdP_18",
    family_pct: { Floral: 48, Sweet: 34, Woody: 18 },
    notes_pct: { Top: 14, Mid: 46, Base: 40 },
    tenacity_score: 82.1,
    all_ifra_pass: true,
    likes: 31,
    is_featured: true,
    published_at: "2026-12-04 09:45:00",
  },
  {
    id: "GAL-SEED-03",
    username: "kuro_botanical",
    display_name: "Kuro Botanical",
    mod_name: "煙燻岩蘭與黑胡椒 · Smoked Vetiver",
    mod_note: "暴雨前夕的乾燥根系與礦物龍涎",
    tier_id: "Extrait_25",
    family_pct: { Woody: 55, Spicy: 30, Citrus: 15 },
    notes_pct: { Top: 18, Mid: 22, Base: 60 },
    tenacity_score: 89.5,
    all_ifra_pass: true,
    likes: 27,
    is_featured: false,
    published_at: "2026-12-08 19:10:00",
  },
];

export async function listPublishedGalaxies(): Promise<PublishedGalaxyItem[]> {
  const db = getPool();
  if (!db) return SEED_GALAXIES;
  await ensureTablesInitialized();
  const res = await db.query("SELECT * FROM published_galaxies ORDER BY is_featured DESC, published_at DESC LIMIT 40");
  if (res.rows.length === 0) return SEED_GALAXIES;
  return res.rows.map((r) => ({
    id: r.id,
    username: r.username,
    display_name: r.display_name,
    mod_name: r.mod_name,
    mod_note: r.mod_note || "",
    tier_id: r.tier_id,
    family_pct: JSON.parse(r.family_json || "{}"),
    notes_pct: JSON.parse(r.notes_json || '{"Top":30,"Mid":40,"Base":30}'),
    tenacity_score: Number(r.tenacity_score || 70),
    all_ifra_pass: Boolean(r.all_ifra_pass),
    likes: Number(r.likes || 1),
    is_featured: Boolean(r.is_featured),
    published_at: r.published_at,
  }));
}

export async function publishGalaxyItem(item: Omit<PublishedGalaxyItem, "id" | "likes" | "is_featured" | "published_at">) {
  const id = `GAL-${Date.now().toString(36).toUpperCase()}`;
  const nowStr = new Date().toISOString().slice(0, 19).replace("T", " ");
  const db = getPool();
  if (db) {
    await ensureTablesInitialized();
    await db.query(
      `INSERT INTO published_galaxies (id, username, display_name, mod_name, mod_note, tier_id, family_json, notes_json, tenacity_score, all_ifra_pass, likes, is_featured, published_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,1,FALSE,$11)`,
      [
        id,
        item.username,
        item.display_name,
        item.mod_name,
        item.mod_note,
        item.tier_id,
        JSON.stringify(item.family_pct),
        JSON.stringify(item.notes_pct),
        item.tenacity_score,
        item.all_ifra_pass,
        nowStr,
      ]
    );
  }
  return { ...item, id, likes: 1, is_featured: false, published_at: nowStr };
}

export async function createMaterialOrder(order: Omit<MaterialKitOrder, "order_id" | "status" | "created_at">) {
  const orderId = `ORD-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${Math.floor(100 + Math.random() * 900)}`;
  const nowStr = new Date().toISOString().slice(0, 19).replace("T", " ");
  const db = getPool();
  if (db) {
    await ensureTablesInitialized();
    await db.query(
      `INSERT INTO material_kit_orders (order_id, username, display_name, mod_name, items_json, total_ntd, status, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,'Pending_Quote',$7)`,
      [orderId, order.username, order.display_name, order.mod_name, JSON.stringify(order.items), order.total_ntd, nowStr]
    );
  }
  return { ...order, order_id: orderId, status: "Pending_Quote" as const, created_at: nowStr };
}

export async function recordTelemetryEvent(evt: {
  username?: string;
  device_type?: string;
  city_label?: string;
  temp_c?: number;
  humidity_pct?: number;
  event_type: string;
  payload?: unknown;
}) {
  const db = getPool();
  if (!db) return;
  try {
    await ensureTablesInitialized();
    const nowStr = new Date().toISOString().slice(0, 19).replace("T", " ");
    await db.query(
      `INSERT INTO user_telemetry_events (username, device_type, city_label, temp_c, humidity_pct, event_type, payload_json, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        evt.username || "guest",
        evt.device_type || "unknown",
        evt.city_label || "",
        evt.temp_c ?? null,
        evt.humidity_pct ?? null,
        evt.event_type,
        JSON.stringify(evt.payload || {}),
        nowStr,
      ]
    );
  } catch {}
}

export async function getAdminOverviewData() {
  const db = getPool();
  if (!db) {
    return {
      cloudConnected: false,
      users: [],
      orders: [],
      galaxies: SEED_GALAXIES,
      telemetry: [],
    };
  }
  await ensureTablesInitialized();
  const [uRes, oRes, gRes, tRes] = await Promise.all([
    db.query("SELECT username, display_name, email, role, plan_tier, status, created_at FROM users ORDER BY created_at DESC"),
    db.query("SELECT * FROM material_kit_orders ORDER BY created_at DESC LIMIT 50"),
    db.query("SELECT * FROM published_galaxies ORDER BY published_at DESC LIMIT 50"),
    db.query("SELECT * FROM user_telemetry_events ORDER BY id DESC LIMIT 60"),
  ]);

  return {
    cloudConnected: true,
    users: uRes.rows,
    orders: oRes.rows.map((o) => ({ ...o, items: JSON.parse(o.items_json || "[]") })),
    galaxies: gRes.rows.map((g) => ({
      ...g,
      family_pct: JSON.parse(g.family_json || "{}"),
      notes_pct: JSON.parse(g.notes_json || "{}"),
    })),
    telemetry: tRes.rows,
  };
}

export async function adminMutateAction(action: string, targetId: string, value: string) {
  const db = getPool();
  if (!db) return { ok: false, error: "No database configured" };
  await ensureTablesInitialized();

  if (action === "UPDATE_USER_TIER") {
    await db.query("UPDATE users SET plan_tier = $1 WHERE username = $2", [value, targetId]);
  } else if (action === "UPDATE_ORDER_STATUS") {
    await db.query("UPDATE material_kit_orders SET status = $1 WHERE order_id = $2", [value, targetId]);
  } else if (action === "TOGGLE_GALAXY_FEATURED") {
    await db.query("UPDATE published_galaxies SET is_featured = NOT is_featured WHERE id = $1", [targetId]);
  } else if (action === "DELETE_GALAXY") {
    await db.query("DELETE FROM published_galaxies WHERE id = $1", [targetId]);
  }
  return { ok: true };
}
