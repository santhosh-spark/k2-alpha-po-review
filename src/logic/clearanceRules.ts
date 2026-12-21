import { PurchaseOrder, ApprovedQuote } from "../types";

export type RuleId = "rule1" | "rule2";

export interface ClearanceRule {
  id: RuleId;
  name: string;
  description: string;
}

export const clearanceRules: ClearanceRule[] = [
  {
    id: "rule1",
    name: "Rule 1 — Exact Match",
    description: "SKU, quantity and unit price must match the quote.",
  },
  {
    id: "rule2",
    name: "Rule 2 — Exact Match + Confidence",
    description: "Exact match plus price extraction confidence of at least 90%.",
  },
];

export function isEligibleForAutoClear(
  po: PurchaseOrder,
  quote: ApprovedQuote,
  ruleId: RuleId
): boolean {
  const exactMatch =
    po.sku === quote.sku &&
    po.quantity === quote.quantity &&
    po.unitPrice === quote.unitPrice;

  if (!exactMatch) {
    return false;
  }

  if (ruleId === "rule2") {
    return po.confidence >= 0.9;
  }

  return true;
}