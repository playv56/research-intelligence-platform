import React, { useState, useEffect } from "react";
import { Files, Download, Building2, Search, FileText, ExternalLink, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { AppleSprings } from "../lib/springConfig";
import { fetchDocuments, deleteReport } from "../lib/api";
import { DocumentItem } from "../types";

export const DocumentsPage: React.FC = () => {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [problem, setProblem] = useState("");

  useEffect(() => {
    fetchDocuments()
      .then((data) => setDocuments(data.documents))
      .catch((error: Error) => setProblem(error.message));
  }, []);

  const filteredDocs = documents.filter((doc) => {
    const title = doc.title;
    return (
      title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.organization && doc.organization.toLowerCase().includes(searchQuery.toLowerCase())) ||
      doc.filename.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const handleDelete = async (id: string, title: string) => {
    if (
      window.confirm(
        `Are you sure you want to completely delete "${title}"? This cannot be undone.`,
      )
    ) {
      try {
        await deleteReport(id);
        setDocuments(documents.filter((d) => d.id !== id));
      } catch (err) {
        alert(`Failed to delete document: ${err instanceof Error ? err.message : ""}`);
      }
    }
  };

  const formatBadge = (
    <span className="flex-shrink-0 flex items-center space-x-1 text-[10px] text-blue-800 bg-blue-50 border border-blue-200/80 px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">
      <FileText className="w-3 h-3 text-blue-600" />
      <span>PDF Indexed</span>
    </span>
  );

  return (
    <div className="space-y-6 pb-16">
      {/* Header Banner */}
      <div className="apple-glass-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2 text-xs font-semibold text-[var(--apple-blue)] uppercase tracking-wider">
            <Files className="w-4 h-4 text-[var(--apple-blue)]" />
            <span>Document Repository</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
            Reference Benchmark Documents
          </h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-3xl font-normal leading-relaxed">
            Directly connected to the invented demo publications in the{" "}
            <span className="font-mono font-semibold text-slate-800">demo/reports/</span> directory
            and to the files you added.
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative max-w-md flex-1">
          <Search className="w-4 h-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Filter document library by title, publisher, or filename..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[var(--apple-blue)] focus:ring-2 focus:ring-[var(--apple-blue-alpha)] shadow-2xs transition-all"
          />
        </div>
        <div className="text-xs text-slate-500 font-mono">
          Showing <span className="font-semibold text-slate-800">{filteredDocs.length}</span> of{" "}
          {documents.length} Indexed Files
        </div>
      </div>

      {/* Document Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredDocs.map((doc) => {
          const fileSize =
            doc.file_size_bytes < 1024 * 1024
              ? `${(doc.file_size_bytes / 1024).toFixed(1)} KB`
              : `${(doc.file_size_bytes / (1024 * 1024)).toFixed(2)} MB`;

          return (
            <motion.div
              key={doc.id}
              whileHover={{ y: -2 }}
              transition={AppleSprings.snappy}
              className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-5"
            >
              {/* Top Row: Publisher & Format Badge */}
              <div className="flex items-center justify-between space-x-3">
                <div className="flex items-center space-x-2 text-xs font-semibold text-[var(--apple-blue)] truncate min-w-0">
                  <Building2 className="w-4 h-4 text-[var(--apple-blue)] flex-shrink-0" />
                  <span className="truncate">{doc.organization || "Institutional Publisher"}</span>
                </div>

                {formatBadge}
              </div>

              {/* Title: Bold, prominent, generous spacing */}
              <div>
                <h3 className="text-lg font-bold text-slate-900 tracking-tight leading-snug">
                  {doc.title}
                </h3>
                {doc.text_snippet && (
                  <p className="text-xs text-slate-500 line-clamp-2 mt-2 leading-relaxed font-normal">
                    {doc.text_snippet}
                  </p>
                )}
              </div>

              {/* Filename Row */}
              <div className="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-slate-50 border border-slate-100 font-mono text-slate-500">
                <span className="text-[11px] font-sans font-medium text-slate-400">
                  File in Repository:
                </span>
                <span
                  className="font-semibold text-slate-700 truncate max-w-[280px]"
                  title={doc.filename}
                >
                  {doc.filename}
                </span>
              </div>

              {/* Footer Row: Metadata Left, Actions Right */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center space-x-2 font-mono text-slate-500 font-medium">
                  <span>{doc.page_count} Pages</span>
                  <span>•</span>
                  <span>{fileSize}</span>
                </div>

                <div className="flex items-center space-x-2">
                  {!doc.is_protected ? (
                    <button
                      onClick={() => handleDelete(doc.id, doc.title)}
                      className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors me-1"
                      title="Delete Document"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : (
                    <span
                      className="text-emerald-700 bg-emerald-50 rounded-lg text-[10px] font-semibold px-2 py-1 border border-emerald-200/60 me-1 cursor-default select-none"
                      title="وثيقة تجريبية مرفقة مع المشروع - محمية من الحذف"
                    >
                      محمي
                    </span>
                  )}

                  <a
                    href={doc.view_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-1 text-slate-500 hover:text-slate-900 font-medium text-xs px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <span>View</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <a
                    href={doc.download_url}
                    download={doc.filename}
                    className="flex items-center space-x-1.5 bg-[#0A5C36] hover:bg-[#08482a] text-white font-semibold text-xs px-3.5 py-1.5 rounded-xl transition-colors cursor-pointer shadow-xs"
                  >
                    <span>Download</span>
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {filteredDocs.length === 0 && (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
          <p className="text-sm font-semibold text-slate-700">
            {problem
              ? "The documents could not be loaded"
              : "No documents matched your search query"}
          </p>
          <p className="text-xs text-slate-400">
            {problem || "Try searching for a different title, publisher, or filename."}
          </p>
        </div>
      )}
    </div>
  );
};
