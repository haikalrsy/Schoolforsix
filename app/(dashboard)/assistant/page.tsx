"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Bot, Send, Sparkles, Lightbulb, ChevronRight, RotateCcw,
  Shield, Database, AlertCircle, TrendingUp, Award, Wrench, Users,
  Copy, Check, MessageSquare, PlusCircle, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { SchoolMindResponse } from "@/types/ai";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AcademicTrendChart } from "@/components/dashboard/academic-trend-chart";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  structuredResponse?: SchoolMindResponse;
  isLoading?: boolean;
  error?: string;
  timestamp: Date;
}

const SUGGESTED_PROMPTS = [
  { icon: Users, text: "Berapa jumlah siswa aktif dan sebarannya per kelas?", category: "Siswa" },
  { icon: TrendingUp, text: "Bagaimana tren rata-rata nilai akademik selama 5 semester terakhir?", category: "Akademik" },
  { icon: Wrench, text: "Fasilitas apa yang paling sering dilaporkan rusak dan butuh penanganan segera?", category: "Sarpras" },
  { icon: Award, text: "Bagaimana distribusi prestasi siswa berdasarkan kategori dan tingkat kejuaraan?", category: "Prestasi" },
  { icon: TrendingUp, text: "Mata pelajaran apa yang memiliki rata-rata nilai terendah semester ini?", category: "Akademik" },
  { icon: Wrench, text: "Berapa banyak laporan kerusakan yang masih berstatus pending?", category: "Sarpras" },
];

function IntentBadge({ intent }: { intent: string }) {
  const map: Record<string, { label: string; variant: "indigo" | "success" | "warning" | "secondary" }> = {
    student_statistics: { label: "Data Siswa", variant: "indigo" },
    academic_trend: { label: "Tren Akademik", variant: "success" },
    facility_summary: { label: "Fasilitas", variant: "warning" },
    achievement_data: { label: "Prestasi", variant: "secondary" },
    general: { label: "Umum", variant: "secondary" },
    fallback_no_api_key: { label: "Mode Demo", variant: "warning" },
  };
  const cfg = map[intent] || { label: intent, variant: "secondary" as const };
  return <Badge variant={cfg.variant} className="text-[10px]">{cfg.label}</Badge>;
}

function SourceChip({ type, name, count }: { type: string; name: string; count?: number }) {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
      <Database className="h-3 w-3 text-indigo-500" />
      <span>{name}</span>
      {count !== undefined && <span className="text-indigo-600 font-bold">({count} baris)</span>}
    </div>
  );
}

