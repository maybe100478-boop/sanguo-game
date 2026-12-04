// 장수 30명 (201년 무렵 형주).
// 능력치는 이 게임에서 새로 정했다. 정사·연의에 나오는 행적과 묘사를 보고 정했고,
// 다른 게임의 수치표는 보지도 옮기지도 않았다. 정한 이유는 장수마다 why 에 한 줄로 적는다.
//
// 능력치 (0~100): 통솔(방어), 무력(공격), 지력(계략·공격 보정), 정치(내정), 매력(등용)
// 충성 (0~100): 군주는 100. 포상으로 올린다. (배신은 나중 단계)

import type { FactionId } from "./scenario";

export type OfficerStats = { lead: number; war: number; int: number; pol: number; cha: number };

export type OfficerData = {
  id: string;
  name: string;
  faction: FactionId;
  /** 처음에 있는 도시 */
  city: string;
  /** 군주면 true */
  lord?: boolean;
  stats: OfficerStats;
  loyalty: number;
  /** 능력치를 이렇게 정한 이유 (한 줄) */
  why: string;
};

const o = (id: string, name: string, faction: FactionId, city: string, [lead, war, int, pol, cha]: number[], loyalty: number, why: string, lord = false): OfficerData =>
  ({ id, name, faction, city, lord: lord || undefined, stats: { lead, war, int, pol, cha }, loyalty, why });

//                                                     통  무  지  정  매  충성
export const OFFICERS: OfficerData[] = [
  // ---------- 유비 (신야) ----------
  o("liubei", "유비", "liubei", "xinye", [75, 68, 72, 76, 98], 100, "인덕으로 사람이 모여든 군주. 매력은 이 게임에서 가장 높게", true),
  o("guanyu", "관우", "liubei", "xinye", [94, 96, 70, 58, 85], 100, "연의의 무신. 춘추를 읽은 학식도 있어 지력도 보통 이상"),
  o("zhangfei", "장비", "liubei", "xinye", [84, 97, 35, 18, 42], 100, "장판교에서 홀로 대군을 막은 맹장. 성급하고 부하를 매질해 정치·매력은 낮게"),
  o("zhaoyun", "조운", "liubei", "xinye", [88, 94, 74, 62, 80], 95, "장판에서 아두를 구한 침착한 장수. 고루 뛰어나게"),
  o("sunqian", "손건", "liubei", "xinye", [28, 26, 70, 74, 82], 90, "여러 세력에 사신으로 다닌 외교가. 말솜씨(매력)가 강점"),
  o("jianyong", "간옹", "liubei", "xinye", [22, 24, 68, 66, 76], 92, "유비의 오랜 벗. 담론에 능하고 격식 없는 성격"),
  o("mizhu", "미축", "liubei", "xinye", [30, 28, 66, 82, 78], 92, "거부 출신으로 재산을 털어 유비를 도왔다. 살림(정치)이 강점"),
  o("guanping", "관평", "liubei", "xinye", [62, 74, 54, 50, 60], 98, "관우를 따라다닌 젊은 장수. 아직 크는 중이라 중간 정도"),

  // ---------- 유표 (양양, 번성, 강릉, 강하) ----------
  o("liubiao", "유표", "liubiao", "xiangyang", [58, 40, 74, 80, 86], 100, "학자 출신으로 형주를 평화롭게 다스렸지만 결단이 느렸다", true),
  o("caimao", "채모", "liubiao", "xiangyang", [76, 66, 64, 58, 40], 80, "형주 수군을 맡은 권세가. 사람들의 미움을 사서 매력은 낮게"),
  o("kuaiyue", "괴월", "liubiao", "xiangyang", [42, 30, 90, 84, 66], 75, "유표의 형주 평정 계책을 낸 책사. 지력이 높다"),
  o("kuailiang", "괴량", "liubiao", "xiangyang", [36, 24, 84, 86, 68], 75, "어진 정치를 주장한 괴월의 형. 정치가 강점"),
  o("zhangyun", "장윤", "liubiao", "xiangyang", [62, 58, 46, 40, 36], 72, "채모와 함께 수군을 이끈 장수. 무난한 정도"),
  o("wangwei", "왕위", "liubiao", "fancheng", [46, 38, 70, 62, 58], 70, "유표 밑의 모사. 꾀는 있지만 장수로서는 약하다"),
  o("dengyi", "등의", "liubiao", "fancheng", [40, 30, 60, 66, 52], 74, "유표의 종사. 내정을 맡던 관리"),
  o("hansong", "한숭", "liubiao", "jiangling", [30, 20, 72, 78, 66], 70, "유표의 신하. 신중하고 바른 말을 하던 문관"),
  o("huangzhong", "황충", "liubiao", "jiangling", [82, 92, 60, 54, 68], 68, "남쪽을 지키던 노장. 활과 칼에 모두 뛰어나다"),
  o("huangzu", "황조", "liubiao", "jiangxia", [70, 62, 44, 46, 38], 82, "강하태수. 손견을 물리쳤지만 부하를 잘 대우하지 않았다"),
  o("sufei", "소비", "liubiao", "jiangxia", [50, 44, 56, 58, 62], 70, "황조 밑에서 인재를 알아보고 추천하던 장수"),
  o("wenpin", "문빙", "liubiao", "jiangxia", [82, 80, 66, 60, 70], 85, "형주 북쪽을 오래 지킨 믿음직한 장수. 통솔이 강점"),

  // ---------- 조조 (완) ----------
  o("caocao", "조조", "caocao", "wan", [96, 70, 92, 90, 92], 100, "북방을 평정한 난세의 영웅. 무력을 빼면 모두 높게", true),
  o("xiahoudun", "하후돈", "caocao", "wan", [86, 88, 58, 62, 74], 100, "조조의 가장 믿는 장수. 둔전을 열어 백성을 돌보기도 했다"),
  o("xiahouyuan", "하후연", "caocao", "wan", [84, 86, 54, 46, 62], 100, "빠른 기습의 명수. 신중함이 부족해 지력은 보통"),
  o("caoren", "조인", "caocao", "wan", [90, 84, 62, 56, 66], 100, "성을 지키는 데 이름난 장수. 통솔이 강점"),
  o("lidian", "이전", "caocao", "wan", [74, 70, 72, 60, 66], 88, "학문을 좋아하고 겸손했던 장수. 고루 무난하게"),
  o("yujin", "우금", "caocao", "wan", [82, 74, 64, 50, 52], 85, "군율이 엄한 장수. 통솔은 높지만 따르는 이가 적었다"),
  o("yuejin", "악진", "caocao", "wan", [70, 80, 48, 40, 50], 88, "늘 선봉에 서던 작은 체구의 용장"),
  o("xuchu", "허저", "caocao", "wan", [60, 95, 30, 22, 54], 98, "조조를 지킨 힘센 호위 장수. 무력 말고는 낮다"),
  o("chengyu", "정욱", "caocao", "wan", [58, 40, 88, 78, 46], 90, "냉정하고 과감한 책사. 성격이 거칠어 매력은 낮게"),
  o("guojia", "곽가", "caocao", "wan", [44, 20, 96, 70, 76], 92, "기발한 계책으로 조조의 신임을 받은 천재 책사")
];
