import Phaser from "phaser";
import "./style.css";
import { LAYOUT } from "./data/artSpec";
import { PLAYER } from "./data/scenario";
import { MapScene } from "./scenes/MapScene";
import { SpecScene } from "./scenes/SpecScene";
import { endTurn, newGame, recommend, reward, type GameState, type Order, type TurnReport } from "./rules/game";
import { clearSave, loadGame, saveGame } from "./rules/save";
import { showCityTurn } from "./ui/cityPanel";
import { showSpec, showSummary } from "./ui/infoPanel";

// 게임 그림은 위쪽 지도 영역(540×560)에만 그리고, 화면 폭에 맞춰 늘이거나 줄여요.
// 아래쪽 정보 영역은 HTML이에요 (ui/cityPanel.ts, ui/infoPanel.ts).
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#1b1712",
  width: LAYOUT.map.width,
  height: LAYOUT.map.height,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: []
});
game.scene.add("map", MapScene, false);
game.scene.add("spec", SpecScene, false);

const params = new URLSearchParams(location.search);
// 주소 끝에 ?debug 를 붙이면 개발자 도구에서 게임 상태를 볼 수 있어요
if (params.has("debug")) Object.assign(window, { game });

const $ = (id: string) => document.getElementById(id)!;

// 화면 크기가 바뀔 때마다 그림판 크기를 다시 맞춰요 (휴대폰을 돌렸을 때 등)
new ResizeObserver(() => {
  game.scale.getParentBounds();
  game.scale.refresh();
}).observe($("game"));

/** 처음 화면을 닫고 지도(또는 규격) 장면 하나만 켠다 */
function open(scene: "map" | "spec", data?: object) {
  game.scene.stop(scene === "map" ? "spec" : "map");
  game.scene.start(scene, data);
  $("title").hidden = true;
}

/* ========== 2단계: 장수, 내정, 턴 ========== */
const store = (() => { try { return window.localStorage; } catch { return null; } })();
let state: GameState | null = null;
let selected: string | null = null;
let report: TurnReport | null = null;

const dateText = (s: GameState) => `${s.year}년 ${s.month}월`;
const myFirstCity = (s: GameState) => s.cities.find(c => c.owner === PLAYER)?.id ?? null;
const save = () => { if (state && store && !saveGame(store, state)) console.warn("저장하지 못했어요"); };

/** 정보 영역을 지금 상태에 맞게 다시 그린다 */
function drawPanel(openOfficer: string | null = null) {
  if (!state) return;
  const s = state;
  $("turn-buttons").hidden = false;
  $("end-turn").textContent = `턴 종료 ▶ ${s.month === 12 ? 1 : s.month + 1}월`;
  if (!selected) { showSummary(s); return; }
  const mine = s.cities.find(c => c.id === selected)?.owner === PLAYER;
  showCityTurn(s, selected, {
    report,
    openOfficer,
    handlers: mine ? {
      order(officerId: string, order: Order) {
        const officer = s.officers.find(o => o.id === officerId);
        if (officer) officer.order = order;
        save();
        drawPanel(); // 명령을 고르면 카드가 닫힌다
      },
      reward(officerId: string) {
        const why = reward(s, officerId);
        if (why) toast(why);
        save();
        drawPanel(officerId);
      }
    } : null
  });
}

let toastTimer = 0;
function toast(text: string) {
  const box = $("toast");
  box.textContent = text;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { box.hidden = true; }, 2000);
}

function showMap() {
  if (!state) return;
  open("map", { world: state, selected, date: dateText(state) });
}

function play(next: GameState) {
  state = next;
  selected = myFirstCity(next); // 내 도시 창을 바로 열어 둔다 (누르는 횟수 줄이기)
  report = null;
  save();
  game.events.off("select-city");
  // 지도에서 도시를 누르면 도시 창, 빈 곳을 누르면 형세 요약
  game.events.on("select-city", (id: string | null) => {
    if (id !== selected) report = null;
    selected = id;
    drawPanel();
  });
  showMap();
  drawPanel();
}

$("recommend").addEventListener("click", () => {
  if (!state) return;
  recommend(state, PLAYER);
  save();
  drawPanel();
  toast("모든 장수에게 추천 명령을 넣었어요");
});

$("end-turn").addEventListener("click", () => {
  if (!state) return;
  report = endTurn(state);
  save();
  selected = selected ?? myFirstCity(state);
  showMap(); // 병력과 날짜를 새로 그린다
  drawPanel();
  $("panel").scrollTop = 0;
});

/* ---------- 처음 화면 ---------- */
function setupTitle() {
  const saved = store ? loadGame(store) : null;
  $("continue").hidden = !saved;
  if (saved) $("continue").textContent = `이어서 하기 (${dateText(saved)})`;
  $("start").classList.toggle("quiet", !!saved);
  $("start").textContent = "새로 시작";
  $("title-note").textContent = "2단계 시험판: 장수에게 명령을 주고 턴을 넘겨 보세요.";
}

$("continue").addEventListener("click", () => {
  const saved = store ? loadGame(store) : null;
  if (saved) play(saved);
});

// 저장이 있으면 "새로 시작"은 한 번 더 눌러야 해요 (되돌릴 수 없는 일에만 확인)
let sure = false;
$("start").addEventListener("click", () => {
  if (store && loadGame(store) && !sure) {
    sure = true;
    $("start").textContent = "한 번 더 누르면 기록을 지우고 새로 시작해요";
    return;
  }
  sure = false;
  if (store) clearSave(store);
  play(newGame());
});

/* ========== 0단계: 그림 규격 ========== */
$("show-spec").addEventListener("click", () => {
  $("turn-buttons").hidden = true;
  open("spec");
  showSpec();
});

$("back").addEventListener("click", () => {
  game.scene.stop("map");
  game.scene.stop("spec");
  setupTitle();
  $("title").hidden = false;
});

setupTitle();
// 주소 끝에 ?spec 을 붙이면 그림 규격 화면, ?play 를 붙이면 새 판이 바로 열려요 (시험용)
if (params.has("spec")) $("show-spec").click();
else if (params.has("play")) play(newGame());
