export type MaoInput = {
  arv: number;
  repairEstimate: number;
  investorRulePercent: number;
  assignmentFee: number;
  closingCosts: number;
};

export type MaoResult = {
  investorRulePercent: number;
  maxAllowableOffer: number;
  spread: number;
};

export function calculateMao(input: MaoInput): MaoResult {
  const investorRulePercent =
    input.investorRulePercent > 1 ? input.investorRulePercent / 100 : input.investorRulePercent;
  const maxAllowableOffer =
    input.arv * investorRulePercent -
    input.repairEstimate -
    input.assignmentFee -
    input.closingCosts;
  const spread = input.arv - input.repairEstimate - maxAllowableOffer;

  return {
    investorRulePercent,
    maxAllowableOffer: roundMoney(maxAllowableOffer),
    spread: roundMoney(spread)
  };
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}
