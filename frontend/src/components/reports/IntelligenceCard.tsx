import React, { useState } from "react";
import {
  Building2,
  ExternalLink,
  Maximize2,
  Trash2,
  RefreshCw,
  Globe,
  TrendingUp,
} from "lucide-react";
import { IntelligenceReport } from "../../types";
import { checkReportUpdates } from "../../lib/api";
import { reportLogo } from "../../data/reports";

interface IntelligenceCardProps {
  report: IntelligenceReport;
  onSelect?: (report: IntelligenceReport) => void;
  onDelete?: (reportId: string) => void;
}

export const IntelligenceCard: React.FC<IntelligenceCardProps> = ({
  report,
  onSelect,
  onDelete,
}) => {
  const [logoError, setLogoError] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);

  const logoSrc = reportLogo(report.id);

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to remove this custom report?\n"${report.title}"`)) {
      onDelete?.(report.id);
    }
  };

  const handleCheckUpdate = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsCheckingUpdate(true);
    try {
      const res = await checkReportUpdates(report.id);
      alert(res.message);
    } catch (error) {
      alert(`Failed to check updates: ${error instanceof Error ? error.message : error}`);
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  return (
    <div
      className="group bg-white rounded-2xl p-6 border border-slate-200/80 hover:border-blue-300 transition-all shadow-xs hover:shadow-md cursor-pointer flex flex-col justify-between h-full space-y-4 relative overflow-hidden"
      onClick={() => onSelect?.(report)}
    >
      {/* Top Header Row: Logo & Action Controls */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center space-x-3 min-w-0 flex-1">
          <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-200/80 p-2 flex items-center justify-center flex-shrink-0 group-hover:border-blue-200 transition-colors shadow-xs">
            {!logoError ? (
              <img
                src={logoSrc}
                alt={report.organization || "Logo"}
                onError={() => setLogoError(true)}
                className="w-full h-full object-contain filter group-hover:brightness-105 transition-all duration-300"
              />
            ) : (
              <Building2 className="w-5 h-5 text-blue-600" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold text-slate-500 truncate tracking-tight">
              {report.organization || "Custom Ingestion"}
            </div>
            <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 font-mono">
              <Globe className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">{report.domain}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="flex-shrink-0 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200/80 shadow-xs flex items-center space-x-1">
            <TrendingUp className="w-3 h-3 text-emerald-600" />
            <span>NEWLY ADDED</span>
          </span>
          <button
            onClick={handleCheckUpdate}
            disabled={isCheckingUpdate}
            title="Check for Updates"
            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isCheckingUpdate ? "animate-spin text-blue-500" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Main Title & Summary */}
      <div className="flex-1 space-y-2">
        <div className="flex items-center space-x-2">
          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-100">
            {report.content_type || "Custom Report"}
          </span>
          {report.timeframe && (
            <span className="text-[11px] font-mono text-slate-400">{report.timeframe}</span>
          )}
        </div>
        <h4
          className="text-base font-bold text-slate-900 tracking-tight leading-snug group-hover:text-blue-600 transition-colors line-clamp-2"
          dir="auto"
        >
          {report.title || "Ingested Strategic Report"}
        </h4>
        <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed font-sans" dir="auto">
          {report.executive_summary || report.summary}
        </p>
      </div>

      {/* Footer Controls */}
      <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
        <a
          href={report.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-[11px] font-semibold text-slate-500 hover:text-blue-600 flex items-center space-x-1 transition-colors max-w-[100px] sm:max-w-[120px]"
        >
          <span className="truncate">Source Report</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>

        <div className="flex items-center gap-1.5">
          {onDelete && (
            <button
              onClick={handleDelete}
              title="Remove Report"
              className="absolute top-3 start-3 opacity-0 group-hover:opacity-100 transition-opacity z-20 bg-white/80 p-1.5 rounded-md hover:bg-red-50 text-red-500 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
            className="text-[10px] text-slate-500 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 px-2 py-1 rounded border border-slate-200 font-mono transition-colors"
          >
            {isExpanded ? "Hide" : "Schema"}
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onSelect?.(report);
            }}
            className="flex items-center space-x-1 text-blue-600 group-hover:text-blue-700 font-semibold text-[11px] bg-blue-50/80 px-2.5 py-1 rounded-lg border border-blue-100 transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Analyze Brief</span>
          </button>
        </div>
      </div>

      {isExpanded && (
        <div
          className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 font-mono text-[11px] text-emerald-400 overflow-x-auto mt-2"
          onClick={(e) => e.stopPropagation()}
        >
          <pre className="whitespace-pre-wrap" dir="ltr">
            {JSON.stringify(report, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
