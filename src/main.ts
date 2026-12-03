import Phaser from "phaser";
import "./style.css";
import { LAYOUT } from "./data/artSpec";
import { MapScene } from "./scenes/MapScene";
import { SpecScene } from "./scenes/SpecScene";
import { newWorld } from "./rules/world";
import { showCity, showSpec, showSummary } from "./ui/infoPanel";

// 게임 그림은 위쪽 지도 영역(540×560)에만 그리고, 화면 폭에 맞춰 늘이거나 줄여요.
// 아래쪽 정보 영역은 HTML이에요 (ui/infoPanel.ts).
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

/* ========== 1단계: 형주 지도 ========== */
function startMap(selected: string | null = null) {
  const world = newWorld();
  showSummary(world);
  // 지도에서 도시를 누르면 도시 창, 빈 곳을 누르면 형세 요약
  game.events.off("select-city");
  game.events.on("select-city", (id: string | null) => (id ? showCity(world, id) : showSummary(world)));
  open("map", { world, selected });
}
$("start").addEventListener("click", () => startMap());

/* ========== 0단계: 그림 규격 ========== */
$("show-spec").addEventListener("click", () => {
  open("spec");
  showSpec();
});

$("back").addEventListener("click", () => {
  game.scene.stop("map");
  game.scene.stop("spec");
  $("title").hidden = false;
});

// 주소 끝에 ?spec 을 붙이면 그림 규격 화면, ?map 을 붙이면 지도가 바로 열려요.
// ?map=xinye 처럼 도시 번호를 붙이면 그 도시 창까지 열어요 (시험용)
if (params.has("spec")) $("show-spec").click();
else if (params.has("map")) startMap(params.get("map") || null);
