import Phaser from "phaser";
import { BATTLEFIELD, FACTION_COLORS, HEX, LAYOUT, UNIT } from "../data/artSpec";
import { fieldSize, hexCenter, hexCorners } from "../rules/hex";

// 0단계: 그림 규격 시험 화면. 정한 크기대로 임시 도형을 그려서 한눈에 확인한다.
// 위(지도 영역)에 전장, 아래(정보 영역)에 초상화. 진짜 전투는 5단계에서 만든다. 여기 지형은 보기용이다.

// . 평지   ^ 산(못 감)   ~ 강(못 감)   = 다리   T 대나무 숲
// 적(빨강)은 위, 우리 편(파랑)은 아래에서 시작한다
const TERRAIN = [
  "..^^...T.",
  ".^^...TT.",
  "......T..",
  "..T...^^.",
  ".TT..^^^.",
  ".........",
  "~~~=~~~=~",
  ".........",
  ".^^..TT..",
  "^^^...T..",
  "......^..",
  ".TT...^^.",
  "..T......"
];

const TILE_COLORS: Record<string, number> = {
  ".": 0x9bb86a, "^": 0x8a7a62, "~": 0x4f8fc0, "=": 0xa07a4a, "T": 0x4f7d3c
};

const hex = (color: string) => Phaser.Display.Color.HexStringToColor(color).color;

export class SpecScene extends Phaser.Scene {
  constructor() { super("spec"); }

  create() {
    this.cameras.main.setBackgroundColor("#1b1712");
    // 지도 영역에 전장을 가운데로. 초상화는 정보 영역(HTML, ui/specPanel.ts)에 있다
    const { map } = LAYOUT;
    const field = fieldSize(BATTLEFIELD.cols, BATTLEFIELD.rows);
    const left = (map.width - field.width) / 2, top = (map.height - field.height) / 2;
    this.drawField(left, top);
    this.drawUnits(left, top);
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
          g.fillRect(x - 4, y - 22, 8, 44);
        }
      });
    });
  }

  private drawUnits(left: number, top: number) {
    const g = this.add.graphics();
    const units: [number, number, "blue" | "red", string][] = [
      [3, 10, "blue", "보"], [4, 11, "blue", "궁"], [1, 10, "blue", "기"],
      [4, 2, "red", "보"], [3, 1, "red", "궁"], [7, 2, "red", "기"]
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

}
