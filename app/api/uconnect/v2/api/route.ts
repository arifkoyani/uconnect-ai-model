import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { messages, model = "llama3.1" } = body;

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: "Invalid request payload: 'messages' array is required." },
        { status: 400 }
      );
    }

    const baseUrl = process.env.BASE_URL || "http://localhost:11434/api/chat";

    const payload = {
      model,
      messages,
      stream: false,
    };

    const response = await fetch(baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json(
        {
          error: `Ollama service returned error (${response.status}): ${errorText || response.statusText}`,
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Error in UConnect AI API Route:", error);
    return NextResponse.json(
      {
        error: error?.message || "Failed to communicate with the local Ollama LLM.",
      },
      { status: 500 }
    );
  }
}
