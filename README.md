# Procurement Review — Purchase Order Validation System

A purchase order (PO) review application that helps distributors validate incoming purchase orders against approved quotes, evaluate automated clearance rules, identify risky approvals, and generate AI-assisted follow-up messages.

**Live Demo:** https://k2-alpha-po-review-mu.vercel.app/

## Overview

The application provides a procurement review workspace where operators can:

- Compare purchase order details against an approved quote.
- Validate SKU, quantity, and unit price.
- Evaluate and compare two automated clearance rules.
- Identify incorrect auto-clear decisions using verified outcomes.
- Handle scan-related extraction errors through manual review holds.
- Simulate purchase order version corrections and prevent stale-version approvals.
- Generate editable AI-assisted follow-up messages.

## Key Features

### 1. Purchase Order Validation

Each purchase order is evaluated against the approved quote using:

- SKU
- Quantity
- Unit price

The application displays field-level comparisons, the active rule recommendation, and the reason for the decision.

### 2. Automated Clearance Rule Comparison

Two clearance strategies are implemented:

**Rule 1 — Exact Match**
- SKU must match.
- Quantity must match.
- Unit price must match.

**Rule 2 — Exact Match + Confidence**
- All three fields must match.
- Extraction confidence must be at least 90%.

The dashboard compares both rules using:

- Auto-cleared purchase orders.
- Total purchase orders.
- Incorrect auto-clears.
- Overall performance.
- Scan-only performance.

An incorrect auto-clear is counted when a purchase order was automatically cleared but its verified outcome is Review.

### 3. Scan Safety and Manual Review

The application distinguishes between automated rule recommendations and operational safety controls.

For example, PO-006 matches the approved quote based on extracted fields, but human verification identified an extraction error: the original scanned document shows a unit price of ₹1,800 instead of the extracted ₹1,300.

The application preserves the original evaluation metrics while placing this purchase order on a separate manual review hold.

Low-confidence scanned documents also require careful verification against the original document.

### 4. Purchase Order Version Handling

PO-009 demonstrates correction and stale-version protection:

1. Open version 1.
2. Deliver corrected version 2.
3. Attempt to approve version 1.
4. Block approval of the outdated version.
5. Open version 2.
6. Replay version 1 and confirm that version 2 remains current.

The version workflow is simulated in browser state for demonstration purposes.

### 5. AI-Assisted Follow-up

Operators can generate an editable follow-up message using OpenAI.

The AI receives the relevant purchase order and approved quote details and generates a message explaining:

- What needs to be checked.
- Which fields differ.
- Whether the original scanned document should be verified.
- The recommended next steps.

The application also supports copying the generated message.

API failures are handled gracefully, allowing operators to continue manual review.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend API | Next.js Route Handler |
| AI Integration | OpenAI API |
| Deployment | Vercel |
| Version Control | Git, GitHub |

## Architecture

```text
Purchase Order Queue
        |
        v
Purchase Order Review UI
        |
        v
Clearance Rule Evaluation
        |
        +----------------------+
        |                      |
        v                      v
Approved Quote          Rule Performance
Comparison              Evaluation
        |                      |
        +----------+-----------+
                   |
                   v
             Review Decision
                   |
          +--------+--------+
          |                 |
          v                 v
     Manual Review     Auto-Clear
          |
          v
     Draft Follow-up
          |
          v
     Next.js API Route
          |
          v
       OpenAI API
          |
          v
    Editable AI Draft
```

## Local Setup

### Prerequisites

- Node.js
- npm
- OpenAI API key

### 1. Clone the repository

```bash
git clone https://github.com/santhosh-spark/k2-alpha-po-review.git
cd k2-alpha-po-review
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
OPENAI_API_KEY=your_openai_api_key
```

Keep this key private. Never commit `.env.local` to GitHub.

### 4. Run the development server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### 5. Create a production build

```bash
npm run build
```

## Deployment

The application is deployed on Vercel and connected to the GitHub repository.

Production environment variable:

```text
OPENAI_API_KEY
```

The OpenAI API key is accessed server-side through the Next.js API route and is not exposed in the browser.

## Important Implementation Notes

- Purchase order data and approved quote data are provided as application sample data.
- PO-009 version correction is a browser-state simulation, not a persistent database workflow.
- Rule evaluation uses verified outcomes to calculate incorrect auto-clears.
- Operational manual holds are kept separate from automated rule evaluation.
- AI follow-up generation depends on the configured OpenAI API key and network availability.

## Project Links

- **Live Application:** https://k2-alpha-po-review-mu.vercel.app/
- **GitHub Repository:** https://github.com/santhosh-spark/k2-alpha-po-review

---

Built as a procurement workflow and purchase order validation assignment.