import { describe, expect, it } from "vitest";
import { BATTLEFIELD, HEX, PORTRAIT, SCREEN } from "../src/data/artSpec";
import { fieldSize, hexCenter, hexCorners } from "../src/rules/hex";

describe("그림 규격", () => {
  it("도트 원본을 2배로 키우면 칸 크기가 딱 맞는다", () => {
    expect(HEX.width % HEX.pixelScale).toBe(0);
    expect(HEX.height % HEX.pixelScale).toBe(0);
  });

  it("전장이 화면 안에 들어가고 옆에 장수 정보 칸(160)이 남는다", () => {
    const field = fieldSize(BATTLEFIELD.cols, BATTLEFIELD.rows);
    expect(field.width + PORTRAIT.large.width).toBeLessThanOrEqual(SCREEN.width);
    expect(field.height).toBeLessThanOrEqual(SCREEN.height - 60);
  });

  it("초상화는 원본, 큰 것, 작은 것 모두 4:5", () => {
    for (const size of [PORTRAIT.source, PORTRAIT.large, PORTRAIT.small]) {
      expect(size.width * 5).toBe(size.height * 4);
    }
  });
});

describe("육각 칸", () => {
  it("첫 칸과 홀수 줄의 위치", () => {
    expect(hexCenter(0, 0)).toEqual({ x: 28, y: 24 });
    expect(hexCenter(0, 1)).toEqual({ x: 56, y: 60 });
    expect(hexCenter(2, 2)).toEqual({ x: 140, y: 96 });
  });

  it("아래 줄 칸과 빈틈없이 맞물린다", () => {
    // 0줄 0칸의 오른쪽 아래 변 = 1줄 0칸의 왼쪽 위 변
    const a = hexCenter(0, 0), b = hexCenter(0, 1), c = hexCorners();
    expect({ x: a.x + c[2].x, y: a.y + c[2].y }).toEqual({ x: b.x + c[0].x, y: b.y + c[0].y });
    expect({ x: a.x + c[3].x, y: a.y + c[3].y }).toEqual({ x: b.x + c[5].x, y: b.y + c[5].y });
  });
});
