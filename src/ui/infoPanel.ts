import { BATTLEFIELD, HEX, PORTRAIT, UNIT } from "../data/artSpec";
import { FACTIONS, NO_OWNER_COLOR, PLAYER, type FactionId } from "../data/scenario";
import { cityById, factionSummary, neighbors, shortNumber, type World } from "../rules/world";

// 정보 영역(화면 아래쪽 HTML)에 들어가는 내용: 형세 요약, 도시 창, 그림 규격 설명.

const panel = () => document.getElementById("panel")!;

/** 작은 HTML 조각 만들기 */
function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const faction = (id: FactionId | null) => FACTIONS.find(f => f.id === id);
const ownerName = (id: FactionId | null) => faction(id)?.name ?? "주인 없음";
const ownerColor = (id: FactionId | null) => faction(id)?.color ?? NO_OWNER_COLOR;
const comma = (n: number) => n.toLocaleString("ko-KR");

function dot(color: string) {
  const d = el("i", "dot");
  d.style.background = color;
  return d;
}

/** 아무 도시도 고르지 않았을 때: 세 세력의 형세 */
export function showSummary(world: World) {
  const head = el("div", "panel-head");
  head.append(el("h2", undefined, "형주 북부 · 201년"));
  const rows = el("div", "summary");
  factionSummary(world).forEach((s, i) => {
    const f = faction(s.id)!;
    const row = el("div", "summary-row");
    if (s.id === PLAYER) row.classList.add("mine");
    const name = el("b");
    name.append(dot(f.color), `${i + 1}위 ${f.name}`, ...(s.id === PLAYER ? [el("span", "tag", "나")] : []));
    row.append(name, el("span", "num", `도시 ${s.cities}`), el("span", "num", `병력 ${shortNumber(s.troops)}`), el("small", "note", f.note));
    rows.append(row);
  });
  const empty = world.cities.filter(c => c.owner === null);
  const hint = el("p", "hint", `주인 없는 도시 ${empty.length}곳: ${empty.map(c => c.name).join(", ")}. 도시를 누르면 자세히 볼 수 있어요.`);
  panel().replaceChildren(head, rows, hint);
}

/** 도시 창: 내정 수치 4개, 금·군량·병력, 이웃 도시 */
export function showCity(world: World, id: string) {
  const city = cityById(world, id);
  if (!city) return showSummary(world);
  const { stats } = city;

  const head = el("div", "panel-head");
  head.style.setProperty("--owner", ownerColor(city.owner));
  const title = el("h2", undefined, city.name);
  const owner = el("span", "owner");
  owner.append(dot(ownerColor(city.owner)), ownerName(city.owner), ...(city.owner === PLAYER ? [el("span", "tag", "내 도시")] : []));
  head.append(title, owner);

  const bars = el("div", "bars");
  for (const [label, value] of [["농업", stats.farm], ["상업", stats.trade], ["치안", stats.order], ["성벽", stats.wall]] as const) {
    const bar = el("div", "bar");
    const track = el("span", "track");
    const fill = el("i");
    fill.style.width = `${value}%`;
    track.append(fill);
    bar.append(el("span", "label", label), track, el("b", "num", String(value)));
    bars.append(bar);
  }

  const stores = el("div", "stores");
  for (const [label, value] of [["금", stats.gold], ["군량", stats.food], ["병력", stats.troops]] as const) {
    const box = el("div", "store");
    box.append(el("small", undefined, label), el("b", undefined, comma(value)));
    stores.append(box);
  }

  const near = el("p", "near");
  near.append(el("span", "label", "이웃"));
  for (const n of neighbors(world, id)) {
    const chip = el("span", "chip");
    chip.append(dot(ownerColor(n.owner)), `${n.name} ${shortNumber(n.stats.troops)}`);
    near.append(chip);
  }

  panel().replaceChildren(head, bars, stores, near);
}

/** 그림 규격 시험 화면의 정보 영역: 초상화 자리와 규격 설명 */
export function showSpec() {
  const head = el("div", "panel-head");
  head.append(el("h2", undefined, "그림 규격 시험 (임시 도형)"));
  const row = el("div", "spec");
  const portrait = (name: string, color: string, size: "large" | "small") => {
    const p = el("div", `portrait ${size}`);
    p.style.borderColor = color;
    p.append(el("span", undefined, name));
    return p;
  };
  const smalls = el("div", "smalls");
  smalls.append(portrait("조운", FACTIONS[0].color, "small"), portrait("하후돈", FACTIONS[2].color, "small"));
  const notes = el("div", "spec-notes");
  notes.append(smalls, el("p", undefined, [
    `큰 초상화 ${PORTRAIT.large.width}×${PORTRAIT.large.height}`,
    `작은 초상화 ${PORTRAIT.small.width}×${PORTRAIT.small.height}`,
    `초상화 원본 ${PORTRAIT.source.width}×${PORTRAIT.source.height}`,
    `전투 칸 ${HEX.width}×${HEX.height} (도트 ${HEX.width / 2}×${HEX.height / 2})`,
    `부대 ${UNIT.width}×${UNIT.height} · 전장 ${BATTLEFIELD.cols}×${BATTLEFIELD.rows}칸`
  ].join("\n")));
  row.append(portrait("관우", FACTIONS[0].color, "large"), notes);
  panel().replaceChildren(head, row);
}
