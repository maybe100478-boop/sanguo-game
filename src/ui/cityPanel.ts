import { DEV_COST, REWARD } from "../data/rules";
import { FACTIONS, NO_OWNER_COLOR, PLAYER, type FactionId } from "../data/scenario";
import {
  DEV_KEYS, devGain, draftAmount, monthlyIncome, moveTargets, officersIn, ORDER_NAMES, upkeep,
  type GameState, type Officer, type Order, type TurnReport
} from "../rules/game";
import { cityById, neighbors, shortNumber } from "../rules/world";

// 2단계 도시 창: 내정 수치, 금·군량·병력, 장수 카드와 명령 고르기, 지난달 결과 띠.
// 빠른 진행: 장수 카드 누르기 → 명령 누르기 = 2번. 명령을 고르면 카드가 바로 닫힌다.

export type CityHandlers = {
  order(officerId: string, order: Order): void;
  reward(officerId: string): void;
};

const panel = () => document.getElementById("panel")!;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const faction = (id: FactionId | null) => FACTIONS.find(f => f.id === id);
const ownerColor = (id: FactionId | null) => faction(id)?.color ?? NO_OWNER_COLOR;
const comma = (n: number) => n.toLocaleString("ko-KR");
const signed = (n: number) => (n > 0 ? "+" : "") + comma(n);

function dot(color: string) {
  const d = el("i", "dot");
  d.style.background = color;
  return d;
}

const STAT_NAMES = [["lead", "통"], ["war", "무"], ["int", "지"], ["pol", "정"], ["cha", "매"]] as const;
const GAIN_NAMES: Record<string, string> = { farm: "농업", trade: "상업", order: "치안", wall: "성벽", troops: "병력", gold: "금", food: "군량" };

/** 지난달 결과 한 줄 띠 (중요한 일은 색을 달리해서 눈에 띄게) */
function reportBand(state: GameState, report: TurnReport, cityId: string) {
  const band = el("div", "report");
  band.append(el("b", undefined, `${report.year}년 ${report.month}월${report.harvest ? " · 수확!" : ""}`));
  const mine = report.cities.find(c => c.city === cityId);
  if (mine) {
    const parts = Object.entries(mine.gains).filter(([, n]) => n).map(([k, n]) => `${GAIN_NAMES[k]} ${signed(n!)}`);
    band.append(el("span", undefined, parts.join(" · ") || "변화 없음"));
    for (const note of mine.notes) band.append(el("span", "warn", note));
  }
  const others = report.others.filter(o => o.troops).map(o => `${faction(o.faction)!.name} 병력 ${signed(o.troops)}`);
  if (others.length) band.append(el("span", "quiet", others.join(" · ")));
  // 다른 내 도시 소식은 짧게
  for (const r of report.cities) if (r.city !== cityId && r.notes.length) band.append(el("span", "warn", `${cityById(state, r.city)!.name}: ${r.notes.join(", ")}`));
  return band;
}

/** 장수 카드 하나. 내 장수면 누를 수 있고, 펼치면 명령 버튼이 나온다 */
function officerCard(state: GameState, officer: Officer, open: boolean, handlers: CityHandlers | null, toggle: () => void) {
  const mine = handlers !== null;
  const card = el(mine ? "button" : "div", "officer" + (open ? " open" : ""));
  card.style.setProperty("--faction", ownerColor(officer.faction));
  if (card instanceof HTMLButtonElement) {
    card.type = "button";
    card.setAttribute("aria-expanded", String(open));
    card.addEventListener("click", toggle);
  }
  const top = el("span", "officer-top");
  top.append(el("b", undefined, officer.name + (officer.lord ? " (군주)" : "")));
  if (mine) {
    const order = officer.order;
    top.append(el("span", "order " + order.kind, order.kind === "move" ? `이동→${cityById(state, order.to)?.name}` : ORDER_NAMES[order.kind]));
  }
  const stats = el("span", "officer-stats num");
  stats.textContent = STAT_NAMES.map(([k, n]) => `${n}${officer.stats[k]}`).join(" ");
  const loyal = el("span", "loyalty");
  const fill = el("i");
  fill.style.width = `${officer.loyalty}%`;
  loyal.append(fill);
  loyal.title = `충성 ${officer.loyalty}`;
  card.append(top, stats, loyal);
  return card;
}

