import { describe, expect, it } from "vitest";
import { CITIES, FACTIONS, PLAYER, ROADS } from "../src/data/scenario";
import { LAYOUT } from "../src/data/artSpec";
import { factionSummary, neighbors, newWorld, shortNumber } from "../src/rules/world";

describe("시나리오 데이터", () => {
  it("도시 8개, 이름과 번호가 겹치지 않는다", () => {
    expect(CITIES).toHaveLength(8);
    expect(new Set(CITIES.map(c => c.id)).size).toBe(8);
    expect(new Set(CITIES.map(c => c.name)).size).toBe(8);
  });

  it("도시가 모두 지도 영역 안에 있다 (이름표 자리까지)", () => {
    for (const c of CITIES) {
      expect(c.x).toBeGreaterThanOrEqual(30);
      expect(c.x).toBeLessThanOrEqual(LAYOUT.map.width - 30);
      expect(c.y).toBeGreaterThanOrEqual(30);
      expect(c.y).toBeLessThanOrEqual(LAYOUT.map.height - 50);
    }
  });

  it("도시끼리 너무 붙어 있지 않다 (손가락으로 따로 누를 수 있게)", () => {
    for (const a of CITIES) for (const b of CITIES) {
      if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(70);
    }
  });

  it("길은 있는 도시끼리만 잇고, 같은 길이 두 번 나오지 않는다", () => {
    const ids = new Set(CITIES.map(c => c.id));
    const seen = new Set<string>();
    for (const [a, b] of ROADS) {
      expect(ids.has(a) && ids.has(b) && a !== b).toBe(true);
      const key = [a, b].sort().join("-");
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });

  it("어느 도시에서든 길을 따라 모든 도시에 갈 수 있다", () => {
    const world = newWorld(), reached = new Set(["xinye"]), queue = ["xinye"];
    while (queue.length) for (const n of neighbors(world, queue.shift()!)) {
      if (!reached.has(n.id)) { reached.add(n.id); queue.push(n.id); }
    }
    expect(reached.size).toBe(CITIES.length);
  });

  it("세 세력 모두 도시를 하나 이상 갖고 시작하고, 내 세력은 신야", () => {
    for (const f of FACTIONS) expect(CITIES.some(c => c.owner === f.id)).toBe(true);
    expect(CITIES.find(c => c.owner === PLAYER)?.name).toBe("신야");
  });

  it("내정 수치는 0~100", () => {
    for (const { stats } of CITIES) for (const v of [stats.farm, stats.trade, stats.order, stats.wall]) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  });
});

describe("형세", () => {
  it("신야의 이웃은 완과 번성", () => {
    expect(neighbors(newWorld(), "xinye").map(c => c.name).sort()).toEqual(["번성", "완"]);
  });

  it("세력 순위: 도시 수 → 총 병력", () => {
    const summary = factionSummary(newWorld());
    expect(summary.map(s => s.id)).toEqual(["liubiao", "caocao", "liubei"]);
    expect(summary[0]).toEqual({ id: "liubiao", cities: 4, troops: 30000 });
  });

  it("새 판은 데이터 원본을 바꾸지 않는다", () => {
    const world = newWorld();
    world.cities[0].stats.troops = 1;
    world.cities[0].owner = null;
    expect(CITIES[0].stats.troops).toBe(12000);
    expect(CITIES[0].owner).toBe("caocao");
  });

  it("병력 짧게 쓰기", () => {
    expect(shortNumber(12000)).toBe("1.2만");
    expect(shortNumber(15000)).toBe("1.5만");
    expect(shortNumber(3000)).toBe("3천");
    expect(shortNumber(800)).toBe("800");
  });
});
