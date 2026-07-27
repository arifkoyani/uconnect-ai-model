import { NextResponse } from 'next/server';

export async function GET() {
  const url = process.env.OLLAMA_BASE_URL || 'https://starboard-panda-salsa.ngrok-free.dev';

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'ngrok-skip-browser-warning': 'true',
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
      cache: 'no-store',
    });

    const text = await res.text();
    console.log('[Ollama Status Check] Status Code:', res.status);
    console.log('[Ollama Status Check] Full Response:', text.slice(0, 200));

    if (!res.ok) {
      return NextResponse.json({ status: 'offline', reason: `HTTP ${res.status}` });
    }

    // Try to parse as JSON first (endpoint returns [{"data":"Ollama is running"}])
    try {
      const json = JSON.parse(text);

      // Handle array response: [{"data": "Ollama is running"}]
      if (Array.isArray(json)) {
        const isRunning = json.some(
          (item: { data?: string }) =>
            typeof item.data === 'string' && item.data.includes('Ollama is running')
        );
        if (isRunning) {
          return NextResponse.json({ status: 'online' });
        }
      }

      // Handle object response: {"data": "Ollama is running"} or plain string
      if (json?.data?.includes?.('Ollama is running')) {
        return NextResponse.json({ status: 'online' });
      }
    } catch {
      // Not JSON — fall back to plain text check
      if (text.includes('Ollama is running')) {
        return NextResponse.json({ status: 'online' });
      }
    }

    return NextResponse.json({ status: 'offline', reason: 'Ollama not detected in response' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[Ollama Status Check] Fetch Error:', message);
    return NextResponse.json({ status: 'offline', reason: message });
  }
}