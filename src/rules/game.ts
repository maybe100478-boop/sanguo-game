import { OFFICERS, type OfficerData, type OfficerStats } from "../data/officers";
import { DEV, DEV_COST, DRAFT, HARVEST, INCOME, REWARD, START, UPKEEP } from "../data/rules";
import { FACTIONS, PLAYER, type CityStats, type FactionId } from "../data/scenario";
import { cityById, neighbors, newWorld, type City, type World } from "./world";

// 2단계: 장수, 내정 명령, 한 달 턴과 정산. 화면과 떼어 두어 시험할 수 있다.

export type DevKey = "farm" | "trade" | "order" | "wall";
/** 명령: 내정 4가지, 징병, 이동(어느 도시로), 쉬기 */
export type Order = { kind: DevKey | "draft" | "rest" } | { kind: "move"; to: string };
export type OrderKind = Order["kind"];

export type Officer = Omit<OfficerData, "why" | "stats"> & { stats: OfficerStats; order: Order };
export type GameState = World & { year: number; month: number; officers: Officer[] };

export const DEV_KEYS: DevKey[] = ["farm", "trade", "order", "wall"];
export const ORDER_NAMES: Record<OrderKind, string> = {
  farm: "농업", trade: "상업", order: "치안", wall: "성벽", draft: "징병", move: "이동", rest: "쉬기"
};

/** 명령마다 쓰는 능력치. 성벽은 통솔과 정치, 치안은 정치와 매력의 평균 */
export function aptitude(s: OfficerStats, kind: OrderKind): number {
  switch (kind) {
    case "farm": case "trade": return s.pol;
    case "order": return (s.pol + s.cha) / 2;
    case "wall": return (s.pol + s.lead) / 2;
    case "draft": return s.lead;
    default: return 0;
  }
}

/** 이 장수가 이 도시에서 이 내정을 하면 얼마나 오르는지 (미리 보기와 실제 계산에 같이 쓴다) */
export function devGain(s: OfficerStats, kind: DevKey, value: number): number {
  if (value >= 100) return 0;
  return Math.min(100 - value, Math.max(DEV.min, Math.round(aptitude(s, kind) / DEV.divisor * (1 - value / DEV.cap))));
}

/** 징병으로 모이는 병력과 드는 금 */
export function draftAmount(s: OfficerStats): { troops: number; gold: number } {
  const troops = DRAFT.base + s.lead * DRAFT.perLead;
  return { troops, gold: Math.ceil(troops / DRAFT.perGold) };
}

export function monthlyIncome(c: CityStats): number {
  return Math.round(c.trade * INCOME.perTrade * (INCOME.orderBase + c.order / INCOME.orderDivisor));
}

export const upkeep = (troops: number) => Math.ceil(troops / UPKEEP.perFood);

/* ---------- 새 판 ---------- */

export function newGame(): GameState {
  const state: GameState = {
    ...newWorld(), year: START.year, month: START.month,
    officers: OFFICERS.map(({ why: _why, ...o }) => ({ ...o, stats: { ...o.stats }, order: { kind: "rest" } }))
  };
  // 처음 명령은 모두 추천대로 넣어 둔다 → 바로 턴 종료를 눌러도 된다
  for (const f of FACTIONS) recommend(state, f.id);
  return state;
}

export const officersIn = (state: GameState, cityId: string) => state.officers.filter(o => o.city === cityId);
export const officerById = (state: GameState, id: string) => state.officers.find(o => o.id === id);

/** 장수가 갈 수 있는 도시: 길로 이어진 같은 세력 도시 */
export function moveTargets(state: GameState, officer: Officer): City[] {
  return neighbors(state, officer.city).filter(c => c.owner === officer.faction);
}

/* ---------- 추천 ---------- */

/**
 * 도시마다 능력치에 맞는 명령을 고른다.
 * - 병력이 적고 금이 넉넉하면 통솔 높은 장수가 징병
 * - 나머지는 "능력치 × 남은 여유"가 큰 내정. 같은 내정을 여러 명이 하면 점수를 깎아 고루 나눈다
 * - 금이 모자라면 쉬기
 */
