import { FACTIONS } from "../data/scenario";
import { OFFICERS } from "../data/officers";
import { CITIES } from "../data/scenario";
import { DEV_KEYS, type GameState, type Order } from "./game";

// 자동 저장 1칸. version 은 저장 형식 번호다. 형식이 바뀌면 숫자를 올리고 예전 저장을 옮긴다.
export const SAVE_KEY = "cheonha-save";
export const SAVE_VERSION = 1;

type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void };

export function saveGame(storage: Storage, state: GameState): boolean {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state }));
    return true;
  } catch {
    return false;
  }
}

const isNum = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const factionIds = new Set<string>(FACTIONS.map(f => f.id));
const cityIds = new Set(CITIES.map(c => c.id));
const officerIds = new Set(OFFICERS.map(o => o.id));

function goodOrder(order: unknown): order is Order {
  if (!order || typeof order !== "object") return false;
  const { kind, to } = order as { kind?: unknown; to?: unknown };
  if (kind === "move") return typeof to === "string" && cityIds.has(to);
  return kind === "draft" || kind === "rest" || DEV_KEYS.includes(kind as never);
}

/** 저장된 게임을 읽는다. 없거나 망가졌으면 null (그럴 땐 새로 시작) */
export function loadGame(storage: Storage): GameState | null {
  let raw: unknown;
  try { raw = JSON.parse(storage.getItem(SAVE_KEY) ?? "null"); } catch { return null; }
  if (!raw || typeof raw !== "object") return null;
  const { version, state } = raw as { version?: unknown; state?: GameState };
  if (version !== SAVE_VERSION || !state || typeof state !== "object") return null;
  if (!isNum(state.year) || !isNum(state.month) || state.month < 1 || state.month > 12) return null;
  if (!Array.isArray(state.cities) || state.cities.length !== CITIES.length) return null;
  for (const c of state.cities) {
    if (!c || !cityIds.has(c.id) || (c.owner !== null && !factionIds.has(c.owner))) return null;
    if (!c.stats || !["farm", "trade", "order", "wall", "gold", "food", "troops"].every(k => isNum((c.stats as Record<string, unknown>)[k]))) return null;
  }
  if (!Array.isArray(state.officers)) return null;
  for (const o of state.officers) {
    if (!o || !officerIds.has(o.id) || !factionIds.has(o.faction) || !cityIds.has(o.city) || !isNum(o.loyalty) || !goodOrder(o.order)) return null;
    if (!o.stats || !["lead", "war", "int", "pol", "cha"].every(k => isNum((o.stats as Record<string, unknown>)[k]))) return null;
  }
  return state;
}

export function clearSave(storage: Storage) {
  try { storage.removeItem(SAVE_KEY); } catch { /* 지울 수 없어도 괜찮다 */ }
}
