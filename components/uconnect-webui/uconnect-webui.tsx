"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Bot,
  User,
  Trash2,
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  AlertCircle,
  ChevronDown,
  Terminal,
  Code2,
  MessageSquare,
  Zap,
} from "lucide-react";
import OlamaStatus from "./OlamaStatus/OlamaStatus";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const SAMPLE_PROMPTS = [
  {
    icon: Code2,
    title: "Write a React Hook",
    prompt: "Write a custom React hook for managing localStorage state with TypeScript types.",
  },
  {
    icon: Terminal,
    title: "Explain a Tech Concept",
    prompt: "Explain how vector embeddings and RAG work in simple terms.",
  },
  {
    icon: MessageSquare,
    title: "Draft an Email",
    prompt: "Draft a professional email proposing a new AI feature to stakeholders.",
  },
  {
    icon: Zap,
    title: "Optimize SQL Query",
    prompt: "How can I optimize a slow SQL query with multiple JOINs and index strategies?",
  },
];

const AVAILABLE_MODELS = [
  { id: "gemma3:1b", name: "gemma3:1b", badge: "Default" },
  { id: "llama3.2", name: "Llama 3.2", badge: "Fast" },
  { id: "mistral", name: "Mistral 7B", badge: "General" },
  { id: "codellama", name: "CodeLlama", badge: "Code" },
  { id: "deepseek-r1", name: "DeepSeek R1", badge: "Reasoning" },
  { id: "gemma2", name: "Gemma 2", badge: "Google" },
];

