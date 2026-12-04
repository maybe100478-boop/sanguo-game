// ★ 내정과 정산의 숫자. 해 보면서 여기만 고쳐 조정한다 (6단계에서 다듬기).

export const START = { year: 201, month: 1 } as const;

/** 내정 명령 하나에 드는 금 */
export const DEV_COST = 40;

/**
 * 내정 수치가 오르는 양 = 알맞은 능력치 ÷ divisor × (1 - 지금 수치 ÷ cap). 높을수록 잘 안 오른다.
 * 2026-12-04: 추천대로만 해도 1년이면 꽉 차서 늦췄다 (신야 평균: 1년 63, 2년 78, 3년 93).
 */
export const DEV = { divisor: 22, cap: 110, min: 1 } as const;

/** 징병: 모이는 병력 = base + 통솔 × perLead. 금은 병력 perGold명마다 1. 치안이 orderLoss 내려간다 */
export const DRAFT = { base: 200, perLead: 5, perGold: 5, orderLoss: 3 } as const;

/** 포상: 금을 주고 충성을 올린다 (바로 처리, 명령을 쓰지 않음) */
export const REWARD = { cost: 50, loyalty: 8 } as const;

/** 매달 금 수입 = 상업 × perTrade × (치안 보정). 치안 보정 = orderBase + 치안 ÷ orderDivisor */
export const INCOME = { perTrade: 3, orderBase: 0.6, orderDivisor: 250 } as const;

/** 수확하는 달과 양: 군량 = 농업 × food, 금 = 농업 × gold */
export const HARVEST = { months: [3, 9], food: 50, gold: 2 } as const;

/** 병력이 매달 먹는 군량 = 병력 ÷ perFood (올림). 모자라면 병력의 hungerLoss 만큼 흩어진다 */
export const UPKEEP = { perFood: 40, hungerLoss: 0.1 } as const;
