// 시나리오 데이터: 201년 무렵 "형주의 세 세력".
// 도시 위치(x, y)는 지도 영역(540×560) 안의 좌표다. 실제 지리를 따르되, 세로 화면에 맞게 위아래로 늘렸다.
// 숫자(내정 수치, 금, 군량, 병력)는 이 게임에서 새로 정한 첫 값이다. 6단계에서 다듬는다.

export type FactionId = "liubei" | "caocao" | "liubiao";

export type Faction = {
  id: FactionId;
  /** 세력 이름 = 군주 이름 */
  name: string;
  color: string;
  /** 한 줄 소개 (형세 요약에 보임) */
  note: string;
};

export type CityStats = {
  /** 내정 수치 0~100 */
  farm: number;
  trade: number;
  order: number;
  wall: number;
  gold: number;
  food: number;
  troops: number;
};

export type CityData = {
  id: string;
  name: string;
  x: number;
  y: number;
  /** 주인. null 은 주인 없는 빈 도시 (지방 호족이 조금 지키고 있음) */
  owner: FactionId | null;
  /** 큰 도시는 지도에 크게 그린다 */
  big?: boolean;
  stats: CityStats;
};

export const PLAYER: FactionId = "liubei"; // 군주 고르기는 나중 단계. 지금은 유비 (기획서 추천)

export const FACTIONS: Faction[] = [
  { id: "liubei", name: "유비", color: "#3f6fd8", note: "신야에 몸을 맡긴 작은 세력" },
  { id: "liubiao", name: "유표", color: "#d6a62a", note: "형주의 주인. 크지만 느긋하다" },
  { id: "caocao", name: "조조", color: "#c8402f", note: "북쪽에서 밀고 내려온다" }
];

export const NO_OWNER_COLOR = "#8c8577";

export const CITIES: CityData[] = [
  { id: "wan", name: "완", x: 340, y: 80, owner: "caocao", big: true,
    stats: { farm: 70, trade: 65, order: 70, wall: 75, gold: 1200, food: 9000, troops: 12000 } },
  { id: "xinye", name: "신야", x: 320, y: 168, owner: "liubei",
    stats: { farm: 40, trade: 35, order: 60, wall: 30, gold: 500, food: 3000, troops: 3000 } },
  { id: "fancheng", name: "번성", x: 300, y: 252, owner: "liubiao",
    stats: { farm: 45, trade: 40, order: 50, wall: 60, gold: 400, food: 3000, troops: 2000 } },
  { id: "xiangyang", name: "양양", x: 275, y: 362, owner: "liubiao", big: true,
    stats: { farm: 80, trade: 85, order: 75, wall: 85, gold: 2000, food: 12000, troops: 15000 } },
  { id: "fangling", name: "방릉", x: 165, y: 255, owner: null,
    stats: { farm: 30, trade: 15, order: 30, wall: 20, gold: 100, food: 1000, troops: 800 } },
  { id: "shangyong", name: "상용", x: 70, y: 190, owner: null,
    stats: { farm: 35, trade: 20, order: 35, wall: 30, gold: 150, food: 1200, troops: 1000 } },
  { id: "jiangling", name: "강릉", x: 245, y: 470, owner: "liubiao", big: true,
    stats: { farm: 75, trade: 60, order: 65, wall: 55, gold: 1000, food: 10000, troops: 7000 } },
  { id: "jiangxia", name: "강하", x: 455, y: 390, owner: "liubiao",
    stats: { farm: 50, trade: 55, order: 55, wall: 50, gold: 800, food: 5000, troops: 6000 } }
];

/** 도시를 잇는 길 (양쪽으로 다닐 수 있다) */
export const ROADS: [string, string][] = [
  ["wan", "xinye"],
  ["xinye", "fancheng"],
  ["fancheng", "xiangyang"], // 한수를 건너는 나루
  ["fancheng", "fangling"],  // 한수를 따라 서쪽으로
  ["fangling", "shangyong"],
  ["xiangyang", "fangling"],
  ["xiangyang", "jiangling"],
  ["xiangyang", "jiangxia"],
  ["jiangling", "jiangxia"]
];

/** 지도 그림용 (임시): 강, 산, 바깥 방면 표시 */
export const RIVERS: { name: string; points: [number, number][]; label: [number, number] }[] = [
  { name: "한수", label: [190, 188],
    points: [[0, 140], [80, 150], [150, 192], [215, 212], [245, 280], [290, 322], [350, 330], [410, 372], [470, 425]] },
  { name: "장강", label: [120, 535],
    points: [[0, 525], [130, 518], [250, 515], [340, 495], [420, 460], [470, 425], [540, 400]] }
];

export const MOUNTAINS: [number, number][] = [
  [40, 90], [95, 70], [150, 110], [125, 150], [30, 270], [90, 290], [60, 350], [120, 380],
  [195, 160], [230, 120], [170, 330], [70, 430], [150, 440], [480, 140], [510, 180], [440, 200]
];

export const OUTSIDE: { text: string; x: number; y: number }[] = [
  { text: "↑ 허도 (조조 본국)", x: 430, y: 22 }
];
