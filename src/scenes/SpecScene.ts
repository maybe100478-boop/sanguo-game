import Phaser from "phaser";
import { BATTLEFIELD, FACTION_COLORS, HEX, PORTRAIT, SCREEN, UNIT } from "../data/artSpec";
import { fieldSize, hexCenter, hexCorners } from "../rules/hex";

// 0단계: 그림 규격 시험 화면. 정한 크기대로 임시 도형을 그려서 한눈에 확인한다.
// 진짜 전투는 5단계에서 만든다. 여기 지형은 보기용이다.

// . 평지   ^ 산(못 감)   ~ 강(못 감)   = 다리   T 대나무 숲
const TERRAIN = [
  "..^^.....TT..",
  ".^^^.~....T..",
  "..^..~.......",
  "....~~...^^..",
  ".T..~....^^^.",
  "TT..=........",
  ".T..~...TT...",
  "....~~...T...",
  "..^...~......",
  ".^^...~...^^.",
  "......=....^."
];

const TILE_COLORS: Record<string, number> = {
  ".": 0x9bb86a, "^": 0x8a7a62, "~": 0x4f8fc0, "=": 0xa07a4a, "T": 0x4f7d3c
};

const hex = (color: string) => Phaser.Display.Color.HexStringToColor(color).color;

export class SpecScene extends Phaser.Scene {
  constructor() { super("spec"); }

  create() {
    this.cameras.main.setBackgroundColor("#1b1712");
    this.add.text(12, 12, "그림 규격 시험 (임시 도형)", { fontFamily: "serif", fontSize: "22px", color: "#f1e4c8" });
    this.add.text(12, 42,
      `칸 ${HEX.width}×${HEX.height} (도트 원본 ${HEX.width / 2}×${HEX.height / 2}) · 부대 ${UNIT.width}×${UNIT.height} · 전장 ${BATTLEFIELD.cols}×${BATTLEFIELD.rows}칸`,
      { fontFamily: "sans-serif", fontSize: "13px", color: "#c9b994" });

    const field = fieldSize(BATTLEFIELD.cols, BATTLEFIELD.rows);
    const left = 12, top = SCREEN.height - field.height - 30;
    this.drawField(left, top);
    this.drawUnits(left, top);
    this.drawPortraits(SCREEN.width - PORTRAIT.large.width - 12, 72);
  }

  private drawField(left: number, top: number) {
    const g = this.add.graphics();
    const corners = hexCorners();
    TERRAIN.forEach((line, row) => {
      [...line].forEach((tile, col) => {
        const c = hexCenter(col, row), x = left + c.x, y = top + c.y;
        const points = corners.map(p => new Phaser.Math.Vector2(x + p.x, y + p.y));
        g.fillStyle(TILE_COLORS[tile], 1);
        g.fillPoints(points, true);
        g.lineStyle(1, 0x2a2418, 0.35);
        g.strokePoints(points, true);
        if (tile === "^") {
          // 높은 그림은 칸 위로 tallExtra 만큼 솟아도 된다
          g.fillStyle(0x6e604c, 1);
          g.fillTriangle(x - 20, y + 8, x, y - HEX.height / 2 - HEX.tallExtra, x + 20, y + 8);
          g.fillStyle(0xe8e2d4, 1);
          g.fillTriangle(x - 6, y - 18, x, y - HEX.height / 2 - HEX.tallExtra, x + 6, y - 18);
        } else if (tile === "T") {
          g.fillStyle(0x2f5a26, 1);
          for (const dx of [-12, 0, 12]) g.fillRect(x + dx - 2, y - HEX.height / 2 - 6, 4, 26);
        } else if (tile === "=") {
          g.fillStyle(0x6b4a26, 1);
          g.fillRect(x - 24, y - 3, 48, 6);
        }
      });
    });
  }

  private drawUnits(left: number, top: number) {
    const g = this.add.graphics();
    const units: [number, number, "blue" | "red", string][] = [
      [1, 3, "blue", "보"], [2, 4, "blue", "궁"], [1, 7, "blue", "기"],
      [8, 5, "red", "보"], [10, 2, "red", "궁"], [11, 7, "red", "기"]
    ];
    units.forEach(([col, row, side, kind], i) => {
      const c = hexCenter(col, row);
      // 부대 그림의 발끝 = 칸 가운데 + footOffset. 그림 칸(48×48)은 거기서 위로 올라간다
      const footX = left + c.x, footY = top + c.y + UNIT.footOffset;
      const boxX = footX - UNIT.width / 2, boxY = footY - UNIT.height;
      if (i === 0) { g.lineStyle(1, 0xffffff, 0.6); g.strokeRect(boxX, boxY, UNIT.width, UNIT.height); }
      const color = hex(FACTION_COLORS[side]);
      g.fillStyle(0x000000, 0.3); g.fillEllipse(footX, footY - 2, 30, 8);
      g.fillStyle(color, 1); g.fillRect(footX - 12, footY - 30, 24, 28);
      g.fillStyle(0x3a2a1a, 1); g.fillRect(footX + 12, footY - 46, 2, 44);
      g.fillStyle(color, 1); g.fillTriangle(footX + 14, footY - 46, footX + 26, footY - 41, footX + 14, footY - 36);
      this.add.text(footX, footY - 16, kind, { fontFamily: "sans-serif", fontSize: "15px", color: "#ffffff", fontStyle: "bold" }).setOrigin(0.5);
    });
  }

  private drawPortraits(x: number, y: number) {
    const { large, small } = PORTRAIT;
    this.portrait(x, y, large.width, large.height, "관우", FACTION_COLORS.blue);
    this.add.text(x, y + large.height + 6, `큰 초상화 ${large.width}×${large.height}`, { fontFamily: "sans-serif", fontSize: "12px", color: "#c9b994" });
    const sy = y + large.height + 34;
    this.portrait(x, sy, small.width, small.height, "조운", FACTION_COLORS.blue);
    this.portrait(x + small.width + 16, sy, small.width, small.height, "하후돈", FACTION_COLORS.red);
    this.add.text(x, sy + small.height + 6, `작은 초상화 ${small.width}×${small.height}\n원본 ${PORTRAIT.source.width}×${PORTRAIT.source.height}`, { fontFamily: "sans-serif", fontSize: "12px", color: "#c9b994" });
  }

  /** 초상화 자리 (임시): 어두운 바탕, 세력 색 테두리, 사람 윤곽, 이름 */
  private portrait(x: number, y: number, w: number, h: number, name: string, border: string) {
    const g = this.add.graphics();
    g.fillStyle(0x1d1a17, 1); g.fillRect(x, y, w, h);
    g.fillStyle(0x4a4238, 1);
    g.fillCircle(x + w / 2, y + h * 0.36, w * 0.18);
    g.fillEllipse(x + w / 2, y + h * 0.78, w * 0.8, h * 0.4);
    g.fillStyle(0x000000, 0.55); g.fillRect(x, y + h - h * 0.2, w, h * 0.2);
    g.lineStyle(3, hex(border), 1); g.strokeRect(x, y, w, h);
    this.add.text(x + w / 2, y + h - h * 0.1, name, { fontFamily: "serif", fontSize: `${Math.round(h * 0.11)}px`, color: "#f1e4c8" }).setOrigin(0.5);
  }
}
