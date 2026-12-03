import { CITIES, FACTIONS, ROADS, type CityData, type FactionId } from "../data/scenario";

// 지도 위의 형세 계산. 화면과 떼어 두어 시험할 수 있게 한다.

export type City = CityData;
export type World = { cities: City[] };

/** 시나리오 데이터로 새 판을 만든다 (데이터 원본은 건드리지 않게 복사) */
export function newWorld(): World {
  return { cities: CITIES.map(c => ({ ...c, stats: { ...c.stats } })) };
}

export function cityById(world: World, id: string): City | undefined {
  return world.cities.find(c => c.id === id);
}

/** 길로 바로 이어진 이웃 도시 */
export function neighbors(world: World, id: string): City[] {
  return ROADS
    .filter(([a, b]) => a === id || b === id)
    .map(([a, b]) => cityById(world, a === id ? b : a)!)
    .filter(Boolean);
}

export type FactionSummary = { id: FactionId; cities: number; troops: number };

/**
 * 세력별 도시 수와 총 병력. 강한 순서로 정렬한다.
 * 순서 = 도시 수 → 같으면 총 병력 (기획서 7장의 세력 순위. 장수 수는 2단계에서 넣는다)
 */
export function factionSummary(world: World): FactionSummary[] {
  return FACTIONS
    .map(f => {
      const owned = world.cities.filter(c => c.owner === f.id);
      return { id: f.id, cities: owned.length, troops: owned.reduce((sum, c) => sum + c.stats.troops, 0) };
    })
    .sort((a, b) => b.cities - a.cities || b.troops - a.troops);
}

/** 병력을 짧게: 12000 → "1.2만", 3000 → "3천", 800 → "800" */
export function shortNumber(n: number): string {
  if (n >= 10000) return `${Math.round(n / 1000) / 10}만`;
  if (n >= 1000) return `${Math.round(n / 100) / 10}천`;
  return String(n);
}
