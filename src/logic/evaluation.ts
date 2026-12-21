import { PurchaseOrder } from "../types";
import {
  isEligibleForAutoClear,
  RuleId,
} from "./clearanceRules";

export interface EvaluationMetrics {
  autoClears: number;
  total: number;
  incorrectClears: number;
  autoClearRate: number | null;
  incorrectClearRate: number | null;
}

export function evaluateRule(
  orders: PurchaseOrder[],
  ruleId: RuleId,
  scansOnly = false
): EvaluationMetrics {
  const eligibleOrders = scansOnly
    ? orders.filter((po) => po.source === "Scan")
    : orders;

  const autoClearedOrders = eligibleOrders.filter((po) =>
    isEligibleForAutoClear(
      po,
      { sku: "A100", quantity: 10, unitPrice: 1300 },
      ruleId
    )
  );

  const incorrectClears = autoClearedOrders.filter(
    (po) => po.verifiedOutcome === "Review"
  );

  return {
    autoClears: autoClearedOrders.length,
    total: eligibleOrders.length,
    incorrectClears: incorrectClears.length,

    autoClearRate:
      eligibleOrders.length === 0
        ? null
        : (autoClearedOrders.length / eligibleOrders.length) * 100,

    incorrectClearRate:
      autoClearedOrders.length === 0
        ? null
        : (incorrectClears.length / autoClearedOrders.length) * 100,
  };
}