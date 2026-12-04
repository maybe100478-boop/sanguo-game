import { describe, expect, it } from "vitest";
import { OFFICERS } from "../src/data/officers";
import { DEV_COST, HARVEST, REWARD } from "../src/data/rules";
import { CITIES, FACTIONS, PLAYER } from "../src/data/scenario";
import { devGain, draftAmount, endTurn, moveTargets, newGame, officerById, officersIn, ranking, recommend, reward, suggestOne, upkeep } from "../src/rules/game";
import { clearSave, loadGame, SAVE_KEY, saveGame } from "../src/rules/save";
import { cityById } from "../src/rules/world";

function memory() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k), data };
}

describe("장수 데이터", () => {
  it("장수 30명, 세력 3개 모두 있고 이름과 번호가 겹치지 않는다", () => {
    expect(OFFICERS).toHaveLength(30);
    expect(new Set(OFFICERS.map(o => o.id)).size).toBe(30);
    expect(new Set(OFFICERS.map(o => o.name)).size).toBe(30);
    for (const f of FACTIONS) expect(OFFICERS.some(o => o.faction === f.id)).toBe(true);
  });

  it("세력마다 군주가 한 명이고, 그 세력의 본거지에 있다", () => {
    for (const f of FACTIONS) {
      const lords = OFFICERS.filter(o => o.faction === f.id && o.lord);
      expect(lords.map(o => o.name)).toEqual([f.name]);
      expect(lords[0].loyalty).toBe(100);
    }
  });

  it("장수는 자기 세력 도시에서 시작하고, 세력의 모든 도시에 한 명 이상 있다", () => {
    for (const o of OFFICERS) expect(CITIES.find(c => c.id === o.city)?.owner, o.name).toBe(o.faction);
    for (const c of CITIES.filter(c => c.owner)) expect(OFFICERS.some(o => o.city === c.id), c.name).toBe(true);
  });

  it("능력치와 충성은 0~100이고, 정한 이유가 모두 적혀 있다", () => {
    for (const o of OFFICERS) {
      for (const v of [...Object.values(o.stats), o.loyalty]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(100);
      }
      expect(o.why.length, o.name).toBeGreaterThan(8);
    }
  });
});

describe("내정 명령", () => {
  it("정치가 높을수록 더 오르고, 이미 높은 수치는 덜 오른다", () => {
    const smart = OFFICERS.find(o => o.id === "mizhu")!.stats, brave = OFFICERS.find(o => o.id === "zhangfei")!.stats;
    expect(devGain(smart, "farm", 40)).toBeGreaterThan(devGain(brave, "farm", 40));
    expect(devGain(smart, "farm", 90)).toBeLessThan(devGain(smart, "farm", 40));
    expect(devGain(brave, "farm", 40)).toBeGreaterThanOrEqual(1);
    expect(devGain(smart, "farm", 100)).toBe(0);
    expect(devGain(smart, "farm", 99)).toBe(1);
  });

  it("처음부터 모든 장수에게 명령이 들어 있다 (바로 턴 종료 가능)", () => {
    const state = newGame();
    for (const o of state.officers) expect(o.order.kind, o.name).not.toBe("move");
    expect(officersIn(state, "xinye").every(o => o.order.kind !== "rest")).toBe(true);
  });

  it("턴을 넘기면 명령대로 수치가 오르고 금을 쓴다", () => {
    const state = newGame(), xinye = cityById(state, "xinye")!, before = { ...xinye.stats };
    for (const o of officersIn(state, "xinye")) o.order = { kind: "rest" };
    officerById(state, "mizhu")!.order = { kind: "farm" };
    const gain = devGain(officerById(state, "mizhu")!.stats, "farm", before.farm);
    const report = endTurn(state);
    expect(xinye.stats.farm).toBe(before.farm + gain);
    const r = report.cities.find(c => c.city === "xinye")!;
    expect(r.gains.farm).toBe(gain);
    expect(r.gains.gold).toBe(-DEV_COST + (xinye.stats.gold - before.gold + DEV_COST));
  });

  it("금이 모자라면 명령을 건너뛰고 이유를 알려준다", () => {
    const state = newGame(), xinye = cityById(state, "xinye")!;
    xinye.stats.gold = 10;
    for (const o of officersIn(state, "xinye")) o.order = { kind: "trade" };
    const before = xinye.stats.trade;
    const report = endTurn(state);
    expect(xinye.stats.trade).toBe(before);
    expect(report.cities[0].notes.some(n => n.includes("금이 모자라"))).toBe(true);
  });

  it("징병은 병력을 늘리고 금과 치안을 쓴다", () => {
    const state = newGame(), xinye = cityById(state, "xinye")!;
    xinye.stats.gold = 2000;
    for (const o of officersIn(state, "xinye")) o.order = { kind: "rest" };
    const guanyu = officerById(state, "guanyu")!;
    guanyu.order = { kind: "draft" };
    const { troops } = draftAmount(guanyu.stats), before = { ...xinye.stats };
    endTurn(state);
    expect(xinye.stats.troops).toBe(before.troops + troops - 0); // 1월은 수확이 없고, 군량은 충분
    expect(xinye.stats.order).toBeLessThan(before.order);
  });

  it("이동: 같은 세력의 이웃 도시로만, 다음 달에 옮겨 간다", () => {
    const state = newGame();
    const caimao = officerById(state, "caimao")!;
    expect(moveTargets(state, caimao).map(c => c.name).sort()).toEqual(["강릉", "강하", "번성"]);
    expect(moveTargets(state, officerById(state, "guanyu")!)).toEqual([]); // 유비는 도시가 하나뿐
  });

  it("플레이어 장수가 옮기면 새 도시에서 추천 명령을 받고, 다른 장수 명령은 그대로", () => {
    const state = newGame();
    // 시험을 위해 번성을 유비 도시로 바꾼다
    cityById(state, "fancheng")!.owner = PLAYER;
    const zhaoyun = officerById(state, "zhaoyun")!, guanyu = officerById(state, "guanyu")!;
    zhaoyun.order = { kind: "move", to: "fancheng" };
    guanyu.order = { kind: "wall" };
    endTurn(state);
    expect(zhaoyun.city).toBe("fancheng");
    expect(zhaoyun.order.kind).not.toBe("move");
    expect(guanyu.order).toEqual({ kind: "wall" });
  });

  it("포상: 금을 쓰고 충성이 오르며, 군주나 충성 100은 안 된다", () => {
    const state = newGame(), xinye = cityById(state, "xinye")!, gold = xinye.stats.gold;
    const zhaoyun = officerById(state, "zhaoyun")!;
    expect(reward(state, "zhaoyun")).toBeNull();
    expect(zhaoyun.loyalty).toBe(Math.min(100, 95 + REWARD.loyalty));
    expect(xinye.stats.gold).toBe(gold - REWARD.cost);
    expect(reward(state, "liubei")).not.toBeNull();
    xinye.stats.gold = 0;
    expect(reward(state, "sunqian")).toContain("금이");
  });

  it("명령은 다음 달에도 그대로 남는다 (지난달 그대로)", () => {
    const state = newGame();
    officerById(state, "guanyu")!.order = { kind: "wall" };
    endTurn(state);
    endTurn(state);
    expect(officerById(state, "guanyu")!.order).toEqual({ kind: "wall" });
  });

  it("한 장수만 추천받아도 다른 장수 명령은 바뀌지 않는다", () => {
    const state = newGame();
    for (const o of officersIn(state, "xinye")) o.order = { kind: "wall" };
    const zhangfei = officerById(state, "zhangfei")!;
    suggestOne(state, officerById(state, "mizhu")!);
    expect(zhangfei.order).toEqual({ kind: "wall" });
  });
});