export function recommend(state: GameState, faction: FactionId) {
  for (const city of state.cities.filter(c => c.owner === faction)) {
    const team = officersIn(state, city.id).filter(o => o.faction === faction).sort((a, b) => b.stats.pol - a.stats.pol);
    let gold = city.stats.gold;
    const picked: Record<string, number> = {};
    // 지키기에 넉넉한 병력: 큰 도시일수록 많이. 그보다 적으면 징병을 먼저 생각한다
    const wantTroops = 2000 + team.length * 600;
    const drafter = city.stats.troops < wantTroops ? [...team].sort((a, b) => b.stats.lead - a.stats.lead)[0] : undefined;
    for (const officer of team) {
      if (officer === drafter && gold >= draftAmount(officer.stats).gold + DEV_COST) {
        officer.order = { kind: "draft" };
        gold -= draftAmount(officer.stats).gold;
        continue;
      }
      if (gold < DEV_COST) { officer.order = { kind: "rest" }; continue; }
      let best: DevKey | null = null, bestScore = 0;
      for (const key of DEV_KEYS) {
        const score = devGain(officer.stats, key, city.stats[key]) * (key === "wall" ? 0.8 : 1) / (1 + (picked[key] ?? 0) * 0.6);
        if (score > bestScore) { bestScore = score; best = key; }
      }
      officer.order = best ? { kind: best } : { kind: "rest" };
      if (best) { picked[best] = (picked[best] ?? 0) + 1; gold -= DEV_COST; }
    }
  }
}

/* ---------- 바로 처리하는 일 ---------- */

/** 포상: 장수가 있는 도시의 금으로 충성을 올린다. 할 수 없으면 이유를 돌려준다 */
export function reward(state: GameState, officerId: string): string | null {
  const officer = officerById(state, officerId), city = officer && cityById(state, officer.city);
  if (!officer || !city) return "장수를 찾을 수 없어요";
  if (officer.lord || officer.loyalty >= 100) return "이미 충성이 가득해요";
  if (city.stats.gold < REWARD.cost) return `금이 ${REWARD.cost} 필요해요`;
  city.stats.gold -= REWARD.cost;
  officer.loyalty = Math.min(100, officer.loyalty + REWARD.loyalty);
  return null;
}

/* ---------- 한 달 정산 ---------- */

export type CityReport = {
  city: string;
  gains: Partial<Record<DevKey | "troops" | "gold" | "food", number>>;
  notes: string[];
};
export type TurnReport = {
  year: number;
  month: number;
  harvest: boolean;
  /** 내 도시마다 무엇이 바뀌었는지 */
  cities: CityReport[];
  /** 다른 세력의 변화 (도시 수, 병력 합) */
  others: { faction: FactionId; troops: number }[];
};

const add = (r: CityReport, key: keyof CityReport["gains"], n: number) => { if (n) r.gains[key] = (r.gains[key] ?? 0) + n; };

/**
 * 한 달을 넘긴다: 명령 실행 → 수입·수확 → 군량 소비 → 다음 달.
 * 다른 세력은 매달 추천 명령으로 내정한다. 결과 요약을 돌려준다.
 */
