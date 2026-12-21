
"use client";

import { useMemo, useState } from "react";
import { approvedQuote } from "../data/approvedQuote";
import { purchaseOrders } from "../data/purchaseOrders";
import { evaluateRule } from "../logic/evaluation";
import {
  isEligibleForAutoClear,
  RuleId,
} from "../logic/clearanceRules";
import { PurchaseOrder } from "../types";

export default function Home() {
  const [selectedId, setSelectedId] = useState("PO-001");
  const [activeRule, setActiveRule] = useState<RuleId>("rule2");
  const [currentVersion, setCurrentVersion] = useState(1);
  const [openedVersion, setOpenedVersion] = useState(1);
  const [notice, setNotice] = useState("");

  const [draft, setDraft] = useState("");
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftError, setDraftError] = useState("");

  const po009v1: PurchaseOrder = {
    id: "PO-009",
    version: 1,
    source: "Digital",
    sku: "A100",
    quantity: 10,
    unitPrice: 1300,
    confidence: 0.99,
  };

  const po009v2: PurchaseOrder = {
    ...po009v1,
    version: 2,
    quantity: 12,
  };

  const po009Current =
    currentVersion === 1 ? po009v1 : po009v2;

  const orders = [...purchaseOrders, po009Current];

  const selectedPO =
    selectedId === "PO-009"
      ? openedVersion === 1
        ? po009v1
        : po009v2
      : purchaseOrders.find((po) => po.id === selectedId)!;

  const isPO009 = selectedId === "PO-009";

  // PO-006 has a known extraction error discovered by human verification.
  // Keep its extracted value and evaluation data unchanged.
  const isPO006 = selectedId === "PO-006";
  const verifiedOriginalPrice = isPO006 ? 1800 : null;

  // This is the recommendation from the selected automation rule.
  const eligible = isPO009
    ? false
    : isEligibleForAutoClear(
        selectedPO,
        approvedQuote,
        activeRule
      );

  // A separate operational hold prevents a known bad extraction
  // from proceeding, without changing the rule recommendation.
  const operationalHold = isPO006 || isPO009;

  const needsOperatorReview = !eligible || operationalHold;

  const reason = isPO006
    ? "Known extraction error: human verification confirmed ₹1,800 on the original scan, although the extracted price is ₹1,300."
    : isPO009
      ? "PO-009 is held for manual review while a correction is being processed."
      : selectedPO.sku !== approvedQuote.sku
        ? "SKU does not match the approved quote."
        : selectedPO.quantity !== approvedQuote.quantity
          ? "Quantity does not match the approved quote."
          : selectedPO.unitPrice !== approvedQuote.unitPrice
            ? "Unit price does not match the approved quote."
            : activeRule === "rule2" && selectedPO.confidence < 0.9
              ? "Price extraction confidence is below 90%."
              : "All required checks passed.";

  // Evaluation uses only the original eight supplied POs.
  // Do not change this data for the PO-006 operational exception.
  const rule1 = useMemo(
    () => evaluateRule(purchaseOrders, "rule1"),
    []
  );

  const rule2 = useMemo(
    () => evaluateRule(purchaseOrders, "rule2"),
    []
  );

  const scan1 = useMemo(
    () => evaluateRule(purchaseOrders, "rule1", true),
    []
  );

  const scan2 = useMemo(
    () => evaluateRule(purchaseOrders, "rule2", true),
    []
  );

  const percent = (value: number | null) =>
    value === null ? "N/A" : `${value.toFixed(1)}%`;

  function deliverV2() {
    setCurrentVersion(2);
    setNotice(
      "Version 2 delivered. It is now the current version of PO-009."
    );
  }

  function approveOpenedVersion() {
    if (openedVersion !== currentVersion) {
      setNotice(
        `Approval blocked: You opened v${openedVersion}, but v${currentVersion} is the current version.`
      );
      return;
    }

    setNotice(
      `PO-009 v${openedVersion} is still held for manual review.`
    );
  }

  function replayV1() {
    setCurrentVersion((current) => Math.max(current, 2));
    setNotice(
      "Replay received for v1. Current version remains v2; no duplicate PO created."
    );
  }

  async function generateFollowUpDraft() {
    setDraftLoading(true);
    setDraftError("");
    setDraft("");

    try {
      const response = await fetch("/api/draft-follow-up", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          purchaseOrder: selectedPO,
          approvedQuote,
          operationalException: isPO006
            ? {
                type: "KNOWN_SCAN_EXTRACTION_ERROR",
                verifiedOriginalPrice: 1800,
                message:
                  "Human verification confirmed that the original scanned PO shows ₹1,800, while the extracted price is ₹1,300.",
              }
            : null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Draft generation failed."
        );
      }

      setDraft(data.draft);
    } catch (error) {
      setDraftError(
        error instanceof Error
          ? error.message
          : "Draft unavailable. Continue with manual review."
      );
    } finally {
      setDraftLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-slate-950 px-8 py-5 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">
              Procurement Review
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Purchase order validation workspace
            </p>
          </div>

          <span className="rounded-full bg-emerald-400/15 px-4 py-2 text-sm text-emerald-300">
            Active rule: {activeRule === "rule1" ? "Rule 1" : "Rule 2"}
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-6 py-7">

        {/* Rule performance */}
        <section>
          <h2 className="mb-3 text-lg font-semibold">
            Rule performance
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            {[
              {
                name: "Rule 1 · Exact match",
                overall: rule1,
                scans: scan1,
              },
              {
                name: "Rule 2 · Exact match + confidence",
                overall: rule2,
                scans: scan2,
              },
            ].map((rule, index) => (
              <div
                key={rule.name}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold">{rule.name}</h3>

                  <button
                    onClick={() =>
                      setActiveRule(index === 0 ? "rule1" : "rule2")
                    }
                    className={`rounded-lg px-3 py-2 text-sm font-medium ${
                      activeRule === (index === 0 ? "rule1" : "rule2")
                        ? "bg-blue-700 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {activeRule === (index === 0 ? "rule1" : "rule2")
                      ? "Selected"
                      : "Use this rule"}
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">
                      Overall · Auto-clears
                    </p>
                    <p className="mt-1 text-xl font-bold">
                      {rule.overall.autoClears}/{rule.overall.total}
                    </p>
                    <p className="text-sm text-slate-600">
                      {percent(rule.overall.autoClearRate)}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">
                      Overall · Incorrect clears
                    </p>
                    <p className="mt-1 text-xl font-bold">
                      {rule.overall.incorrectClears}/{rule.overall.autoClears}
                    </p>
                    <p className="text-sm text-slate-600">
                      {percent(rule.overall.incorrectClearRate)}
                    </p>
                  </div>

                  <div className="rounded-lg bg-blue-50 p-3">
                    <p className="text-xs text-blue-700">
                      Scans · Auto-clears
                    </p>
                    <p className="mt-1 text-xl font-bold">
                      {rule.scans.autoClears}/{rule.scans.total}
                    </p>
                    <p className="text-sm text-slate-600">
                      {percent(rule.scans.autoClearRate)}
                    </p>
                  </div>

                  <div className="rounded-lg bg-blue-50 p-3">
                    <p className="text-xs text-blue-700">
                      Scans · Incorrect clears
                    </p>
                    <p className="mt-1 text-xl font-bold">
                      {rule.scans.incorrectClears}/{rule.scans.autoClears}
                    </p>
                    <p className="text-sm text-slate-600">
                      {percent(rule.scans.incorrectClearRate)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-2 text-xs text-slate-500">
            Incorrect clear = an auto-cleared PO whose verified
            outcome is Review. Metrics use PO-001 to PO-008 only.
          </p>
        </section>

        {/* Queue and review panel */}
        <section className="grid gap-6 lg:grid-cols-[320px_1fr]">

          <aside className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-lg font-semibold">
              Purchase order queue
            </h2>

            <div className="space-y-2">
              {orders.map((po) => {
                const canClear =
                  po.id === "PO-009"
                    ? false
                    : isEligibleForAutoClear(po, approvedQuote, activeRule);

                const hasSafetyHold = po.id === "PO-006";

                return (
                  <button
                    key={po.id}
                    onClick={() => {
                      setSelectedId(po.id);

                      if (po.id === "PO-009") {
                        setOpenedVersion(currentVersion);
                      }

                      setNotice("");
                      setDraft("");
                      setDraftError("");
                    }}
                    className={`w-full rounded-lg border p-3 text-left ${
                      selectedId === po.id
                        ? "border-blue-600 bg-blue-50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{po.id}</span>

                      <span
                        className={`rounded-full px-2 py-1 text-xs ${
                          hasSafetyHold || !canClear
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {hasSafetyHold
                          ? "Manual hold"
                          : canClear
                            ? "Auto-clear"
                            : "Needs review"}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-slate-500">
                      {po.source} · v{po.version} · {po.sku}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm text-slate-500">
                  Purchase order review
                </p>
                <h2 className="text-2xl font-bold">{selectedPO.id}</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Version {selectedPO.version} · {selectedPO.source} document
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <span
                  className={`rounded-full px-3 py-2 text-sm font-semibold ${
                    eligible
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {eligible ? "Eligible for auto-clear" : "Needs review"}
                </span>

                {operationalHold && (
                  <span className="rounded-full bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-800">
                    Manual review hold
                  </span>
                )}
              </div>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-slate-500">
                    <th className="py-3">Field</th>
                    <th className="py-3">Purchase order</th>
                    <th className="py-3">Approved quote</th>
                    <th className="py-3">Result</th>
                  </tr>
                </thead>

                <tbody>
                  {[
                    ["SKU", selectedPO.sku, approvedQuote.sku],
                    ["Quantity", selectedPO.quantity, approvedQuote.quantity],
                    [
                      "Unit price",
                      `₹${selectedPO.unitPrice.toLocaleString("en-IN")}`,
                      `₹${approvedQuote.unitPrice.toLocaleString("en-IN")}`,
                    ],
                  ].map(([field, actual, expected]) => (
                    <tr key={field} className="border-b">
                      <td className="py-3 font-medium">{field}</td>
                      <td className="py-3">{actual}</td>
                      <td className="py-3">{expected}</td>
                      <td className="py-3">
                        <span
                          className={
                            String(actual) === String(expected)
                              ? "text-emerald-700"
                              : "font-semibold text-red-600"
                          }
                        >
                          {String(actual) === String(expected)
                            ? "Match"
                            : "Mismatch"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 rounded-lg bg-slate-50 p-4">
              <p className="text-sm font-semibold">
                Extraction confidence
              </p>
              <p className="mt-1 text-lg font-bold">
                {(selectedPO.confidence * 100).toFixed(0)}%
              </p>

              <p className="mt-3 text-sm font-semibold">
                Rule recommendation reason
              </p>
              <p className="mt-1 text-sm text-slate-600">{reason}</p>
            </div>

            {isPO006 && (
              <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4">
                <h3 className="font-semibold text-amber-950">
                  Known extraction error · Manual safety hold
                </h3>
                <p className="mt-2 text-sm text-amber-900">
                  Human verification confirmed that the original scanned
                  document shows ₹1,800, while the extracted price is ₹1,300.
                  The extracted values match the quote, but the original
                  document does not.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg bg-white p-3">
                    <p className="text-xs text-slate-500">Extracted price</p>
                    <p className="text-lg font-bold">₹1,300</p>
                  </div>
                  <div className="rounded-lg bg-white p-3">
                    <p className="text-xs text-slate-500">Verified original</p>
                    <p className="text-lg font-bold text-red-700">₹1,800</p>
                  </div>
                </div>
                <p className="mt-3 text-sm font-medium text-amber-950">
                  Do not process automatically. Verify the original and
                  resolve the price discrepancy before proceeding.
                </p>
              </div>
            )}

            {/* AI follow-up */}
            {needsOperatorReview && (
              <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-blue-950">
                      AI-assisted follow-up
                    </h3>
                    <p className="mt-1 text-sm text-blue-800">
                      Generate an editable note using the PO and approved quote.
                    </p>
                  </div>

                  <button
                    onClick={generateFollowUpDraft}
                    disabled={draftLoading}
                    className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {draftLoading ? "Generating..." : "Draft follow-up"}
                  </button>
                </div>

                {draftLoading && (
                  <p className="mt-3 text-sm text-blue-800">
                    AI is preparing your follow-up note...
                  </p>
                )}

                {draftError && (
                  <p className="mt-3 rounded-lg border border-red-200 bg-white p-3 text-sm text-red-700">
                    {draftError}
                  </p>
                )}

                {draft && (
                  <div className="mt-4">
                    <label className="mb-2 block text-sm font-semibold text-blue-950">
                      Editable follow-up draft
                    </label>

                    <textarea
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      rows={7}
                      className="w-full rounded-lg border border-blue-200 bg-white p-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />

                    <p className="mt-2 text-xs text-slate-600">
                      Review and edit this note before sending it to the buyer.
                    </p>

                    <button
                      onClick={() => navigator.clipboard.writeText(draft)}
                      className="mt-3 rounded-lg border border-blue-300 bg-white px-4 py-2 text-sm font-medium text-blue-800 hover:bg-blue-100"
                    >
                      Copy draft
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* PO-009 correction demo */}
            {isPO009 && (
              <div className="mt-6 rounded-xl border border-purple-200 bg-purple-50 p-4">
                <h3 className="font-semibold text-purple-950">
                  PO-009 · Version correction demo
                </h3>

                <p className="mt-1 text-sm text-purple-900">
                  Current version: v{currentVersion} · Opened version: v{openedVersion}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={deliverV2}
                    className="rounded-lg bg-purple-700 px-3 py-2 text-sm font-medium text-white"
                  >
                    Deliver corrected v2
                  </button>

                  <button
                    onClick={approveOpenedVersion}
                    className="rounded-lg border border-purple-300 bg-white px-3 py-2 text-sm font-medium text-purple-900"
                  >
                    Attempt approval of opened version
                  </button>

                  <button
                    onClick={() => {
                      setOpenedVersion(2);
                      setNotice("Opened the latest version, v2.");
                    }}
                    className="rounded-lg border border-purple-300 bg-white px-3 py-2 text-sm font-medium text-purple-900"
                  >
                    Open v2
                  </button>

                  <button
                    onClick={replayV1}
                    className="rounded-lg border border-purple-300 bg-white px-3 py-2 text-sm font-medium text-purple-900"
                  >
                    Replay v1 delivery
                  </button>
                </div>

                <div className="mt-4 rounded-lg bg-white p-3 text-sm">
                  <p><strong>v1:</strong> SKU A100 · Qty 10 · ₹1,300</p>
                  <p><strong>v2:</strong> SKU A100 · Qty 12 · ₹1,300</p>
                  <p className="mt-2 text-slate-600">
                    Only the latest delivered version is current.
                  </p>
                </div>

                {notice && (
                  <p className="mt-3 rounded-lg border border-purple-200 bg-white p-3 text-sm font-medium text-purple-950">
                    {notice}
                  </p>
                )}
              </div>
            )}
          </section>
        </section>
      </div>
    </main>
  );
}
