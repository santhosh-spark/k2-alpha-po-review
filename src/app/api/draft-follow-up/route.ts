
import OpenAI from "openai";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "OpenAI API key is not configured." },
        { status: 500 }
      );
    }

    const {
      purchaseOrder,
      approvedQuote,
      operationalException,
    } = await request.json();

    if (!purchaseOrder || !approvedQuote) {
      return NextResponse.json(
        { error: "Purchase order and approved quote are required." },
        { status: 400 }
      );
    }

    const openai = new OpenAI({
      apiKey,
      timeout: 15000,
      maxRetries: 0,
    });

    const prompt = `
You are a procurement operations assistant.

Prepare a concise, professional follow-up note for the operator.

PURCHASE ORDER:
ID: ${purchaseOrder.id}
Version: ${purchaseOrder.version}
Source: ${purchaseOrder.source}
SKU: ${purchaseOrder.sku}
Quantity: ${purchaseOrder.quantity}
Extracted unit price: ₹${purchaseOrder.unitPrice}
Extraction confidence: ${purchaseOrder.confidence * 100}%

APPROVED QUOTE:
SKU: ${approvedQuote.sku}
Quantity: ${approvedQuote.quantity}
Unit price: ₹${approvedQuote.unitPrice}

OPERATIONAL EXCEPTION:
${
  operationalException
    ? JSON.stringify(operationalException)
    : "None"
}

INSTRUCTIONS:
- Identify mismatches accurately.
- Explain what the operator must verify.
- Suggest clear next steps.
- For low-confidence scans below 90%, recommend checking
  the original document before contacting the buyer.
- If a known extraction error is supplied, clearly distinguish
  the extracted value from the verified original value.
- For PO-006, explain that extracted price is ₹1,300 but
  human verification found ₹1,800 on the original document.
- Do not invent facts.
- Keep the note under 100 words.
- Return only the draft note.
`;

    const response = await openai.responses.create({
      model: "gpt-5.4",
      reasoning: { effort: "none" },
      text: { verbosity: "low" },
      max_output_tokens: 220,
      store: false,
      input: prompt,
    });

    const draft = response.output_text?.trim();

    if (!draft) {
      throw new Error("OpenAI returned an empty response.");
    }

    return NextResponse.json({ draft });

  } catch (error) {
    console.error("OpenAI draft error:", error);

    return NextResponse.json(
      {
        error: "Draft unavailable. Please continue with manual review.",
      },
      { status: 503 }
    );
  }
}
