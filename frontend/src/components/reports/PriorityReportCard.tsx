import React, { useState } from "react";
import { ExternalLink, Maximize2, Building2, Globe, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";
import { AppleSprings } from "../../lib/springConfig";
import { DemoReport, reportLogo } from "../../data/reports";

interface PriorityReportCardProps {
  report: DemoReport;
  onSelect: (report: DemoReport) => void;
}

export const PriorityReportCard: React.FC<PriorityReportCardProps> = ({ report, onSelect }) => {
  const [logoError, setLogoError] = useState(false);
  const logoSrc = reportLogo(report.id);

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={AppleSprings.snappy}
      onClick={() => onSelect(report)}
      className="group bg-white rounded-2xl p-6 border border-slate-200/80 hover:border-blue-300 transition-all shadow-xs hover:shadow-md cursor-pointer flex flex-col justify-between h-full space-y-4 relative overflow-hidden"
    >
      {/* Top Header Row: Logo & Status Badge */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center space-x-3 min-w-0 flex-1">
          <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-200/80 p-2 flex items-center justify-center flex-shrink-0 group-hover:border-blue-200 transition-colors shadow-xs">
            {!logoError ? (
              <img
                src={logoSrc}
                alt={report.organization}
                onError={() => setLogoError(true)}
                className="w-full h-full object-contain filter group-hover:brightness-105 transition-all duration-300"
              />
            ) : (
              <Building2 className="w-5 h-5 text-blue-600" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold text-slate-500 truncate tracking-tight">
              {report.organization}
            </div>
            <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 font-mono">
              <Globe className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">{report.domain}</span>
            </div>
          </div>
        </div>

        <span className="flex-shrink-0 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200/80 shadow-xs flex items-center space-x-1">
          <TrendingUp className="w-3 h-3 text-emerald-600" />
          <span>{report.badgeText}</span>
        </span>
      </div>

      {/* Main Title & Summary (flex-1 pushes footer to bottom) */}
      <div className="flex-1 space-y-2">
        <div className="flex items-center space-x-2">
          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-100">
            {report.categoryTag}
          </span>
          <span className="text-[11px] font-mono text-slate-400">{report.timeframe}</span>
        </div>
        <h4 className="text-base font-bold text-slate-900 tracking-tight leading-snug group-hover:text-blue-600 transition-colors line-clamp-2">
          {report.title}
        </h4>
        <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed font-sans">
          {report.summary}
        </p>
      </div>

      {/* Footer Controls: Primary Monitoring Link & Drawer Trigger */}
      <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
        <a
          href={report.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-[11px] font-semibold text-slate-500 hover:text-blue-600 flex items-center space-x-1 transition-colors"
        >
          <span>Source Report</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center space-x-1 text-blue-600 group-hover:text-blue-700 font-semibold text-[11px] bg-blue-50/80 px-2.5 py-1 rounded-lg border border-blue-100 transition-colors">
            <Maximize2 className="w-3 h-3" />
            <span>Analyze Brief</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