/** 펼친 장수의 명령 버튼: 예상 효과를 짧게 보여 준다 */
function orderButtons(state: GameState, officer: Officer, handlers: CityHandlers) {
  const city = cityById(state, officer.city)!;
  const box = el("div", "orders");
  const button = (label: string, sub: string, order: Order | null, onClick: () => void, disabled = false) => {
    const b = el("button", "order-button");
    b.type = "button";
    b.disabled = disabled;
    const same = order && JSON.stringify(order) === JSON.stringify(officer.order);
    if (same) b.classList.add("chosen");
    b.append(el("b", undefined, label), el("small", undefined, sub));
    b.addEventListener("click", onClick);
    box.append(b);
  };
  for (const key of DEV_KEYS) {
    const gain = devGain(officer.stats, key, city.stats[key]);
    button(ORDER_NAMES[key], gain ? `+${gain} · 금${DEV_COST}` : "가득 참", { kind: key }, () => handlers.order(officer.id, { kind: key }), !gain);
  }
  const draft = draftAmount(officer.stats);
  button("징병", `+${shortNumber(draft.troops)} · 금${draft.gold}`, { kind: "draft" }, () => handlers.order(officer.id, { kind: "draft" }));
  button("쉬기", "금 안 씀", { kind: "rest" }, () => handlers.order(officer.id, { kind: "rest" }));
  for (const to of moveTargets(state, officer)) button(`이동 → ${to.name}`, "다음 달 도착", { kind: "move", to: to.id }, () => handlers.order(officer.id, { kind: "move", to: to.id }));
  if (!officer.lord) {
    const full = officer.loyalty >= 100, poor = city.stats.gold < REWARD.cost;
    button("포상", full ? "충성 가득" : `충성+${REWARD.loyalty} · 금${REWARD.cost}`, null, () => handlers.reward(officer.id), full || poor);
  }
  return box;
}

/** 도시 창. handlers 가 있으면(내 도시) 장수에게 명령을 줄 수 있다 */
export function showCityTurn(state: GameState, id: string, opts: { handlers: CityHandlers | null; report?: TurnReport | null; openOfficer?: string | null }) {
  const city = cityById(state, id);
  if (!city) return;
  const { stats } = city, mine = city.owner === PLAYER && opts.handlers !== null;
  let openOfficer = opts.openOfficer ?? null;

  const draw = () => {
    const head = el("div", "panel-head");
    head.style.setProperty("--owner", ownerColor(city.owner));
    const owner = el("span", "owner");
    owner.append(dot(ownerColor(city.owner)), faction(city.owner)?.name ?? "주인 없음", ...(city.owner === PLAYER ? [el("span", "tag", "내 도시")] : []));
    head.append(el("h2", undefined, city.name), owner);

    const parts: HTMLElement[] = [head];
    if (opts.report && mine) parts.push(reportBand(state, opts.report, id));

    const bars = el("div", "bars");
    for (const [label, value] of [["농업", stats.farm], ["상업", stats.trade], ["치안", stats.order], ["성벽", stats.wall]] as const) {
      const bar = el("div", "bar"), track = el("span", "track"), fill = el("i");
      fill.style.width = `${value}%`;
      track.append(fill);
      bar.append(el("span", "label", label), track, el("b", "num", String(value)));
      bars.append(bar);
    }
    const stores = el("div", "stores");
    const extra: Record<string, string> = { 금: `매달 ${signed(monthlyIncome(stats))}`, 군량: `매달 -${comma(upkeep(stats.troops))}`, 병력: "" };
    for (const [label, value] of [["금", stats.gold], ["군량", stats.food], ["병력", stats.troops]] as const) {
      const box = el("div", "store");
      box.append(el("small", undefined, label), el("b", undefined, comma(value)));
      if (city.owner && extra[label]) box.append(el("small", "per", extra[label]));
      stores.append(box);
    }
    parts.push(bars, stores);

    const team = officersIn(state, id);
    if (team.length) {
      const list = el("div", "officers");
      for (const officer of team) {
        const open = mine && openOfficer === officer.id;
        list.append(officerCard(state, officer, open, mine ? opts.handlers : null, () => { openOfficer = open ? null : officer.id; draw(); }));
        if (open) list.append(orderButtons(state, officer, opts.handlers!));
      }
      parts.push(list);
    } else parts.push(el("p", "hint", "이 도시에는 장수가 없어요."));

    if (!mine) {
      const near = el("p", "near");
      near.append(el("span", "label", "이웃"));
      for (const n of neighbors(state, id)) {
        const chip = el("span", "chip");
        chip.append(dot(ownerColor(n.owner)), `${n.name} ${shortNumber(n.stats.troops)}`);
        near.append(chip);
      }
      parts.push(near);
    }
    const scroll = panel().scrollTop;
    panel().replaceChildren(...parts);
    panel().scrollTop = scroll;
  };
  draw();
}
