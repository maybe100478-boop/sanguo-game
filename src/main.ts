import Phaser from "phaser";
import "./style.css";
import { SCREEN } from "./data/artSpec";
import { SpecScene } from "./scenes/SpecScene";

// 게임 화면은 언제나 960×540 기준으로 그리고, 실제 화면 크기에 맞춰 늘이거나 줄여요.
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#1b1712",
  width: SCREEN.width,
  height: SCREEN.height,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: []
});

const params = new URLSearchParams(location.search);
// 주소 끝에 ?debug 를 붙이면 개발자 도구에서 게임 상태를 볼 수 있어요
if (params.has("debug")) Object.assign(window, { game });

const $ = (id: string) => document.getElementById(id)!;

// 화면 크기가 바뀔 때마다 그림판 크기를 다시 맞춰요 (휴대폰을 돌렸을 때 등)
new ResizeObserver(() => {
  game.scale.getParentBounds();
  game.scale.refresh();
}).observe($("game"));

$("start").addEventListener("click", () => {
  $("title-note").textContent = "아직 준비 중이에요. 1단계에서 형주 지도가 생겨요.";
});

$("show-spec").addEventListener("click", () => {
  $("title").hidden = true;
  $("back").hidden = false;
  if (game.scene.getScene("spec")) game.scene.start("spec");
  else game.scene.add("spec", SpecScene, true);
});

$("back").addEventListener("click", () => {
  game.scene.stop("spec");
  $("back").hidden = true;
  $("title").hidden = false;
});

// 주소 끝에 ?spec 을 붙이면 그림 규격 화면이 바로 열려요
if (params.has("spec")) $("show-spec").click();
