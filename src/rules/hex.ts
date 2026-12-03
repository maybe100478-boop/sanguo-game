import { HEX } from "../data/artSpec";

// 육각 칸 계산. 칸 번호(열 col, 줄 row)를 화면 위치로 바꾼다.
// 홀수 줄이 반 칸 오른쪽으로 밀리는 배치다.

export type Point = { x: number; y: number };

/** 칸 가운데의 화면 위치 (전장 왼쪽 위 모서리가 0, 0) */
export function hexCenter(col: number, row: number): Point {
  return {
    x: col * HEX.width + (row % 2 === 1 ? HEX.oddRowShift : 0) + HEX.width / 2,
    y: row * HEX.rowStep + HEX.height / 2
  };
}

/** 칸 테두리의 꼭짓점 6개 (칸 가운데 기준), 위 꼭짓점부터 시계 방향 */
export function hexCorners(): Point[] {
  const w = HEX.width / 2, h = HEX.height / 2, side = HEX.height / 4;
  return [
    { x: 0, y: -h }, { x: w, y: -side }, { x: w, y: side },
    { x: 0, y: h }, { x: -w, y: side }, { x: -w, y: -side }
  ];
}

/** 전장 전체가 차지하는 화면 크기 */
export function fieldSize(cols: number, rows: number) {
  return {
    width: cols * HEX.width + (rows > 1 ? HEX.oddRowShift : 0),
    height: (rows - 1) * HEX.rowStep + HEX.height
  };
}
