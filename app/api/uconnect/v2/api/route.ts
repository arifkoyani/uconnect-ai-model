import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { messages, model = "llama3.1", stream = false } = body;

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
      stream,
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

    // Non-streaming: return JSON as before
    if (!stream) {
      const data = await response.json();
      return NextResponse.json(data);
    }

    // Streaming: pipe Ollama's newline-delimited JSON chunks to the client
    if (!response.body) {
      return NextResponse.json(
        { error: "No response body from Ollama stream." },
        { status: 502 }
      );
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const readable = new ReadableStream({
      async start(controller) {
        const reader = response.body!.getReader();
        let buffer = "";

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              // Flush any remaining buffer
              if (buffer.trim()) {
                controller.enqueue(encoder.encode(buffer.trim() + "\n"));
              }
              controller.close();
              break;
            }

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            // Keep the last incomplete line in the buffer
            buffer = lines.pop() || "";

            for (const line of lines) {
              if (line.trim()) {
                controller.enqueue(encoder.encode(line.trim() + "\n"));
              }
            }
          }
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error: any) {
    console.error("Error in UConnect AI API Route:", error);
    return NextResponse.json(
      {
        error:
          error?.message || "Failed to communicate with the local Ollama LLM.",
      },
      { status: 500 }
    );
  }
}

