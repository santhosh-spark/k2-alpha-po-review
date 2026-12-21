export type SourceType = "Digital" | "Scan";

export type VerifiedOutcome = "Clear" | "Review";

export interface PurchaseOrder {
  id: string;
  version: number;
  source: SourceType;
  sku: string;
  quantity: number;
  unitPrice: number;
  confidence: number;
  verifiedOutcome?: VerifiedOutcome;
}

export interface ApprovedQuote {
  sku: string;
  quantity: number;
  unitPrice: number;
}