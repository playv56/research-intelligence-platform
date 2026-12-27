import React, { useState, useEffect } from "react";
import { Globe, ExternalLink, Clock, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { AppleSprings } from "../lib/springConfig";
import { IntelligenceReport } from "../types";
import { fetchReports, deleteReport } from "../lib/api";

export const SourcesPage: React.FC = () => {
  const [sources, setSources] = useState<IntelligenceReport[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchReports()
      .then(setSources)
      .catch((error: Error) => alert(error.message));
  }, []);

  const handleDelete = async (sourceId: string, title: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete source:\n"${title}"?`)) {
      return;
    }

    setDeletingId(sourceId);
    try {
      await deleteReport(sourceId);
      setSources((prev) => prev.filter((s) => s.id !== sourceId));
    } catch (err) {
      alert(`Failed to delete source. ${err instanceof Error ? err.message : ""}`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h2 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
          Ingested Sources
        </h2>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] font-normal">
          Every report in the library, with the address or file that it came from.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <AnimatePresence>
          {sources.map((src) => {
            const sid = src.id;
            return (
              <motion.div
                key={sid}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                whileHover={{ scale: 1.01 }}
                transition={AppleSprings.snappy}
                className="apple-glass-card p-5 space-y-3 relative group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Globe className="w-4 h-4 text-[var(--apple-blue)]" />
                    <span className="text-xs font-mono text-[var(--apple-blue)] font-semibold">
                      {src.domain}
                    </span>
                  </div>

                  {!src.is_demo && (
                    <button
                      onClick={() => handleDelete(sid, src.title)}
                      disabled={deletingId === sid}
                      title="Delete Source permanently"
                      className="p-1.5 rounded-[var(--radius-pill)] text-[var(--text-tertiary)] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <h3 className="text-base font-bold text-[var(--text-primary)] tracking-tight line-clamp-1">
                  {src.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2 font-normal leading-relaxed">
                  {src.summary}
                </p>

                <div className="pt-2 border-t border-[var(--glass-border)] flex items-center justify-between text-xs">
                  <span className="text-[var(--text-tertiary)] flex items-center space-x-1 font-normal">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{new Date(src.created_at ?? "").toLocaleDateString()}</span>
                  </span>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--apple-blue)] hover:underline flex items-center space-x-1 font-medium"
                  >
                    <span>Visit Source</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
};
