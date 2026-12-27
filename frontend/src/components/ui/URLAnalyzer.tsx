import React, { useState, useEffect } from "react";
import { Link2, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { AppleSprings } from "../../lib/springConfig";
import { useSpringTouch } from "../../hooks/useSpringTouch";

interface URLAnalyzerProps {
  onAnalyze: (url: string) => void;
  isAnalyzing: boolean;
}

export const URLAnalyzer: React.FC<URLAnalyzerProps> = ({ onAnalyze, isAnalyzing }) => {
  const [url, setUrl] = useState("");
  const [loadingText, setLoadingText] = useState("Downloading...");
  const touchProps = useSpringTouch();

  useEffect(() => {
    if (!isAnalyzing) {
      setLoadingText("Downloading...");
      return;
    }
    const steps = ["Downloading PDF...", "Extracting...", "Analyzing...", "Indexing..."];
    let stepIdx = 0;
    const interval = setInterval(() => {
      stepIdx = (stepIdx + 1) % steps.length;
      setLoadingText(steps[stepIdx]);
    }, 2000);
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim() && !isAnalyzing) {
      onAnalyze(url.trim());
    }
  };

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <div className="absolute start-3 text-[var(--text-tertiary)] pointer-events-none">
          <Link2 className="w-4 h-4" />
        </div>

        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste direct PDF report URL here (e.g., https://.../report.pdf)"
          required
          className="w-full bg-white text-[var(--text-primary)] placeholder-[var(--text-tertiary)] text-xs ps-9 pe-32 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all shadow-sm"
        />

        <motion.button
          type="submit"
          disabled={isAnalyzing || !url.trim()}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          transition={AppleSprings.bounce}
          {...touchProps.bind}
          className="absolute end-1 px-3 py-1.5 rounded-lg bg-[var(--apple-blue)] hover:bg-[var(--apple-blue-hover)] text-white font-semibold text-[11px] flex items-center space-x-1 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
        >
          <span className="min-w-[70px] text-center whitespace-nowrap">
            {isAnalyzing ? loadingText : "Analyze"}
          </span>
          <ArrowRight className="w-3 h-3" />
        </motion.button>
      </form>
      <p className="text-[10px] text-rose-500/80 font-medium mt-1.5 ms-1">
        * تنبيه: يجب وضع الرابط المباشر لملف الـ PDF لينجح التحليل (Direct PDF Link Required)
      </p>
    </div>
  );
};