function AssistantMessage({ msg }: { msg: ChatMessage }) {
  const [copied, setCopied] = useState(false);
  const r = msg.structuredResponse;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(r?.answer || msg.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (msg.error) {
    return (
      <div className="flex gap-2 items-start">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950">
          <AlertCircle className="h-4 w-4" />
        </div>
        <div className="rounded-xl rounded-tl-sm border border-rose-200/80 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {msg.error}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2.5 items-start group">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xs">
        <Sparkles className="h-3.5 w-3.5" />
      </div>
      <div className="flex-1 space-y-2.5 min-w-0">
        {/* Answer */}
        <div className="rounded-xl rounded-tl-sm bg-white border border-slate-200/80 dark:border-slate-800 dark:bg-slate-900 px-4 py-3 text-xs leading-relaxed text-slate-800 dark:text-slate-200 shadow-xs">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              strong: ({ children }) => <strong className="font-semibold text-slate-900 dark:text-white">{children}</strong>,
              em: ({ children }) => <em className="italic text-slate-600">{children}</em>,
              ul: ({ children }) => <ul className="list-disc ml-4 space-y-0.5 mt-1">{children}</ul>,
              li: ({ children }) => <li className="text-slate-700 dark:text-slate-300">{children}</li>,
              p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
              code: ({ children }) => <code className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-indigo-600 dark:text-indigo-400 font-mono">{children}</code>,
            }}
          >
            {r?.answer || msg.content}
          </ReactMarkdown>
        </div>

        {/* AI Insights */}
        {r?.insights && r.insights.length > 0 && (
          <div className="space-y-1">
            {r.insights.map((insight, i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 px-3 py-2 text-xs text-indigo-800 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900/60">
                <Lightbulb className="h-3.5 w-3.5 shrink-0 mt-0.5 text-indigo-500" />
                <span>{insight}</span>
              </div>
            ))}
          </div>
        )}

        {/* Visualization (academic trend chart) */}
        {r?.visualization && r.visualization.type === "line" && r.visualization.series.length > 0 && (
          <Card className="border border-slate-200/70">
            <CardContent className="p-4">
              <div className="text-xs font-semibold text-slate-800 dark:text-white mb-3">{r.visualization.title}</div>
              <AcademicTrendChart
                labels={r.visualization.labels}
                mipaSeries={r.visualization.series[0]?.data}
                ipsSeries={r.visualization.series[1]?.data}
              />
            </CardContent>
          </Card>
        )}

        {/* Limitations */}
        {r?.limitations && r.limitations.length > 0 && (
          <div className="text-[11px] text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 rounded-lg px-3 py-2 flex items-start gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>{r.limitations.join(" · ")}</span>
          </div>
        )}

        {/* Metadata footer */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {r?.intent && <IntentBadge intent={r.intent} />}
          {r?.sources.map((s, i) => (
            <SourceChip key={i} type={s.type} name={s.name} count={s.count} />
          ))}
          <div className="ml-auto flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={copyToClipboard}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
              {copied ? "Tersalin" : "Salin"}
            </button>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-slate-300 dark:text-slate-600">
            <Shield className="h-3 w-3 text-emerald-400" />
            <span>xAI Grok · Terverifikasi</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const sendMessage = useCallback(async (messageText?: string) => {
    const text = (messageText || inputValue).trim();
    if (!text || isProcessing) return;

    setInputValue("");
    setIsProcessing(true);

    const userMsg: ChatMessage = {
      id: `user_${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date(),
    };
    const loadingMsg: ChatMessage = {
      id: `loading_${Date.now()}`,
      role: "assistant",
      content: "",
      isLoading: true,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg, loadingMsg]);

    // Build history from previous messages (max 6 turns)
    const historyMessages = messages
      .filter((m) => !m.isLoading)
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.structuredResponse?.answer || m.content }));

    try {
      const res = await fetch("/api/v1/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history: historyMessages }),
      });

      const json = await res.json();

      setMessages((prev) => {
        const withoutLoading = prev.filter((m) => !m.isLoading);
        const assistantMsg: ChatMessage = {
          id: `assistant_${Date.now()}`,
          role: "assistant",
          content: json.data?.answer || "Respons tidak valid.",
          structuredResponse: json.success ? json.data : undefined,
          error: !json.success ? json.error : undefined,
          timestamp: new Date(),
        };
        return [...withoutLoading, assistantMsg];
      });
    } catch {
      setMessages((prev) => {
        const withoutLoading = prev.filter((m) => !m.isLoading);
        return [...withoutLoading, {
          id: `error_${Date.now()}`,
          role: "assistant",
          content: "",
          error: "Koneksi ke layanan AI gagal. Silakan coba lagi.",
          timestamp: new Date(),
        }];
      });
    } finally {
      setIsProcessing(false);
      inputRef.current?.focus();
    }
  }, [inputValue, isProcessing, messages]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearConversation = () => {
    setMessages([]);
  };

  const isEmptyConversation = messages.length === 0;

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] max-h-[900px]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-4 mb-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              SchoolMind AI Assistant
              <Badge variant="indigo" className="gap-1 text-[10px]">
                <Sparkles className="h-2.5 w-2.5" />
                xAI Grok
              </Badge>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tanya apapun tentang data sekolah dalam Bahasa Indonesia · Berbasis data terverifikasi
            </p>
          </div>
        </div>
        {!isEmptyConversation && (
          <Button variant="ghost" size="sm" onClick={clearConversation} className="gap-1.5 text-slate-500">
            <PlusCircle className="h-3.5 w-3.5" />
            Percakapan Baru
          </Button>
        )}
      </div>

      {/* Chat Messages Area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {isEmptyConversation ? (
          /* Welcome State */
          <div className="flex flex-col items-center justify-center h-full py-8 space-y-6">
            <div className="text-center space-y-2">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 mx-auto dark:bg-indigo-950 dark:text-indigo-300">
                <Bot className="h-7 w-7" />
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Halo! Saya SchoolMind AI
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                Ajukan pertanyaan berbasis data tentang kondisi akademik, sarana, prestasi, dan operasional sekolah.
                Saya akan menjawab berdasarkan data terverifikasi dari basis data sekolah.
              </p>
            </div>

            <div className="w-full max-w-lg space-y-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block text-center">
                Pertanyaan yang dapat Anda ajukan:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SUGGESTED_PROMPTS.map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => sendMessage(prompt.text)}
                    disabled={isProcessing}
                    className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3 text-left hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-indigo-700 transition-all group disabled:opacity-50"
                  >
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100 dark:bg-indigo-950/60 transition-colors">
                      <prompt.icon className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <span className="block text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wide mb-0.5">
                        {prompt.category}
                      </span>
                      <span className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
                        {prompt.text}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Active Conversation */
          <div className="space-y-5 py-2">
            {messages.map((msg) => (
              <div key={msg.id}>
                {msg.role === "user" ? (
                  <div className="flex justify-end">
                    <div className="max-w-[75%] rounded-xl rounded-tr-sm bg-indigo-600 px-4 py-2.5 text-xs text-white shadow-xs">
                      {msg.content}
                    </div>
                  </div>
                ) : msg.isLoading ? (
                  <div className="flex gap-2.5 items-start">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                      <Sparkles className="h-3.5 w-3.5" />
                    </div>
                    <div className="rounded-xl rounded-tl-sm bg-white border border-slate-200/80 dark:border-slate-800 dark:bg-slate-900 px-4 py-3 shadow-xs">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                        <span>SchoolMind sedang menganalisis data sekolah...</span>
                      </div>
                      <div className="mt-2 flex gap-1">
                        {[0, 0.2, 0.4].map((delay) => (
                          <span
                            key={delay}
                            className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce"
                            style={{ animationDelay: `${delay}s` }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <AssistantMessage msg={msg} />
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="mt-4 border-t border-slate-100 dark:border-slate-900 pt-4">
        <div className="flex items-end gap-2">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Tanya tentang kondisi akademik, fasilitas, prestasi siswa... (Enter untuk kirim)"
              rows={2}
              disabled={isProcessing}
              className="w-full resize-none rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs text-slate-800 shadow-xs placeholder:text-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-500 disabled:opacity-60"
            />
            <div className="absolute right-3 bottom-2.5 text-[10px] text-slate-300">
              Shift+Enter = baris baru
            </div>
          </div>
          <Button
            onClick={() => sendMessage()}
            disabled={!inputValue.trim() || isProcessing}
            className="shrink-0 bg-indigo-600 hover:bg-indigo-700 h-[70px] w-11 rounded-xl"
            size="icon"
          >
            {isProcessing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
        <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-400">
          <Shield className="h-3 w-3 text-emerald-500" />
          <span>Dijawab berdasarkan data terverifikasi · Tidak memuat data pribadi yang tidak relevan · xAI Grok Engine</span>
        </div>
      </div>
    </div>
  );
}
