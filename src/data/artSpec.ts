// 그림 규격 (0단계에서 정함). 임시 도형 그림도, 나중에 넣을 진짜 그림도 이 크기를 따른다.
// 숫자를 바꾸면 tests/artSpec.test.ts 가 화면에 들어가는지 다시 확인해 준다.

/** 게임 화면의 기준 크기 (16:9). 실제 화면에는 이 비율 그대로 늘이거나 줄여서 보여 준다. */
export const SCREEN = { width: 960, height: 540 } as const;

/**
 * 전투 육각 칸: 위가 뾰족한 육각형을 위아래로 눌러서 비스듬히 내려다본 느낌을 낸다.
 * - 화면에 그려지는 칸 크기: 가로 56 × 세로 48
 * - 도트 원본은 그 절반(28 × 24)으로 그리고 2배로 키운다 (도트가 굵고 또렷하게 보이게)
 * - 산·숲처럼 높은 그림은 칸 위로 16까지 더 그려도 된다 (그림 56 × 64, 아랫부분을 칸에 맞춤)
 */
export const HEX = {
  width: 56,
  height: 48,
  /** 위아래 줄 사이 간격 (칸 높이의 3/4) */
  rowStep: 36,
  /** 홀수 줄은 반 칸 오른쪽으로 밀린다 */
  oddRowShift: 28,
  pixelScale: 2,
  tallExtra: 16
} as const;

/** 전장 크기 (칸 수). 양쪽 2~3부대가 5분 안에 붙을 수 있는 넓이. */
export const BATTLEFIELD = { cols: 13, rows: 11 } as const;

/** 부대(병사) 도트: 원본 24 × 24, 2배로 키워 48 × 48. 발끝을 칸 가운데보다 조금 아래에 맞춘다. */
export const UNIT = { width: 48, height: 48, footOffset: 12 } as const;

/**
 * 장수 초상화: 세로가 긴 4:5 비율, 유화풍.
 * - 원본 파일: 640 × 800 (webp). 휴대폰의 선명한 화면에서도 흐리지 않게 크게 그린다.
 * - 화면에서는 큰 초상화(장수 정보, 등용 장면) 160 × 200, 작은 초상화(목록, 카드) 64 × 80
 * - 초상화가 없는 장수는 같은 크기의 이름 카드(세력 색 테두리)로 대신한다.
 */
export const PORTRAIT = {
  source: { width: 640, height: 800 },
  large: { width: 160, height: 200 },
  small: { width: 64, height: 80 }
} as const;

/** 세력 색 (임시). 전투 깃발과 지도 칠에 같이 쓴다. */
export const FACTION_COLORS = {
  blue: "#3f6fd8",
  red: "#c8402f",
  yellow: "#d6a62a"
} as const;
