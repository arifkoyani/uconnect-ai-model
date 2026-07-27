
'use client';

import { useState, useEffect } from 'react';

export default function OllamaStatus() {
  const [status, setStatus] = useState('checking'); // 'online' | 'offline' | 'checking'

  const checkStatus = async () => {
    try {
      const res = await fetch('/api/ollama-status');
      const data = await res.json();

      if (data.status === 'online') {
        setStatus('online');
      } else {
        setStatus('offline');
      }
    } catch (error) {
      setStatus('offline');
    }
  };

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 w-fit text-xs font-medium">
      {status === 'checking' && (
        <>
          <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
          <span className="text-amber-400">Checking...</span>
        </>
      )}

      {status === 'online' && (
        <>
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-emerald-400">Ollama Active</span>
        </>
      )}

      {status === 'offline' && (
        <>
          <span className="h-2 w-2 rounded-full bg-rose-500" />
          <span className="text-rose-400">Ollama Offline</span>
        </>
      )}
    </div>
  );
}