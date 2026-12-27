import React, { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import {
  Sparkles,
  Send,
  User,
  ArrowUpRight,
  RefreshCw,
  Flame,
  MessageSquare,
  Trash2,
  Plus,
  Pin,
  Edit2,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Copy,
  Check,
  Settings,
  ChevronDown,
} from "lucide-react";
import remarkGfm from "remark-gfm";
import {
  sendChatMessage,
  createChatSession,
  getChatSessions,
  deleteChatSession,
  getSessionMessages,
  patchChatSession,
  fetchChatSuggestions,
  fetchReports,
  AnswerMode,
} from "../lib/api";
import { ChatMessage, ChatSession, Suggestions } from "../types";

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Welcome, Strategic Advisor. I am the **Research Strategy Copilot**. I answer from the reports in the library and name the page of every source. The demo reports are invented.\n\nSelect an inquiry topic below or ask any question about ecosystem performance, benchmark indicators or policy recommendations.",
  timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
};

const MODELS: Record<AnswerMode, { name: string; note: string }> = {
  pro: { name: "Research Pro", note: "Full answer with every matching source" },
  flash: { name: "Research Flash", note: "Only the best matching sentence" },
};

export const AICopilotPage: React.FC<{ onOpenSettings: () => void }> = ({ onOpenSettings }) => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Gemini UI State
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768);
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<AnswerMode>("pro");
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [reportsCount, setReportsCount] = useState<number>(11);

  // Strategic AI Suggestions State
  const [suggestions, setSuggestions] = useState<Suggestions["suggestions"]>([]);
  const [categories, setCategories] = useState<string[]>(["All"]);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [isRefreshingSuggestions, setIsRefreshingSuggestions] = useState(false);
  const [useAiSuggestions, setUseAiSuggestions] = useState(false);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [toastError, setToastError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const showError = (error: unknown) => {
    setToastError(error instanceof Error ? error.message : String(error));
    setTimeout(() => setToastError(null), 5000);
  };

  const loadSuggestions = async (cat?: string, isAi?: boolean) => {
    setIsRefreshingSuggestions(true);
    try {
      const activeCat = cat !== undefined ? cat : selectedCategory;
      const activeAi = isAi !== undefined ? isAi : useAiSuggestions;
      const res = await fetchChatSuggestions(activeCat, activeAi);
      setSuggestions(res.suggestions);
      setCategories(res.categories);
      setAiAvailable(res.ai_available);
      setUseAiSuggestions(res.ai_used);
      if (activeAi && !res.ai_used)
        showError("The language model gave no suggestions. The prepared questions are shown.");
    } catch (err) {
      showError(err);
    } finally {
      setIsRefreshingSuggestions(false);
    }
  };

  useEffect(() => {
    loadSessions();
    loadSuggestions("All", false);

    fetchReports()
      .then((reports) => setReportsCount(reports.length))
      .catch(() => undefined); // The number of demo reports stays.
    // Load once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const loadSessions = async () => {
    try {
      const data = await getChatSessions();
      setSessions(data);
    } catch (err) {
      showError(err);
    }
  };

  const handleSelectSession = async (id: string) => {
    setCurrentSessionId(id);
    if (window.innerWidth < 768) setSidebarOpen(false);
    setMessages([WELCOME_MESSAGE]);
    setLoading(true);
    try {
      const history = await getSessionMessages(id);
      if (history.length > 0) {
        const formattedHistory = history.map((msg) => ({
          ...msg,
          timestamp: new Date(msg.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        }));
        setMessages([WELCOME_MESSAGE, ...formattedHistory]);
      } else {
        setMessages([WELCOME_MESSAGE]);
      }
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleNewSession = async () => {
    if (messages.length <= 1) {
      textareaRef.current?.focus();
      return;
    }

    try {
      const newSession = await createChatSession();
      setSessions([newSession, ...sessions]);
      setCurrentSessionId(newSession.id);
      setMessages([WELCOME_MESSAGE]);
      loadSuggestions(selectedCategory, false);
    } catch (err) {
      showError(err);
    }
  };

  const handleDeleteSession = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await deleteChatSession(id);
      const newSessions = sessions.filter((s) => s.id !== id);
      setSessions(newSessions);
      if (currentSessionId === id) {
        if (newSessions.length > 0) {
          handleSelectSession(newSessions[0].id);
        } else {
          setCurrentSessionId(null);
          setMessages([WELCOME_MESSAGE]);
        }
      }
    } catch (err) {
      showError(err);
    }
  };

  const handlePin = async (id: string) => {
    const session = sessions.find((s) => s.id === id);
    if (!session) return;
    const newPinned = !session.is_pinned;
    try {
      await patchChatSession(id, { is_pinned: newPinned });
      setSessions((prev) => {
        const updated = prev.map((s) => (s.id === id ? { ...s, is_pinned: newPinned } : s));
        return [...updated].sort((a, b) => {
          if (Boolean(b.is_pinned) !== Boolean(a.is_pinned)) {
            return (b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0);
          }
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });
      });
    } catch (err) {
      showError(err);
    }
  };

  const handleRename = async (id: string) => {
    const session = sessions.find((s) => s.id === id);
    if (!session) return;
    const newTitle = window.prompt("Enter a new title for this strategic chat:", session.title);
    if (newTitle && newTitle.trim() && newTitle.trim() !== session.title) {
      try {
        await patchChatSession(id, { title: newTitle.trim() });
        setSessions((prev) =>
          prev.map((s) => (s.id === id ? { ...s, title: newTitle.trim() } : s)),
        );
      } catch (err) {
        showError(err);
      }
    }
  };

  const handleCopyMessage = (content: string, id: string) => {
    navigator.clipboard.writeText(content);
    setCopiedMessageId(id);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const handleSend = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    let activeSessionId = currentSessionId;

    if (!activeSessionId) {
      try {
        const newSession = await createChatSession();
        setSessions([newSession, ...sessions]);
        setCurrentSessionId(newSession.id);
        activeSessionId = newSession.id;
      } catch (err) {
        showError(err);
        return;
      }
    }

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await sendChatMessage(query, activeSessionId, selectedModel);
      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: res.response,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, assistantMsg]);

      // Auto-rename title if it's the first message of the session
      if (messages.length <= 1) {
        const newTitle = query.length > 32 ? query.substring(0, 32) + "..." : query;
        patchChatSession(activeSessionId, { title: newTitle })
          .then(() => {
            setSessions((prevSessions) =>
              prevSessions.map((s) => (s.id === activeSessionId ? { ...s, title: newTitle } : s)),
            );
          })
          .catch((err) => showError(err));
      }
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: `⚠️ **Notice:** The answer could not be loaded. ${err instanceof Error ? err.message : ""}`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`;
  };

  const filteredSessions = sessions.filter((s) =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const isWelcomeState = messages.length <= 1;

  return (
    <div
      className="h-full relative flex bg-[#F8FAFC] rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden font-sans min-h-0"
      dir="ltr"
    >
      {/* 1. GEMINI-STYLE SLEEK SIDEBAR */}
      <div
        className={`${
          sidebarOpen ? "w-[280px]" : "w-0"
        } transition-all duration-300 ease-in-out flex flex-col bg-[#F0F4F9] border-e border-slate-200/80 shrink-0 overflow-hidden select-none absolute inset-y-0 start-0 z-40 md:static`}
      >
        {/* Sidebar Header */}
        <div className="p-4 space-y-3 border-b border-slate-200/70">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="font-bold text-slate-800 text-sm tracking-tight">
                Research Copilot
              </span>
            </div>

            <button
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 rounded-lg transition-colors"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {/* + New Chat Pill Button */}
          <button
            onClick={handleNewSession}
            className="w-full flex items-center gap-2.5 py-2.5 px-4 bg-white/90 hover:bg-white border border-slate-200 shadow-xs text-slate-800 text-xs font-bold rounded-2xl transition-all cursor-pointer hover:shadow-sm"
          >
            <Plus className="w-4 h-4 text-blue-600" />
            <span>New Chat</span>
          </button>

          {/* Search Chats */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full ps-8 pe-3 py-1.5 bg-slate-200/60 focus:bg-white border border-transparent focus:border-slate-300 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none transition-all"
            />
          </div>
        </div>

        {/* Recents List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 py-1 block">
            Recents
          </span>

          {filteredSessions.map((session) => (
            <div
              key={session.id}
              onClick={() => handleSelectSession(session.id)}
              title={session.title}
              className={`group relative flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all ${
                currentSessionId === session.id
                  ? "bg-slate-200/80 text-slate-900 font-semibold shadow-2xs"
                  : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-900"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {session.is_pinned ? (
                  <Pin className="w-3.5 h-3.5 text-blue-600 fill-blue-600 shrink-0" />
                ) : (
                  <MessageSquare
                    className={`w-3.5 h-3.5 shrink-0 ${currentSessionId === session.id ? "text-blue-600" : "text-slate-400"}`}
                  />
                )}
                <span className="text-xs truncate text-start block flex-1">{session.title}</span>
              </div>

              {/* Hover Actions Menu */}
              <div className="hidden group-hover:flex items-center gap-0.5 shrink-0 ms-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePin(session.id);
                  }}
                  className={`p-1 rounded-md hover:bg-white transition-colors ${session.is_pinned ? "text-blue-600" : "text-slate-400 hover:text-blue-600"}`}
                  title={session.is_pinned ? "Unpin" : "Pin"}
                >
                  <Pin className={`w-3 h-3 ${session.is_pinned ? "fill-current" : ""}`} />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRename(session.id);
                  }}
                  className="p-1 text-slate-400 hover:text-slate-800 rounded-md hover:bg-white transition-colors"
                  title="Rename"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => handleDeleteSession(e, session.id)}
                  className="p-1 text-slate-400 hover:text-rose-600 rounded-md hover:bg-white transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Profile Section */}
        <div className="p-3 border-t border-slate-200/70 bg-[#E9EEF6] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="relative group w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-[10px] shadow-xs cursor-default shrink-0 tracking-wider">
              FQ
              {/* Custom Watermark Tooltip */}
              <div className="absolute bottom-full start-0 mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-emerald-400 font-mono text-[10px] py-1.5 px-3 rounded-lg whitespace-nowrap pointer-events-none z-50 shadow-xl border border-slate-700">
                Engineered by Faisal Qanaq
                <div className="absolute top-full start-3 border-4 border-transparent border-t-slate-900"></div>
              </div>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800">Strategic Advisor</div>
              <div className="text-[10px] text-blue-600 font-mono font-semibold">
                {MODELS[selectedModel].name} • {reportsCount} Reports
              </div>
            </div>
          </div>
          <button
            title="Settings"
            onClick={onOpenSettings}
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. GEMINI MAIN STAGE */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-white relative h-full overflow-hidden">
        {/* Top Minimal Navigation Bar */}
        <div className="h-14 px-5 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white z-30 shadow-2xs">
          <div className="flex items-center gap-3">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
                title="Open sidebar"
              >
                <PanelLeftOpen className="w-5 h-5" />
              </button>
            )}

            {/* Model Selector Dropdown Pill */}
            <div className="relative">
              <button
                onClick={() => setShowModelDropdown(!showModelDropdown)}
                className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200/80 rounded-full text-xs font-bold text-slate-800 transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span>{MODELS[selectedModel].name}</span>
                <ChevronDown className="w-3 h-3 text-slate-500" />
              </button>

              {showModelDropdown && (
                <div className="absolute start-0 top-full mt-1.5 w-60 bg-white rounded-2xl shadow-xl border border-slate-200 p-1.5 z-50 text-xs font-medium space-y-1">
                  {(Object.keys(MODELS) as AnswerMode[]).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => {
                        setSelectedModel(mode);
                        setShowModelDropdown(false);
                      }}
                      className="w-full text-start p-2.5 rounded-xl hover:bg-blue-50 cursor-pointer flex items-center justify-between text-slate-800"
                    >
                      <div>
                        <div
                          className={`font-bold ${mode === "pro" ? "text-blue-700" : "text-slate-800"}`}
                        >
                          {MODELS[mode].name}
                        </div>
                        <div className="text-[10px] text-slate-500">{MODELS[mode].note}</div>
                      </div>
                      {selectedModel === mode && <Check className="w-4 h-4 text-blue-600" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleNewSession}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
              title="New chat"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Floating Toast Notification */}
        {toastError && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-rose-50 border border-rose-200 text-rose-700 px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-3 animate-in fade-in slide-in-from-top-4">
            <div className="w-6 h-6 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
              <Flame className="w-3.5 h-3.5 text-rose-600" />
            </div>
            <span className="text-sm font-semibold">{toastError}</span>
          </div>
        )}

        {/* 3. CENTER CONTENT: GEMINI CANVAS (WELCOME OR STREAM) */}
        {isWelcomeState ? (
          /* =========================================================================
             GEMINI WELCOME AMBIENT STAGE ("Ready when you are")
             ========================================================================= */
          <div className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center p-4 sm:p-6 md:p-8 custom-scrollbar bg-gradient-to-b from-blue-50/30 via-sky-50/15 to-white">
            <div className="w-full max-w-3xl space-y-6 text-center flex flex-col items-center my-auto py-2 pb-16">
              {/* Gemini Celestial Sparkle Icon */}
              <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-xl shadow-blue-500/25 animate-pulse">
                <Sparkles className="w-8 h-8" />
              </div>

              {/* Ready when you are Greeting */}
              <div>
                <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight leading-tight mb-2.5">
                  Ready when you are
                </h1>
                <p className="text-sm md:text-base text-slate-500 font-medium max-w-xl mx-auto leading-relaxed">
                  Welcome Strategic Advisor • Query the research library across {reportsCount}{" "}
                  benchmark reports with demo data
                </p>
              </div>

              {/* THE GEMINI FLOATING INPUT CAPSULE (CENTER PILL) */}
              <div className="w-full bg-white rounded-[28px] border border-slate-200/90 shadow-[0_12px_40px_-10px_rgba(0,0,0,0.08)] hover:shadow-[0_16px_50px_-10px_rgba(59,130,246,0.12)] focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all p-4 space-y-3">
                <textarea
                  ref={textareaRef}
                  rows={2}
                  dir="ltr"
                  value={input}
                  onChange={handleTextareaInput}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about World Innovation Atlas metrics, structural gaps, AI compute capacity, or patenting trends..."
                  className="w-full bg-transparent border-0 resize-none text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none px-2 font-sans text-start placeholder:text-left max-h-36"
                />

                {/* Capsule Bottom Controls - Aligned to Far Right in LTR */}
                <div
                  className="flex items-center justify-end pt-2 border-t border-slate-100/80 px-1"
                  dir="ltr"
                >
                  <button
                    onClick={() => handleSend()}
                    disabled={!input.trim() || loading}
                    className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md shadow-blue-500/20 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center shrink-0 transition-all cursor-pointer active:scale-95"
                    title="Send"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* STRATEGIC SUGGESTIONS HUB */}
              <div className="w-full space-y-3 pt-2 pb-6" dir="ltr">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-amber-500" />
                    <span className="text-xs font-bold text-slate-700">
                      Strategic AI Suggestions
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => loadSuggestions(selectedCategory, false)}
                      disabled={isRefreshingSuggestions}
                      className="flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-blue-700 bg-slate-100 hover:bg-blue-50 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${isRefreshingSuggestions ? "animate-spin text-blue-600" : ""}`}
                      />
                      <span>Rotate Suggestions</span>
                    </button>

                    <button
                      onClick={() => loadSuggestions(selectedCategory, !useAiSuggestions)}
                      disabled={isRefreshingSuggestions || !aiAvailable}
                      title={
                        aiAvailable
                          ? "Ask the language model for questions"
                          : "Needs a language model. Add one in Settings."
                      }
                      className={`flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border ${
                        useAiSuggestions
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>{useAiSuggestions ? "AI Active" : "Generate with AI"}</span>
                    </button>
                  </div>
                </div>

                {/* Category Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
                  {categories.map((cat, cIdx) => (
                    <button
                      key={cIdx}
                      onClick={() => {
                        setSelectedCategory(cat);
                        loadSuggestions(cat, useAiSuggestions);
                      }}
                      className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                        selectedCategory === cat
                          ? "bg-blue-600 text-white shadow-xs font-bold"
                          : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Gemini-Style Prompt Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-start">
                  {suggestions.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSend(item.text)}
                      className="p-4 rounded-2xl bg-white hover:bg-blue-50/50 border border-slate-200/90 hover:border-blue-300 shadow-2xs hover:shadow-md transition-all text-start flex flex-col justify-between space-y-2.5 cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-100">
                          {item.tag}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 transition-colors" />
                      </div>
                      <p className="text-xs font-medium text-slate-800 leading-relaxed font-sans text-start">
                        {item.text}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* =========================================================================
             ACTIVE CONVERSATION STREAM AREA
             ========================================================================= */
          <div className="flex-1 min-h-0 overflow-y-auto p-4 md:p-8 space-y-6 bg-gradient-to-b from-slate-50/50 to-white custom-scrollbar pb-16">
            <div className="max-w-4xl mx-auto space-y-6">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3.5 ${isUser ? "flex-row-reverse" : "flex-row"}`}
                  >
                    {/* Avatar Icon */}
                    <div
                      className={`w-8 h-8 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
                        isUser
                          ? "bg-slate-900 text-white"
                          : "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white"
                      }`}
                    >
                      {isUser ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                    </div>

                    {/* Message Bubble */}
                    <div
                      className={`flex flex-col space-y-1.5 max-w-[90%] md:max-w-[85%] ${isUser ? "items-end" : "items-start"}`}
                    >
                      <div
                        dir="ltr"
                        className={`p-5 rounded-3xl text-sm leading-relaxed ${
                          isUser
                            ? "bg-slate-900 text-white rounded-tr-xs font-sans text-start shadow-sm"
                            : "bg-white border border-slate-200/90 text-slate-800 rounded-tl-xs text-start shadow-xs prose prose-slate max-w-none"
                        }`}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap font-medium">{msg.content}</p>
                        ) : (
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              table: ({ node, ...props }) => (
                                <div
                                  className="overflow-x-auto my-3 rounded-xl border border-slate-200/90 bg-slate-50"
                                  dir="ltr"
                                >
                                  <table
                                    className="w-full text-start border-collapse text-xs"
                                    {...props}
                                  />
                                </div>
                              ),
                              thead: ({ node, ...props }) => (
                                <thead
                                  className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold uppercase text-[10px]"
                                  {...props}
                                />
                              ),
                              th: ({ node, ...props }) => (
                                <th
                                  className="px-3.5 py-2 font-bold border-r last:border-r-0 border-slate-200"
                                  {...props}
                                />
                              ),
                              td: ({ node, ...props }) => (
                                <td
                                  className="px-3.5 py-2 border-r last:border-r-0 border-slate-200 font-normal"
                                  {...props}
                                />
                              ),
                              h3: ({ node, ...props }) => (
                                <h3
                                  className="text-base font-extrabold text-slate-900 mt-4 mb-2 pb-1 border-b border-slate-100 leading-snug"
                                  {...props}
                                />
                              ),
                              h4: ({ node, ...props }) => (
                                <h4
                                  className="text-sm font-bold text-slate-900 mt-3 mb-1.5 leading-snug"
                                  {...props}
                                />
                              ),
                              p: ({ node, ...props }) => (
                                <p
                                  className="mb-2.5 last:mb-0 leading-relaxed text-slate-800"
                                  {...props}
                                />
                              ),
                              ul: ({ node, ...props }) => (
                                <ul
                                  className="space-y-1.5 my-2 ps-4 list-disc text-slate-800"
                                  {...props}
                                />
                              ),
                              ol: ({ node, ...props }) => (
                                <ol
                                  className="space-y-1.5 my-2 ps-4 list-decimal text-slate-800"
                                  {...props}
                                />
                              ),
                              li: ({ node, ...props }) => (
                                <li className="leading-relaxed" {...props} />
                              ),
                              a: ({ node, ...props }) => (
                                <a
                                  className="text-blue-700 font-semibold underline"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  {...props}
                                />
                              ),
                              strong: ({ node, ...props }) => (
                                <strong className="font-bold text-slate-900" {...props} />
                              ),
                            }}
                          >
                            {msg.content}
                          </ReactMarkdown>
                        )}
                      </div>

                      {/* Message Footer & Action Toolbar */}
                      <div className="flex items-center gap-3 px-2 text-[10px] text-slate-400 font-mono">
                        <span>{msg.timestamp}</span>
                        {!isUser && (
                          <button
                            onClick={() => handleCopyMessage(msg.content, msg.id)}
                            className="flex items-center gap-1 text-slate-500 hover:text-blue-600 transition-colors cursor-pointer"
                            title="Copy response"
                          >
                            {copiedMessageId === msg.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span className="text-emerald-600 font-bold">Copied</span>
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
                  </div>
                );
              })}

              {loading && (
                <div className="flex items-start gap-3.5" dir="ltr">
                  <div className="w-8 h-8 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Sparkles className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="bg-white border border-slate-200 rounded-3xl rounded-tl-xs p-4 shadow-sm flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      <div
                        className="w-2 h-2 rounded-full bg-blue-600 animate-bounce"
                        style={{ animationDelay: "0ms" }}
                      />
                      <div
                        className="w-2 h-2 rounded-full bg-blue-600 animate-bounce"
                        style={{ animationDelay: "150ms" }}
                      />
                      <div
                        className="w-2 h-2 rounded-full bg-blue-600 animate-bounce"
                        style={{ animationDelay: "300ms" }}
                      />
                    </div>
                    <span className="text-xs text-slate-600 font-medium font-sans">
                      Searching {reportsCount} benchmark reports for matching sentences...
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>
        )}

        {/* 4. DOCKED GEMINI FLOATING INPUT BAR (WHEN IN ACTIVE CHAT) */}
        {!isWelcomeState && (
          <div className="p-4 bg-white/90 backdrop-blur-md border-t border-slate-100 shrink-0">
            <div className="max-w-4xl mx-auto space-y-2">
              {/* Suggestions Bar */}
              {suggestions.length > 0 && (
                <div
                  className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-1"
                  dir="ltr"
                >
                  <button
                    onClick={() => loadSuggestions(selectedCategory, useAiSuggestions)}
                    disabled={isRefreshingSuggestions}
                    className="text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 p-1.5 rounded-lg border border-blue-200/80 shrink-0 flex items-center gap-1 transition-all cursor-pointer"
                    title="Rotate suggestions"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${isRefreshingSuggestions ? "animate-spin" : ""}`}
                    />
                  </button>

                  {suggestions.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSend(item.text)}
                      className="text-xs bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 px-3 py-1 rounded-full border border-slate-200 hover:border-blue-200 transition-all whitespace-nowrap shrink-0 shadow-2xs cursor-pointer flex items-center gap-1 font-medium max-w-sm truncate"
                      title={item.text}
                    >
                      {item.tag && (
                        <span className="text-[9px] font-bold text-blue-600 bg-white px-1.5 py-0.5 rounded font-mono border border-blue-100">
                          {item.tag}
                        </span>
                      )}
                      <span className="truncate">{item.text}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Floating Pill Input Box */}
              <div
                className="bg-white rounded-[24px] border border-slate-200 shadow-lg focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all p-2.5 px-3.5 flex items-center gap-3"
                dir="ltr"
              >
                <textarea
                  ref={textareaRef}
                  rows={1}
                  dir="ltr"
                  value={input}
                  onChange={handleTextareaInput}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask the Strategic Copilot..."
                  className="flex-1 bg-transparent border-0 resize-none text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none max-h-36 py-1.5 px-2 font-sans text-start placeholder:text-left"
                />

                <button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || loading}
                  className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md shadow-blue-500/20 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center shrink-0 transition-all cursor-pointer active:scale-95"
                  title="Send"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between text-[10px] text-slate-400 px-2 font-mono">
                <span>Shift + Enter for new line • Enter to send</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
