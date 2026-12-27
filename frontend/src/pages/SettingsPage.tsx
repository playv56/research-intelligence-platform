import React, { useState, useEffect } from "react";
import {
  Settings as SettingsIcon,
  Cpu,
  Key,
  Database,
  ShieldCheck,
  Check,
  Globe,
  Languages,
} from "lucide-react";
import { motion } from "framer-motion";
import { AppleSprings } from "../lib/springConfig";
import { fetchSettings, updateSettings } from "../lib/api";
import { useLanguage } from "../contexts/LanguageContext";
import { ModelSettings, Provider } from "../types";

const PROVIDERS: Array<{ id: Provider; label: string; desc: string; keyLabel: string }> = [
  {
    id: "gemini",
    label: "Google Gemini",
    desc: "google-genai package",
    keyLabel: "Google Gemini API Key",
  },
  { id: "openai", label: "OpenAI", desc: "openai package", keyLabel: "OpenAI API Key" },
  {
    id: "anthropic",
    label: "Anthropic Claude",
    desc: "anthropic package",
    keyLabel: "Anthropic Claude Key",
  },
];

export const SettingsPage: React.FC = () => {
  const { language, toggleLanguage } = useLanguage();
  const [provider, setProvider] = useState<Provider | "">("");
  const [model, setModel] = useState("");
  const [keys, setKeys] = useState<Partial<Record<Provider, string>>>({});
  const [followLinks, setFollowLinks] = useState(true);
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState("");
  const [current, setCurrent] = useState<ModelSettings | null>(null);

  const show = (settings: ModelSettings) => {
    setCurrent(settings);
    setProvider(settings.provider);
    setModel(settings.model);
    setFollowLinks(settings.follow_links);
  };

  useEffect(() => {
    fetchSettings()
      .then(show)
      .catch((error: Error) => setProblem(error.message));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProblem("");
    try {
      show(await updateSettings({ provider, model, keys, follow_links: followLinks }));
      setKeys({});
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <div className="space-y-6 max-w-4xl pb-16">
      {/* Header Banner */}
      <div className="apple-glass-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2 text-xs font-semibold text-[var(--apple-blue)] uppercase tracking-wider">
            <SettingsIcon className="w-4 h-4 text-[var(--apple-blue)]" />
            <span>Platform Configurations</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
            System & AI Provider Settings
          </h2>
          <p className="text-sm text-[var(--text-secondary)] font-normal max-w-2xl leading-relaxed">
            Configure an optional language model, its API key, the link reader and the interface
            language. Model settings last until the server stops. Use the .env file to keep them.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-[var(--apple-blue-alpha)] px-4 py-2 rounded-[var(--radius-pill)] border border-transparent text-xs font-mono font-semibold text-[var(--apple-blue)] flex-shrink-0">
          <ShieldCheck className="w-4 h-4 text-[var(--apple-blue)]" />
          <span>Active Provider: {(current?.provider || "local rules").toUpperCase()}</span>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* AI Provider Select */}
        <div className="apple-glass-card p-6 space-y-4">
          <div className="flex items-center space-x-2 text-sm font-semibold text-[var(--text-primary)]">
            <Cpu className="w-4 h-4 text-[var(--apple-blue)]" />
            <span>Active AI Model Provider</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {PROVIDERS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setProvider(provider === item.id ? "" : item.id)}
                aria-pressed={provider === item.id}
                className={`p-4 rounded-[var(--radius-md)] border text-start transition-all duration-300 cursor-pointer ${
                  provider === item.id
                    ? "bg-[var(--apple-blue-alpha)] border-[var(--apple-blue)] text-[var(--apple-blue)] ring-2 ring-[var(--apple-blue-alpha)]"
                    : "bg-[rgba(255,255,255,0.6)] border-[var(--glass-border)] text-[var(--text-secondary)] hover:bg-white"
                }`}
              >
                <div className="font-semibold text-sm text-[var(--text-primary)] mb-0.5">
                  {item.label}
                </div>
                <div className="text-xs text-[var(--text-secondary)] font-mono">{item.desc}</div>
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-xs">
            <label htmlFor="model" className="font-semibold text-[var(--text-primary)] shrink-0">
              Model name
            </label>
            <input
              id="model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="As written in the provider's documentation"
              disabled={!provider}
              className="apple-input flex-1 min-w-0 font-mono text-xs disabled:opacity-60"
            />
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Click the selected provider again to go back to the local rules. The local rules need no
            key and send nothing to other services.
          </p>
        </div>

        {/* API Key Inputs */}
        <div className="apple-glass-card p-6 space-y-4">
          <div className="flex items-center space-x-2 text-sm font-semibold text-[var(--text-primary)]">
            <Key className="w-4 h-4 text-[var(--apple-blue)]" />
            <span>API Credentials Management</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-medium">
            {PROVIDERS.map((item) => (
              <div key={item.id}>
                <label
                  htmlFor={`${item.id}-key`}
                  className="block text-[var(--text-primary)] font-semibold mb-1"
                >
                  {item.keyLabel}
                </label>
                <input
                  id={`${item.id}-key`}
                  type="password"
                  autoComplete="off"
                  value={keys[item.id] ?? ""}
                  onChange={(e) => setKeys({ ...keys, [item.id]: e.target.value })}
                  placeholder={current?.has_key[item.id] ? "••••••••••••••••" : "Paste the key"}
                  className="apple-input w-full font-mono text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Crawler & Database Configuration */}
        <div className="apple-glass-card p-6 space-y-4">
          <div className="flex items-center space-x-2 text-sm font-semibold text-[var(--text-primary)]">
            <Globe className="w-4 h-4 text-[var(--apple-green)]" />
            <span>Link Reader & Storage Configuration</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-medium">
            <div className="bg-[rgba(255,255,255,0.6)] backdrop-blur-sm p-4 rounded-[var(--radius-md)] border border-[var(--glass-border)] flex items-center justify-between">
              <div>
                <div className="font-semibold text-[var(--text-primary)]">
                  Follow Links on Web Pages
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] font-normal">
                  Reads the PDFs that a page links to
                </div>
              </div>
              <input
                type="checkbox"
                checked={followLinks}
                aria-label="Follow links on web pages"
                onChange={(e) => setFollowLinks(e.target.checked)}
                className="w-4 h-4 accent-[var(--apple-blue)] rounded cursor-pointer"
              />
            </div>

            <div className="bg-[rgba(255,255,255,0.6)] backdrop-blur-sm p-4 rounded-[var(--radius-md)] border border-[var(--glass-border)] flex items-center justify-between">
              <div>
                <div className="font-semibold text-[var(--text-primary)]">Database</div>
                <div className="text-[11px] font-mono text-[var(--apple-blue)]">
                  {current?.database ?? "Not connected"}
                </div>
              </div>
              <Database className="w-4 h-4 text-[var(--text-tertiary)]" />
            </div>
          </div>
        </div>

        {/* Interface Language */}
        <div className="apple-glass-card p-6 flex items-center justify-between gap-4">
          <div className="flex items-center space-x-2 text-sm font-semibold text-[var(--text-primary)]">
            <Languages className="w-4 h-4 text-[var(--apple-blue)]" />
            <span>Interface Language</span>
          </div>
          <button
            type="button"
            onClick={toggleLanguage}
            className="apple-btn-secondary h-9 text-xs cursor-pointer"
          >
            {language === "en" ? "العربية" : "English"}
          </button>
        </div>

        {problem && (
          <p role="alert" className="text-sm font-medium text-rose-600">
            {problem}
          </p>
        )}

        <motion.button
          type="submit"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.97 }}
          transition={AppleSprings.bounce}
          className="apple-btn-primary w-full h-11 text-xs cursor-pointer"
        >
          {saved ? <Check className="w-4 h-4" /> : <SettingsIcon className="w-4 h-4" />}
          <span>{saved ? "Configurations Saved!" : "Save System Settings"}</span>
        </motion.button>
      </form>
    </div>
  );
};