describe("정산", () => {
  it("3월과 9월에만 수확한다", () => {
    const state = newGame();
    const seen: number[] = [];
    for (let i = 0; i < 12; i++) { const r = endTurn(state); if (r.harvest) seen.push(state.month === 1 ? 12 : state.month - 1); }
    expect(seen).toEqual([...HARVEST.months]);
    expect(state.year).toBe(202);
  });

  it("병력은 매달 군량을 먹고, 군량이 없으면 병사가 흩어진다", () => {
    const state = newGame(), xinye = cityById(state, "xinye")!;
    expect(upkeep(3000)).toBe(75);
    xinye.stats.food = 0;
    const troops = xinye.stats.troops;
    const report = endTurn(state);
    expect(xinye.stats.troops).toBeLessThan(troops + 2000); // 징병이 있어도 흩어짐이 일어남
    expect(report.cities[0].notes.some(n => n.includes("흩어졌어요"))).toBe(true);
  });

  it("다른 세력도 스스로 내정한다", () => {
    const state = newGame(), xy = cityById(state, "xiangyang")!, before = xy.stats.farm + xy.stats.trade + xy.stats.order + xy.stats.wall;
    endTurn(state);
    expect(xy.stats.farm + xy.stats.trade + xy.stats.order + xy.stats.wall).toBeGreaterThan(before);
  });

  it("48턴을 추천대로만 돌려도 숫자가 망가지지 않는다", () => {
    const state = newGame();
    for (let i = 0; i < 48; i++) {
      recommend(state, PLAYER);
      endTurn(state);
      for (const c of state.cities) for (const v of Object.values(c.stats)) {
        expect(Number.isFinite(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
      }
      for (const c of state.cities) for (const k of ["farm", "trade", "order", "wall"] as const) expect(c.stats[k]).toBeLessThanOrEqual(100);
    }
    const xinye = cityById(state, "xinye")!.stats;
    console.log("48턴 뒤 신야:", xinye, "순위:", ranking(state).map(r => `${r.id} 병력${r.troops}`).join(", "));
  });
});

describe("저장", () => {
  it("저장한 그대로 이어서 한다", () => {
    const box = memory(), state = newGame();
    endTurn(state);
    expect(saveGame(box, state)).toBe(true);
    expect(loadGame(box)).toEqual(state);
  });

  it("망가진 저장은 읽지 않는다", () => {
    const box = memory();
    expect(loadGame(box)).toBeNull();
    const good = JSON.parse(JSON.stringify({ version: 1, state: newGame() }));
    const broken = [
      "{", "null", '{"version":2,"state":{}}',
      JSON.stringify({ ...good, state: { ...good.state, month: 13 } }),
      JSON.stringify({ ...good, state: { ...good.state, cities: good.state.cities.slice(1) } }),
      JSON.stringify({ ...good, state: { ...good.state, officers: [{ ...good.state.officers[0], order: { kind: "fly" } }] } })
    ];
    for (const b of broken) { box.data.set(SAVE_KEY, b); expect(loadGame(box), b.slice(0, 40)).toBeNull(); }
    clearSave(box);
    expect(box.data.has(SAVE_KEY)).toBe(false);
  });
});