export default function UconnectWebUI() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [selectedModel, setSelectedModel] = useState("qwen2.5-coder:7b");
  const [customModel, setCustomModel] = useState("");
  const [isCustomModel, setIsCustomModel] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Auto-resize textarea based on input content
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        200
      )}px`;
    }
  }, [input]);

  const activeModel = isCustomModel ? customModel || "qwen2.5-coder:7b" : selectedModel;

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || isLoading) return;

    setError(null);
    setInput("");

    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: query,
      timestamp: new Date(),
    };

    const assistantMessageId = (Date.now() + 1).toString();

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      // Prepare payload for target API route
      const payload = {
        model: activeModel,
        messages: newMessages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        stream: true,
      };

      const res = await fetch("/api/uconnect/v2/api", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(
          errorData.error || `HTTP ${res.status}: Failed to fetch response.`
        );
      }

      if (!res.body) {
        throw new Error("No response body received from server.");
      }

      // Create an empty assistant message and stream content into it
      const assistantMessage: Message = {
        id: assistantMessageId,
        role: "assistant",
        content: "",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;

          try {
            const parsed = JSON.parse(line);
            const token = parsed.message?.content || "";

            if (token) {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantMessageId
                    ? { ...msg, content: msg.content + token }
                    : msg
                )
              );
            }

            // If Ollama signals done, stop
            if (parsed.done) {
              break;
            }
          } catch {
            // Skip malformed JSON lines
          }
        }
      }
    } catch (err: any) {
      console.error("Error asking Ollama:", err);
      setError(
        err.message ||
        "Could not connect to the local Ollama server. Make sure Ollama is running at http://localhost:11434."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const clearChat = () => {
    setMessages([]);
    setError(null);
  };

  return (
    <div className="flex flex-col h-screen w-full bg-zinc-950 text-zinc-100 font-sans selection:bg-zinc-800 selection:text-white">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-20">
        <div className="flex items-center space-x-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base font-semibold tracking-tight text-white">
                UCONNECT AI
              </h1>
              <OlamaStatus />``
            </div>
            <p className="text-xs text-zinc-400">
              Target API:{" "}
              <code className="text-zinc-300 font-mono text-[11px]">
                /api/uconnect/v2/api
              </code>
            </p>
          </div>
        </div>

        {/* Right Header Controls */}
        <div className="flex items-center space-x-3">
          {/* Model Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center space-x-2 px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900/90 text-xs text-zinc-200 hover:border-zinc-700 hover:bg-zinc-800/80 transition"
            >
              <span className="text-zinc-400">Model:</span>
              <span className="font-medium text-white">{activeModel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl p-1.5 z-30">
                <div className="text-[10px] uppercase font-semibold text-zinc-500 px-2 py-1">
                  Preset Models
                </div>
                {AVAILABLE_MODELS.map((model) => (
                  <button
                    key={model.id}
                    onClick={() => {
                      setSelectedModel(model.id);
                      setIsCustomModel(false);
                      setIsDropdownOpen(false);
                    }}
                    className={`flex items-center justify-between w-full px-2.5 py-1.5 text-xs rounded-lg transition ${!isCustomModel && selectedModel === model.id
                      ? "bg-indigo-600 text-white font-medium"
                      : "text-zinc-300 hover:bg-zinc-800 hover:text-white"
                      }`}
                  >
                    <span>{model.name}</span>
                    <span className="text-[10px] opacity-70 px-1.5 py-0.5 rounded bg-black/20">
                      {model.badge}
                    </span>
                  </button>
                ))}

                <div className="border-t border-zinc-800 my-1 pt-1">
                  <div className="text-[10px] uppercase font-semibold text-zinc-500 px-2 py-1">
                    Custom Model Name
                  </div>
                  <div className="p-1">
                    <input
                      type="text"
                      placeholder="e.g. mistral:instruct"
                      value={customModel}
                      onChange={(e) => {
                        setCustomModel(e.target.value);
                        setIsCustomModel(true);
                      }}
                      className="w-full px-2 py-1 text-xs rounded bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Clear Chat */}
          {messages.length > 0 && (
            <button
              onClick={clearChat}
              title="Clear chat"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900/90 text-xs text-zinc-400 hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/10 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto px-4 py-6 md:px-0">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Welcome Screen */}
          {messages.length === 0 && (
            <div className="py-12 flex flex-col items-center text-center space-y-8">
              <div className="flex flex-col items-center space-y-3">
                <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 text-indigo-400 shadow-inner">
                  <Bot className="w-10 h-10" />
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  What can I help you with today?
                </h2>
                <p className="text-sm text-zinc-400 max-w-md">
                  Connected to your local Ollama server running{" "}
                  <code className="text-indigo-300 font-mono bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800">
                    {activeModel}
                  </code>
                </p>
              </div>

              {/* Sample Prompts Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl pt-4">
                {SAMPLE_PROMPTS.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(item.prompt)}
                      className="group flex flex-col items-start p-4 rounded-xl border border-zinc-800/80 bg-zinc-900/50 hover:bg-zinc-900 hover:border-zinc-700 text-left transition duration-200 shadow-sm"
                    >
                      <div className="flex items-center space-x-2 text-zinc-300 group-hover:text-indigo-400 transition">
                        <Icon className="w-4 h-4" />
                        <span className="text-xs font-semibold">
                          {item.title}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-zinc-400 group-hover:text-zinc-300 line-clamp-2">
                        "{item.prompt}"
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Messages Stream */}
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 text-sm ${msg.role === "user" ? "justify-end" : "justify-start"
                }`}
            >
              {msg.role === "assistant" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`relative group max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${msg.role === "user"
                  ? "bg-indigo-600 text-white rounded-br-none"
                  : "bg-zinc-900 border border-zinc-800/90 text-zinc-200 rounded-bl-none"
                  }`}
              >
                <div className="whitespace-pre-wrap leading-relaxed">
                  {msg.content}
                </div>

                {/* Message Meta & Action Bar */}
                <div className="mt-2 flex items-center justify-between text-[10px] text-zinc-400 pt-1 border-t border-white/10">
                  <span>
                    {msg.timestamp.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  {msg.role === "assistant" && (
                    <button
                      onClick={() => handleCopy(msg.content, msg.id)}
                      className="flex items-center space-x-1 opacity-60 hover:opacity-100 transition"
                      title="Copy message"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {msg.role === "user" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-300 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {/* Loading Skeleton */}
          {isLoading && (
            <div className="flex gap-3 text-sm justify-start">
              <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mt-0.5">
                <Bot className="w-4 h-4 animate-pulse" />
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl rounded-bl-none px-4 py-3 text-zinc-400 flex items-center space-x-2">
                <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
                <span className="text-xs">Thinking...</span>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="flex items-start space-x-3 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 text-xs">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1 space-y-1">
                <p className="font-semibold text-red-200">
                  API Request Failed
                </p>
                <p className="leading-relaxed opacity-90">{error}</p>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input Bar Footer */}
      <footer className="p-4 border-t border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-3xl mx-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="relative flex items-end rounded-2xl border border-zinc-800 bg-zinc-900/90 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500/50 shadow-lg transition duration-200 p-2"
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Message ${activeModel}... (Shift+Enter for newline)`}
              className="w-full resize-none bg-transparent px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none max-h-48 scrollbar-thin"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="flex-shrink-0 flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-30 disabled:hover:bg-indigo-600 transition"
              title="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <div className="flex items-center justify-between text-[11px] text-zinc-500 px-2 mt-2">
            <span>Model: {activeModel}</span>
            <span>Press Enter to send</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
