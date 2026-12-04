import Phaser from "phaser";
import { LAYOUT } from "../data/artSpec";
import { FACTIONS, MOUNTAINS, NO_OWNER_COLOR, OUTSIDE, PLAYER, RIVERS, ROADS, type FactionId } from "../data/scenario";
import { cityById, shortNumber, type City, type World } from "../rules/world";

// 1단계: 형주 북부 전략 지도 (임시 도형 그림). 지도 영역 540×560 안에 다 들어간다.
// 도시를 누르면 "select-city" 소식을 보낸다 (빈 곳을 누르면 null).

const hex = (color: string) => Phaser.Display.Color.HexStringToColor(color).color;
export const factionColor = (owner: FactionId | null) => FACTIONS.find(f => f.id === owner)?.color ?? NO_OWNER_COLOR;

const LABEL = {
  fontFamily: "serif", fontSize: "21px", color: "#fff8e6", fontStyle: "bold",
  stroke: "#2a2016", strokeThickness: 5
};
const SMALL = { fontFamily: "sans-serif", fontSize: "16px", color: "#fff8e6", stroke: "#2a2016", strokeThickness: 4 };

export class MapScene extends Phaser.Scene {
  private world!: World;
  private selectedRing!: Phaser.GameObjects.Graphics;

  constructor() { super("map"); }

  private initial: string | null = null;

  private date = "";

  init(data: { world: World; selected?: string | null; date?: string }) {
    this.world = data.world;
    this.initial = data.selected ?? null;
    this.date = data.date ?? "";
  }

  create() {
    this.cameras.main.setBackgroundColor("#a9b47a");
    this.drawLand();
    this.drawRoads();
    this.selectedRing = this.add.graphics();
    for (const city of this.world.cities) this.drawCity(city);

    // 빈 곳을 누르면 선택을 푼다
    this.input.on("pointerdown", (_: Phaser.Input.Pointer, hits: Phaser.GameObjects.GameObject[]) => {
      if (hits.length === 0) this.select(null);
    });
    // 지금 날짜 (왼쪽 위)
    if (this.date) this.add.text(12, 10, this.date, { ...LABEL, fontSize: "22px" });
    if (this.initial) this.select(this.initial);
  }

  /** 도시 선택 표시를 바꾸고 바깥(정보 영역)에 알린다 */
  select(id: string | null) {
    const g = this.selectedRing;
    g.clear();
    const city = id ? cityById(this.world, id) : undefined;
    if (city) {
      const r = this.size(city) / 2 + 9;
      g.lineStyle(4, 0xffffff, 1);
      g.strokeRect(city.x - r, city.y - r, r * 2, r * 2);
    }
    this.game.events.emit("select-city", city?.id ?? null);
  }

  private size(city: City) { return city.big ? 34 : 26; }

  private drawLand() {
    const g = this.add.graphics();
    // 산 (서쪽 산지와 북동쪽 산)
    for (const [x, y] of MOUNTAINS) {
      g.fillStyle(0x7d7358, 1);
      g.fillTriangle(x - 18, y + 12, x, y - 16, x + 18, y + 12);
      g.fillStyle(0x9a8f70, 1);
      g.fillTriangle(x, y - 16, x + 18, y + 12, x + 4, y + 12);
    }
    // 강
    for (const river of RIVERS) {
      g.lineStyle(10, 0x4f8fc0, 1);
      g.strokePoints(river.points.map(([x, y]) => new Phaser.Math.Vector2(x, y)), false);
      this.add.text(river.label[0], river.label[1], river.name, { ...SMALL, color: "#dff1ff", stroke: "#2e5f86" }).setOrigin(0.5);
    }
    for (const o of OUTSIDE) this.add.text(o.x, o.y, o.text, { ...SMALL, fontSize: "14px" }).setOrigin(0.5);
    // 지도 아래쪽 경계선 (정보 영역과 나눔)
    g.lineStyle(3, 0xc99a4a, 1);
    g.lineBetween(0, LAYOUT.map.height - 1, LAYOUT.map.width, LAYOUT.map.height - 1);
  }

  private drawRoads() {
    const g = this.add.graphics();
    for (const [a, b] of ROADS) {
      const from = cityById(this.world, a)!, to = cityById(this.world, b)!;
      g.lineStyle(7, 0x5e4a2c, 0.5);
      g.lineBetween(from.x, from.y, to.x, to.y);
      g.lineStyle(3, 0xe9d7a6, 1);
      g.lineBetween(from.x, from.y, to.x, to.y);
    }
  }

  private drawCity(city: City) {
    const s = this.size(city), color = hex(factionColor(city.owner));
    const g = this.add.graphics();
    // 성 모양 (임시): 네모 성벽 + 위쪽 톱니
    g.fillStyle(0x2a2016, 1);
    g.fillRect(city.x - s / 2 - 3, city.y - s / 2 - 3, s + 6, s + 6);
    g.fillStyle(color, 1);
    g.fillRect(city.x - s / 2, city.y - s / 2, s, s);
    g.fillStyle(0x2a2016, 1);
    for (let i = 0; i < 3; i++) g.fillRect(city.x - s / 2 + 3 + i * (s - 6) / 2 - 3, city.y - s / 2 - 8, 6, 6);
    g.fillStyle(0xffffff, 0.25);
    g.fillRect(city.x - s / 2, city.y - s / 2, s, 5);

    if (city.owner === PLAYER) {
      this.add.text(city.x, city.y, "★", { fontSize: "18px", color: "#fff3b0", stroke: "#2a2016", strokeThickness: 3 }).setOrigin(0.5);
    }
    this.add.text(city.x, city.y + s / 2 + 4, city.name, LABEL).setOrigin(0.5, 0);
    this.add.text(city.x, city.y + s / 2 + 29,`병 ${shortNumber(city.stats.troops)}`, SMALL).setOrigin(0.5, 0);

    // 누르는 자리는 그림보다 넓게 (휴대폰 손가락)
    this.add.zone(city.x, city.y + 14, 76, 76)
      .setInteractive({ useHandCursor: true })
      .on("pointerdown", () => this.select(city.id));
  }
}