export function endTurn(state: GameState): TurnReport {
  for (const f of FACTIONS) if (f.id !== PLAYER) recommend(state, f.id);
  const troopsBefore = new Map(FACTIONS.map(f => [f.id, troopsOf(state, f.id)]));
  const reports = new Map<string, CityReport>(state.cities.map(c => [c.id, { city: c.id, gains: {}, notes: [] }]));
  const harvest = (HARVEST.months as readonly number[]).includes(state.month);

  // 1) 명령 실행 (도시 금이 모자라면 그 명령은 건너뛴다)
  for (const officer of state.officers) {
    const city = cityById(state, officer.city);
    if (!city || city.owner !== officer.faction) continue;
    const r = reports.get(city.id)!, { kind } = officer.order;
    if (kind === "farm" || kind === "trade" || kind === "order" || kind === "wall") {
      if (city.stats.gold < DEV_COST) { r.notes.push(`${officer.name}: 금이 모자라 ${ORDER_NAMES[kind]}을 못 했어요`); continue; }
      const gain = devGain(officer.stats, kind, city.stats[kind]);
      city.stats.gold -= DEV_COST;
      city.stats[kind] += gain;
      add(r, kind, gain);
      add(r, "gold", -DEV_COST);
    } else if (kind === "draft") {
      const { troops, gold } = draftAmount(officer.stats);
      if (city.stats.gold < gold) { r.notes.push(`${officer.name}: 금이 모자라 징병을 못 했어요`); continue; }
      city.stats.gold -= gold;
      city.stats.troops += troops;
      const loss = Math.min(city.stats.order, DRAFT.orderLoss);
      city.stats.order -= loss;
      add(r, "troops", troops);
      add(r, "gold", -gold);
      add(r, "order", -loss);
    } else if (officer.order.kind === "move") {
      const to = cityById(state, officer.order.to);
      if (!to || to.owner !== officer.faction || !neighbors(state, city.id).includes(to)) { officer.order = { kind: "rest" }; continue; }
      officer.city = to.id;
      r.notes.push(`${officer.name}: ${to.name}(으)로 옮겼어요`);
      officer.order = { kind: "rest" }; // 새 도시에서 할 일은 아래에서 추천으로 정한다
    }
  }

  // 2) 수입과 수확, 3) 군량 소비
  for (const city of state.cities) {
    const r = reports.get(city.id)!, s = city.stats;
    if (city.owner) {
      const income = monthlyIncome(s);
      s.gold += income;
      add(r, "gold", income);
    }
    if (harvest) {
      s.food += s.farm * HARVEST.food;
      add(r, "food", s.farm * HARVEST.food);
      if (city.owner) { s.gold += s.farm * HARVEST.gold; add(r, "gold", s.farm * HARVEST.gold); }
    }
    const eat = upkeep(s.troops);
    if (s.food >= eat) { s.food -= eat; add(r, "food", -eat); }
    else {
      add(r, "food", -s.food);
      s.food = 0;
      const lost = Math.ceil(s.troops * UPKEEP.hungerLoss);
      s.troops -= lost;
      add(r, "troops", -lost);
      r.notes.push(`군량이 떨어져 병사 ${lost}명이 흩어졌어요`);
    }
  }

  // 옮긴 장수는 새 도시에서 추천 명령을 받는다 (플레이어 장수도 마찬가지: 쉬기로 남지 않게)
  for (const officer of state.officers) if (officer.order.kind === "rest" && officer.faction === PLAYER) suggestOne(state, officer);

  state.month = state.month === 12 ? 1 : state.month + 1;
  if (state.month === 1) state.year++;
  return {
    year: state.year, month: state.month, harvest,
    cities: state.cities.filter(c => c.owner === PLAYER).map(c => reports.get(c.id)!),
    others: FACTIONS.filter(f => f.id !== PLAYER).map(f => ({ faction: f.id, troops: troopsOf(state, f.id) - troopsBefore.get(f.id)! }))
  };
}

/** 장수 한 명에게만 추천 명령을 넣는다. 다른 장수들의 명령은 플레이어가 정한 그대로 둔다 */
export function suggestOne(state: GameState, officer: Officer) {
  const saved = state.officers.map(o => o.order);
  recommend(state, officer.faction);
  const chosen = officer.order;
  state.officers.forEach((o, i) => { o.order = saved[i]; });
  officer.order = chosen;
}

export const troopsOf = (state: GameState, faction: FactionId) =>
  state.cities.filter(c => c.owner === faction).reduce((sum, c) => sum + c.stats.troops, 0);

/** 세력 순위 (기획서 7장): 도시 수 → 장수 수 → 총 병력 */
export function ranking(state: GameState) {
  return FACTIONS.map(f => ({
    id: f.id,
    cities: state.cities.filter(c => c.owner === f.id).length,
    officers: state.officers.filter(o => o.faction === f.id).length,
    troops: troopsOf(state, f.id)
  })).sort((a, b) => b.cities - a.cities || b.officers - a.officers || b.troops - a.troops);
}
