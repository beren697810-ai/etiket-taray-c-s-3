import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Bot, Copy, RotateCcw, Send, User } from "lucide-react";
import { ChatMessage, ProductRecord } from "../types";

interface ProductAssistantProps {
  barcode: string;
  product: ProductRecord;
  suggestedQuestions: string[];
  queuedQuestion: string | null;
  onQueuedQuestionConsumed: () => void;
  onNotify?: (text: string, tone?: "success" | "error" | "info") => void;
  fullHeight?: boolean;
}

const DEFAULT_SUGGESTIONS = [
  "İçindekiler listesindeki maddeler ne anlama geliyor?",
  "Bu üründe alerjen veya katkı maddesi var mı?",
  "Nasıl saklanmalı ve tüketirken nelere dikkat edilmeli?",
  "Çocuklar veya hassas bireyler için uygun mu?",
];

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split("\n");
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <React.Fragment key={lineIdx}>
        {parts.map((part, partIdx) => {
          if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
            return (
              <strong key={partIdx} className="font-semibold text-slate-900">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <React.Fragment key={partIdx}>{part}</React.Fragment>;
        })}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

export function ProductAssistant({
  barcode,
  product,
  suggestedQuestions,
  queuedQuestion,
  onQueuedQuestionConsumed,
  onNotify,
  fullHeight = false,
}: ProductAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages([]);
    setInput("");
    setIsStreaming(false);
  }, [barcode]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const copyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify?.("Yanıt panoya kopyalandı", "success");
    } catch {
      onNotify?.("Kopyalama desteklenmiyor", "error");
    }
  };

  const sendMessage = async (rawText: string) => {
    const question = rawText.trim();
    if (!question || isStreaming) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: question,
    };
    const modelMsgId = `m-${Date.now() + 1}`;
    const placeholderModelMsg: ChatMessage = {
      id: modelMsgId,
      role: "model",
      text: "",
    };

    const historyForApi = messages
      .filter((m) => !m.isError && m.text.trim().length > 0)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg, placeholderModelMsg]);
    setInput("");
    setIsStreaming(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barcode,
          title: product.title,
          desc: product.desc,
          history: historyForApi,
          message: question,
        }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || "Yapay zeka yanıtı alınamadı.");
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Yanıt akışı okunamadı.");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const event of events) {
          const line = event.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          const payloadStr = line.slice(6);
          try {
            const payload = JSON.parse(payloadStr) as {
              text?: string;
              error?: string;
              done?: boolean;
            };
            if (payload.error) {
              throw new Error(payload.error);
            }
            if (payload.text) {
              accumulated += payload.text;
              setMessages((prev) =>
                prev.map((m) => (m.id === modelMsgId ? { ...m, text: accumulated } : m))
              );
            }
          } catch (parseErr) {
            if (
              parseErr instanceof Error &&
              parseErr.message !== "Unexpected end of JSON input"
            ) {
              throw parseErr;
            }
          }
        }
      }

      if (!accumulated.trim()) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === modelMsgId
              ? { ...m, text: "Yanıt oluşturulamadı. Lütfen tekrar deneyin.", isError: true }
              : m
          )
        );
      }
    } catch (err) {
      const errorText = err instanceof Error ? err.message : "Bir hata oluştu.";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === modelMsgId ? { ...m, text: errorText, isError: true } : m
        )
      );
    } finally {
      setIsStreaming(false);
    }
  };

  useEffect(() => {
    if (queuedQuestion && !isStreaming) {
      const q = queuedQuestion;
      onQueuedQuestionConsumed();
      sendMessage(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queuedQuestion]);

  const activeSuggestions =
    suggestedQuestions.length > 0 ? suggestedQuestions : DEFAULT_SUGGESTIONS;

  return (
    <div
      className={`bg-white rounded-[22px] border border-slate-200/80 shadow-xs flex flex-col overflow-hidden ${
        fullHeight ? "h-full min-h-[480px]" : "h-[460px]"
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 truncate">
              AI Ürün Asistanı
            </h3>
            <p className="text-[11px] text-slate-500 truncate">{product.title}</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => setMessages([])}
            disabled={isStreaming}
            className="min-h-[36px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 text-[11px] font-medium text-slate-600 transition-all inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3 h-3" />
            Temizle
          </button>
        )}
      </div>

      {/* Chat Feed */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-3.5 space-y-3.5">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              <span className="font-semibold text-slate-900">{product.title}</span> hakkında
              içindekilerin anlamlarını, E-kodlarını veya merak ettiğiniz her soruyu sorun:
            </p>
            <div className="space-y-2">
              {activeSuggestions.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="w-full min-h-[44px] text-left px-3.5 py-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/80 hover:bg-teal-50/70 hover:border-teal-300 active:scale-[0.98] text-xs font-medium text-slate-800 transition-all cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "model" && (
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      msg.isError ? "bg-rose-50 text-rose-600" : "bg-teal-50 text-teal-700"
                    }`}
                  >
                    {msg.isError ? <AlertCircle className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                  </div>
                )}

                <div className="max-w-[84%] space-y-1">
                  <div
                    className={`rounded-[18px] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      msg.role === "user"
                        ? "bg-teal-700 text-white rounded-br-md"
                        : msg.isError
                        ? "bg-rose-50 border border-rose-200 text-rose-800 rounded-bl-md"
                        : "bg-slate-100/90 text-slate-800 rounded-bl-md"
                    }`}
                  >
                    {msg.text ? (
                      <div className="break-words select-text">{renderFormattedText(msg.text)}</div>
                    ) : (
                      <span className="text-slate-400 text-xs">Yanıt hazırlanıyor...</span>
                    )}
                  </div>

                  {msg.role === "model" && !msg.isError && msg.text && !isStreaming && (
                    <button
                      type="button"
                      onClick={() => copyMessage(msg.text)}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-600 px-1 py-0.5 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      Kopyala
                    </button>
                  )}
                </div>

                {msg.role === "user" && (
                  <div className="w-7 h-7 rounded-xl bg-slate-200/80 text-slate-600 flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Quick Chips when chat active */}
      {messages.length > 0 && activeSuggestions.length > 0 && !isStreaming && (
        <div className="px-3 py-2 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {activeSuggestions.slice(0, 3).map((q, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => sendMessage(q)}
              className="min-h-[34px] px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200/70 active:scale-95 text-[11px] text-slate-700 font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-3 border-t border-slate-100 flex items-center gap-2 shrink-0 bg-white"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isStreaming}
          placeholder="Bu ürün hakkında bir soru sorun..."
          aria-label="Asistana soru sor"
          className="flex-1 min-h-[44px] px-3.5 py-2 text-sm bg-slate-100/80 border border-transparent rounded-2xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 transition-all"
        />
        <button
          type="submit"
          disabled={isStreaming || !input.trim()}
          aria-label="Gönder"
          className="min-h-[44px] min-w-[44px] rounded-2xl bg-teal-700 hover:bg-teal-800 active:scale-95 disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center transition-all shrink-0 cursor-pointer disabled:cursor-not-allowed"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
