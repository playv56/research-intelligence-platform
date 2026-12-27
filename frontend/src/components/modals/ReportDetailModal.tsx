import { createPortal } from "react-dom";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  Activity,
  X,
  Printer,
  Building2,
  Globe,
  Calendar,
  CheckCircle2,
  Target,
  Flag,
  Code,
  Layers,
  BarChart3,
  FileText,
  Download,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import React, { useState, useEffect, useRef } from "react";
import { useLanguage } from "../../contexts/LanguageContext";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useReactToPrint } from "react-to-print";
import { AppleSprings } from "../../lib/springConfig";
import { IntelligenceReport, MetricGridItem } from "../../types";

import { CATEGORY_LEADERS, reportLogo, sixPillarReport } from "../../data/reports";
import { cleanText, isArabic } from "../../lib/text";
import { SixPillarReportViewer } from "../reports/SixPillarReportViewer";

interface ReportDetailModalProps {
  report: IntelligenceReport | null;
  onClose: () => void;
}

// Executive-Grade Color Palette for Benchmarks
const SERIES_PALETTE: Record<string, string> = {
  Velmora: "#0A5C36",
  Lindmere: "#0A5C36",
  Leader: "#1E293B",
  Average: "#94A3B8",
};

const getExecutiveColor = (dataKey: string, customColor?: string, index: number = 0): string => {
  if (SERIES_PALETTE[dataKey]) return SERIES_PALETTE[dataKey];
  if (customColor && customColor !== "#0ea5e9" && customColor !== "#10b981") return customColor;
  const fallbacks = ["#0A5C36", "#1E293B", "#94A3B8", "#D97706", "#2563EB", "#7C3AED"];
  return fallbacks[index % fallbacks.length];
};

const formatSectionTitle = (
  title: string,
  subtitle?: string,
): { number: string; cleanTitle: string; subtitle?: string } => {
  if (subtitle) return { number: "", cleanTitle: title, subtitle };
  const match = title.match(/^(\d+)\.\s*(.*)/);
  const num = match ? match[1] : "";
  const rawTitle = (match ? match[2] : title).trim();

  // The sections of the demo briefs have fixed Arabic titles.
  if (/Overview|Methodology|نظرة عامة|المنهجية/i.test(rawTitle)) {
    return {
      number: num,
      cleanTitle: "نظرة عامة والمنهجية الهيكلية",
      subtitle: "Overview & Methodology",
    };
  }
  if (/Historical|Ranking|Trajectory|المسار|الترتيب/i.test(rawTitle)) {
    return {
      number: num,
      cleanTitle: "المسار والترتيب الوطني",
      subtitle: "National Trajectory & Ranking",
    };
  }
  if (/Visual|Benchmark|Performance|المقارنة البيانية|الأداء/i.test(rawTitle)) {
    return {
      number: num,
      cleanTitle: "المقارنة البيانية مع الرواد العالميين",
      subtitle: "Visual Benchmark vs Leaders",
    };
  }
  if (/Regional|التحليل الإقليمي/i.test(rawTitle)) {
    return {
      number: num,
      cleanTitle: "التحليل الإقليمي المقارن (الساحل الثلاثي)",
      subtitle: "Tri-Coast Comparative Analysis",
    };
  }
  if (/SWOT|Gaps|الفجوات|نقاط القوة|مواطن الضعف/i.test(rawTitle)) {
    return {
      number: num,
      cleanTitle: "تحليل SWOT والفجوات الهيكلية",
      subtitle: "SWOT & Structural Gaps",
    };
  }

  return { number: num, cleanTitle: rawTitle };
};

const formatSeriesName = (key: string, categoryKey?: string): string => {
  if (key === "Leader") {
    const leader = categoryKey ? CATEGORY_LEADERS[categoryKey] : undefined;
    return leader
      ? `🏆 Global Leader (#1): ${leader.country} ${leader.mark}`
      : "🏆 Global Leader (#1 per Category)";
  }
  const names: Record<string, string> = {
    Velmora: "🟩 Velmora",
    Lindmere: "🟩 Lindmere",
    Average: "🌐 Average of All Economies",
    Overall: "Overall Score",
    Citations: "Citations per Staff Member",
    Employer: "Employer Reputation",
    Investment: "Venture Investment (Billion Crowns)",
    Inflows: "FDI Inflows (Billion Crowns)",
    "New Projects": "New Projects (Billion Crowns)",
  };
  return names[key] ?? key;
};

const formatTooltipValue = (value: number | string, chartTitle: string): string => {
  if (chartTitle.includes("Billion Crowns")) return `${value}B crowns`;
  if (chartTitle.includes("%")) return `${value}%`;
  if (chartTitle.includes("0-10)")) return `${value} / 10`;
  return `${value} pts`;
};

const CustomAxisTick = ({
  x = 0,
  y = 0,
  payload,
}: {
  x?: number;
  y?: number;
  payload?: { value: string };
}) => {
  if (!payload) return null;
  const leader = CATEGORY_LEADERS[payload.value];

  return (
    <g transform={`translate(${x},${y})`}>
      <text x={0} y={0} dy={14} textAnchor="middle" fill="#1E293B" fontSize={11} fontWeight={700}>
        {leader?.label ?? payload.value}
      </text>
      {leader && (
        <text x={0} y={0} dy={28} textAnchor="middle" fill="#0284C7" fontSize={10} fontWeight={600}>
          {`${leader.mark} ${leader.country}`}
        </text>
      )}
    </g>
  );
};

export const ReportDetailModal: React.FC<ReportDetailModalProps> = ({ report, onClose }) => {
  const { t } = useLanguage();
  const [logoError, setLogoError] = useState(false);
  const [showTechnicalInspector, setShowTechnicalInspector] = useState(false);
  const [viewMode, setViewMode] = useState<"six_pillar" | "standard">("standard");
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const reportContentRef = useRef<HTMLDivElement>(null);

  const handleExportPDF = useReactToPrint({
    contentRef: reportContentRef,
    documentTitle: report?.title ? `${report.title} - Brief` : "Brief",
    onBeforePrint: () => {
      setIsExporting(true);
      return Promise.resolve();
    },
    onAfterPrint: () => {
      setIsExporting(false);
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 2500);
    },
  });

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);

  if (!report) return null;

  const sixPillars = sixPillarReport(report.id);
  const insights = report.report_specific_insights;
  const actionableLevers = report.actionable_levers ?? [];
  const pillarTag = report.categoryTag || "Cross-cutting";
  const domainClass = report.domain_class || report.content_type;

  const scrollToSection = (index: number) => {
    sectionRefs.current[index]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleExportJSON = () => {
    try {
      const exportData = {
        ...report,
        exported_at: new Date().toISOString(),
        platform: "Research Intelligence Platform (demo data)",
      };
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(report.title || "strategic_report").toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 2500);
    } catch (e) {
      console.error("Error exporting JSON:", e);
    }
  };

  const logoSrc = reportLogo(report.id);
  const sourceDownloadUrl = report.document_download_url;

  const modalContent = (
    <AnimatePresence>
      {/* 
        FIX 1: z-[99999] (EXTREMELY HIGH Z-INDEX) to guarantee the modal covers the entire site including the main Header.
      */}
      <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6 bg-slate-900/70 backdrop-blur-sm overflow-hidden">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 16 }}
          transition={AppleSprings.sheet}
          /* 
            FIX 2: Added max-h-[90vh] to force strict boundaries for the flex container 
          */
          className="w-[95vw] max-w-7xl h-[95vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden relative border border-slate-200"
        >
          {/* 
            FIX 3: HEADER CONTAINER - Added shrink-0 and relative z-20 to rigidly separate from content
          */}
          <div className="shrink-0 flex-none bg-white border-b border-slate-200 relative z-20 shadow-sm">
            {/* Title & Metadata Top Row */}
            <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100">
              <div className="flex items-center space-x-4 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 p-2.5 flex items-center justify-center flex-shrink-0 shadow-xs">
                  {!logoError ? (
                    <img
                      src={logoSrc}
                      alt={report.organization}
                      onError={() => setLogoError(true)}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Building2 className="w-6 h-6 text-slate-400" />
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center space-x-1">
                      <Flag className="w-2.5 h-2.5 text-emerald-700" />
                      <span>National Lens</span>
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                      {pillarTag}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase bg-blue-50 text-blue-700 border border-blue-100">
                      {domainClass}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 tracking-tight leading-snug truncate">
                    {report.title}
                  </h3>
                  <div className="text-xs text-slate-500 font-medium flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                    <span className="font-semibold text-slate-800">{report.organization}</span>
                    <span className="text-slate-300">•</span>
                    <span>{report.country}</span>
                    <span className="text-slate-300">•</span>
                    <span className="font-mono text-slate-700 font-bold">{report.timeframe}</span>
                    {report.release_schedule && (
                      <span className="inline-flex items-center gap-1.5 text-amber-700 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md font-semibold text-[11px]">
                        <Calendar className="w-3 h-3 text-amber-600" />
                        {report.release_schedule}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2.5 flex-shrink-0 self-end sm:self-center flex-wrap gap-y-2">
                {sixPillars && (
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
                    <button
                      onClick={() => setViewMode("six_pillar")}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                        viewMode === "six_pillar"
                          ? "bg-blue-600 text-white shadow-xs font-semibold"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <span>🏛️</span>
                      <span>6 Pillars</span>
                    </button>
                    <button
                      onClick={() => setViewMode("standard")}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                        viewMode === "standard"
                          ? "bg-blue-600 text-white shadow-xs font-semibold"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <span>📑</span>
                      <span>Full Brief</span>
                    </button>
                  </div>
                )}

                {/* Direct Source File Download if available */}
                {sourceDownloadUrl && (
                  <a
                    href={sourceDownloadUrl}
                    download
                    className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs px-3 py-2 rounded-xl border border-slate-200 transition-all cursor-pointer shadow-2xs"
                    title="Download original ground-truth source document"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-600" />
                    <span className="hidden sm:inline">Source File</span>
                  </a>
                )}

                {/* Export JSON Button */}
                <button
                  onClick={handleExportJSON}
                  className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs px-3 py-2 rounded-xl border border-slate-200 transition-all active:scale-95 cursor-pointer shadow-2xs"
                  title="Export structured JSON dataset"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-600" />
                  <span className="hidden sm:inline">{t("modal_json")}</span>
                </button>

                {/* Primary Export PDF Button */}
                <button
                  onClick={handleExportPDF}
                  disabled={isExporting}
                  className="flex items-center space-x-2 bg-[#0A5C36] hover:bg-[#08482a] text-white font-semibold text-xs px-4 py-2 rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-75"
                >
                  {isExporting ? (
                    <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : exportSuccess ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                  ) : (
                    <Printer className="w-4 h-4 text-white" />
                  )}
                  <span>
                    {exportSuccess
                      ? "Ready / Printed!"
                      : isExporting
                        ? "Exporting..."
                        : "Export Brief PDF"}
                  </span>
                </button>

                <button
                  onClick={onClose}
                  title="Close"
                  className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* If Six Pillar Mode is active, render full 6-pillar viewer */}
          <div
            ref={reportContentRef}
            className="flex-1 flex flex-col overflow-hidden relative bg-white print:p-8 print:w-[210mm] print:bg-white print:shadow-none print:text-black print:h-auto print:overflow-visible print:font-sans"
          >
            {viewMode === "six_pillar" && sixPillars ? (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-10 custom-scrollbar bg-slate-50/40">
                <div className="max-w-6xl mx-auto">
                  <SixPillarReportViewer report={sixPillars} />
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col overflow-hidden relative z-10 bg-[#FAFBFD] print:h-auto print:overflow-visible print:block">
                {/* Executive Header for Standard Mode PDF Export */}
                <div
                  dir="rtl"
                  className="hidden print:block print:w-full print:mb-8 print:p-6 sm:print:p-8 print:rounded-2xl print:bg-gradient-to-br print:from-[#0B192C] print:via-[#1E3E62] print:to-[#003C43] print:text-white print:border print:border-slate-700/60 print:shadow-none text-end"
                  style={{
                    breakInside: "avoid",
                    pageBreakInside: "avoid",
                    WebkitPrintColorAdjust: "exact",
                    printColorAdjust: "exact",
                  }}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider">
                        <span>منصة الذكاء البحثي • بيانات تجريبية (Demo Data)</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-mono text-slate-300 bg-white/10 px-3 py-1.5 rounded-full border border-white/10">
                          <span>الإصدار:</span>
                          <bdi dir="ltr" className="font-bold text-white">
                            {report.timeframe}
                          </bdi>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start justify-between gap-6">
                      <div className="space-y-2 flex-1 text-end">
                        <div className="flex items-center gap-2 flex-wrap justify-start">
                          <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                            National Lens
                          </span>
                          {pillarTag && (
                            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-semibold uppercase bg-white/10 text-slate-200 border border-white/15">
                              {pillarTag}
                            </span>
                          )}
                          {domainClass && (
                            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-semibold uppercase bg-blue-500/20 text-blue-200 border border-blue-400/30">
                              {domainClass}
                            </span>
                          )}
                        </div>

                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-snug">
                          <bdi dir="auto">{cleanText(report.title)}</bdi>
                        </h1>

                        <div className="text-xs text-slate-200 font-medium flex items-center gap-2.5 flex-wrap justify-start">
                          <Globe className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          <span className="font-semibold text-white">{report.organization}</span>
                          <span className="text-slate-400">•</span>
                          <span>{report.country}</span>
                          <span className="text-slate-400">•</span>
                          <span className="font-mono text-slate-300 font-bold">
                            {report.timeframe}
                          </span>
                          {report.release_schedule && (
                            <>
                              <span className="text-slate-400">•</span>
                              <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                                <Calendar className="w-3.5 h-3.5 text-amber-400 inline" />
                                {report.release_schedule}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="w-16 h-16 rounded-2xl bg-white p-2.5 flex items-center justify-center shrink-0 shadow-md">
                        {!logoError ? (
                          <img
                            src={logoSrc}
                            alt={report.organization}
                            onError={() => setLogoError(true)}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Building2 className="w-8 h-8 text-slate-600" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Main Content Area (TOC + Sections) */}
                <div className="flex-1 flex overflow-hidden relative z-10 print:h-auto print:overflow-visible print:block">
                  {/* LEFT PANE: TABLE OF CONTENTS */}
                  <div className="w-1/4 shrink-0 border-e border-slate-200 p-5 overflow-y-auto custom-scrollbar bg-slate-50/60 hidden md:block print:block print:w-full print:border-none print:mb-8 print:bg-white">
                    <div className="flex items-center gap-2 pb-3 mb-4 border-b border-slate-200">
                      <Layers className="w-4 h-4 text-blue-600" />
                      <h4 className="font-bold text-slate-800 text-xs tracking-tight">
                        فهرس المحاور الاستراتيجية
                      </h4>
                    </div>
                    <nav className="space-y-1.5">
                      {insights.map((item, idx) => {
                        const formatted = formatSectionTitle(item.section_title);
                        return (
                          <button
                            key={idx}
                            onClick={() => scrollToSection(idx)}
                            className="w-full text-start px-3 py-2.5 rounded-xl hover:bg-white border border-transparent hover:border-slate-200/80 hover:shadow-xs transition-all flex items-start gap-2.5 cursor-pointer group"
                          >
                            <span className="w-5 h-5 rounded-md bg-slate-200/80 group-hover:bg-blue-100 text-slate-600 group-hover:text-blue-700 font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 transition-colors">
                              {idx + 1}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-xs text-slate-800 group-hover:text-blue-700 leading-snug line-clamp-2 transition-colors">
                                <bdi dir="auto">{formatted.cleanTitle}</bdi>
                              </p>
                              {formatted.subtitle && (
                                <p className="text-[10px] text-slate-400 group-hover:text-slate-500 font-medium mt-0.5 truncate">
                                  {formatted.subtitle}
                                </p>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </nav>
                  </div>

                  {/* RIGHT PANE: CONTENT */}
                  <div
                    ref={containerRef}
                    className="w-full md:w-3/4 flex-1 overflow-y-auto p-4 md:p-8 lg:p-12 space-y-6 md:space-y-10 custom-scrollbar bg-gradient-to-br from-slate-50 via-white to-slate-50/50 print:w-full print:p-0 print:h-auto print:overflow-visible print:block"
                  >
                    {/* DYNAMIC SECTIONS LIST */}
                    <div className="space-y-8">
                      {insights.map((section, idx) => {
                        const formatted = formatSectionTitle(
                          section.section_title,
                          section.subtitle,
                        );
                        return (
                          <div
                            key={idx}
                            ref={(el) => {
                              sectionRefs.current[idx] = el;
                            }}
                            className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-5 transition-all hover:shadow-sm"
                          >
                            {/* Section Header */}
                            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                              <div className="flex items-center gap-3.5">
                                <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 font-mono font-bold text-sm flex items-center justify-center border border-blue-200/80 shadow-2xs shrink-0">
                                  {idx + 1}
                                </span>
                                <div>
                                  <h4 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                                    <bdi dir="auto">{formatted.cleanTitle}</bdi>
                                  </h4>
                                  {formatted.subtitle && (
                                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                                      {formatted.subtitle}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600">
                                {section.section_type === "chart" ? (
                                  <>
                                    <BarChart3 className="w-3.5 h-3.5 text-blue-600" />
                                    <span>بيانات ورسوم بيانية</span>
                                  </>
                                ) : section.section_type === "bullet_points" ? (
                                  <>
                                    <Target className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>تحليل استراتيجي</span>
                                  </>
                                ) : section.section_type === "metrics_grid" ? (
                                  <>
                                    <Activity className="w-3.5 h-3.5 text-indigo-600" />
                                    <span>مؤشرات كمية</span>
                                  </>
                                ) : (
                                  <>
                                    <FileText className="w-3.5 h-3.5 text-slate-500" />
                                    <span>تحليل تنفيذي</span>
                                  </>
                                )}
                              </div>
                            </div>

                            {/* Section Body based on section_type */}
                            {section.section_type === "metrics_grid" &&
                            Array.isArray(section.content) ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1">
                                {(section.content as MetricGridItem[]).map((metricItem, mIdx) => {
                                  const isObj =
                                    typeof metricItem === "object" && metricItem !== null;
                                  const label = isObj ? metricItem.label : `Metric ${mIdx + 1}`;
                                  const value = isObj ? metricItem.value : String(metricItem);
                                  const context = isObj ? metricItem.context : "";
                                  const change = isObj ? metricItem.change : "";
                                  const isPositive =
                                    change &&
                                    (change.includes("+") ||
                                      change.toLowerCase().includes("up") ||
                                      change.toLowerCase().includes("top"));

                                  return (
                                    <div
                                      key={mIdx}
                                      className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-1.5 flex flex-col justify-between"
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-semibold text-slate-500 tracking-tight line-clamp-1">
                                          {label}
                                        </span>
                                        {change && (
                                          <span
                                            className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded ${
                                              isPositive
                                                ? "bg-emerald-100 text-emerald-800"
                                                : "bg-slate-200 text-slate-700"
                                            }`}
                                          >
                                            {change}
                                          </span>
                                        )}
                                      </div>

                                      <div>
                                        <div className="text-xl font-extrabold text-slate-900 tracking-tight font-mono">
                                          {value}
                                        </div>
                                        {context && (
                                          <p className="text-[11px] text-slate-500 font-normal mt-1 leading-snug">
                                            {context}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : section.section_type === "bullet_points" &&
                              Array.isArray(section.content) ? (
                              <div className="space-y-3 pt-1">
                                {(section.content as string[]).map((point, pIdx) => {
                                  const isPtArabic = isArabic(point);
                                  return (
                                    <div
                                      key={pIdx}
                                      dir={isPtArabic ? "rtl" : "ltr"}
                                      className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3.5 text-xs sm:text-sm text-slate-800 leading-loose hover:bg-white hover:border-slate-300 transition-all hover:shadow-xs"
                                    >
                                      <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 mt-0.5 border border-emerald-200">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                      </div>
                                      <div className="flex-1 font-normal text-start">
                                        {cleanText(point)}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : section.section_type === "chart" && section.chart_config ? (
                              <div
                                dir="ltr"
                                className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-sm mt-4 space-y-3"
                              >
                                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                  <h5 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                                    <BarChart3 className="w-4 h-4 text-[#0A5C36]" />
                                    <span>
                                      {section.chart_config.title || "Data Visualization"}
                                    </span>
                                  </h5>
                                  <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                    Executive Benchmark
                                  </span>
                                </div>
                                <div className="w-full h-[400px]">
                                  <ResponsiveContainer height="100%" width="100%">
                                    {section.chart_config.type === "line" ? (
                                      <LineChart
                                        data={section.chart_config.data}
                                        margin={{ top: 15, right: 20, bottom: 20, left: 10 }}
                                      >
                                        <CartesianGrid
                                          stroke="#e2e8f0"
                                          strokeDasharray="3 3"
                                          vertical={false}
                                        />
                                        <XAxis
                                          dataKey={section.chart_config.x_key}
                                          interval={0}
                                          tick={<CustomAxisTick />}
                                          height={60}
                                          axisLine={{ stroke: "#cbd5e1" }}
                                          tickLine={false}
                                        />
                                        <YAxis
                                          tick={{ fontSize: 11, fill: "#475569" }}
                                          axisLine={false}
                                          tickLine={false}
                                        />
                                        <Tooltip
                                          contentStyle={{
                                            backgroundColor: "rgba(255, 255, 255, 0.96)",
                                            borderRadius: "12px",
                                            border: "1px solid #E2E8F0",
                                            color: "#0F172A",
                                            fontSize: "12px",
                                            boxShadow:
                                              "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.05)",
                                          }}
                                          formatter={(
                                            value: number | string,
                                            name: string,
                                            item: { payload?: { category?: string } },
                                          ) => [
                                            formatTooltipValue(
                                              value,
                                              section.chart_config?.title ?? "",
                                            ),
                                            formatSeriesName(name, item.payload?.category),
                                          ]}
                                          labelFormatter={(label) => {
                                            const leader = CATEGORY_LEADERS[String(label)];
                                            return leader
                                              ? `${leader.label} (Global Leader: ${leader.country} ${leader.mark})`
                                              : String(label);
                                          }}
                                          itemStyle={{ color: "#0F172A", fontWeight: 600 }}
                                          labelStyle={{
                                            color: "#475569",
                                            fontWeight: 700,
                                            marginBottom: "4px",
                                          }}
                                        />
                                        <Legend
                                          wrapperStyle={{
                                            paddingTop: "16px",
                                            fontSize: "11px",
                                            fontWeight: 600,
                                          }}
                                          formatter={(value) => formatSeriesName(String(value))}
                                        />
                                        {section.chart_config.series.map((s, i) => {
                                          const strokeColor = getExecutiveColor(
                                            s.dataKey,
                                            s.color,
                                            i,
                                          );
                                          return (
                                            <Line
                                              key={i}
                                              type="monotone"
                                              dataKey={s.dataKey}
                                              stroke={strokeColor}
                                              strokeWidth={3}
                                              activeDot={{
                                                r: 6,
                                                stroke: "#ffffff",
                                                strokeWidth: 2,
                                              }}
                                              dot={{ r: 4, fill: strokeColor }}
                                            />
                                          );
                                        })}
                                      </LineChart>
                                    ) : (
                                      <BarChart
                                        data={section.chart_config.data}
                                        margin={{ top: 15, right: 20, bottom: 20, left: 10 }}
                                      >
                                        <CartesianGrid
                                          stroke="#e2e8f0"
                                          strokeDasharray="3 3"
                                          vertical={false}
                                        />
                                        <XAxis
                                          dataKey={section.chart_config.x_key}
                                          interval={0}
                                          tick={<CustomAxisTick />}
                                          height={60}
                                          axisLine={{ stroke: "#cbd5e1" }}
                                          tickLine={false}
                                        />
                                        <YAxis
                                          tick={{ fontSize: 11, fill: "#475569" }}
                                          axisLine={false}
                                          tickLine={false}
                                        />
                                        <Tooltip
                                          cursor={{ fill: "rgba(10, 92, 54, 0.05)" }}
                                          contentStyle={{
                                            backgroundColor: "rgba(255, 255, 255, 0.96)",
                                            borderRadius: "12px",
                                            border: "1px solid #E2E8F0",
                                            color: "#0F172A",
                                            fontSize: "12px",
                                            boxShadow:
                                              "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.05)",
                                          }}
                                          formatter={(
                                            value: number | string,
                                            name: string,
                                            item: { payload?: { category?: string } },
                                          ) => [
                                            formatTooltipValue(
                                              value,
                                              section.chart_config?.title ?? "",
                                            ),
                                            formatSeriesName(name, item.payload?.category),
                                          ]}
                                          labelFormatter={(label) => {
                                            const leader = CATEGORY_LEADERS[String(label)];
                                            return leader
                                              ? `${leader.label} (Global Leader: ${leader.country} ${leader.mark})`
                                              : String(label);
                                          }}
                                          itemStyle={{ color: "#0F172A", fontWeight: 600 }}
                                          labelStyle={{
                                            color: "#475569",
                                            fontWeight: 700,
                                            marginBottom: "4px",
                                          }}
                                        />
                                        <Legend
                                          wrapperStyle={{
                                            paddingTop: "16px",
                                            fontSize: "11px",
                                            fontWeight: 600,
                                          }}
                                          formatter={(value) => formatSeriesName(String(value))}
                                        />
                                        {section.chart_config.series.map((s, i) => {
                                          const fillColor = getExecutiveColor(
                                            s.dataKey,
                                            s.color,
                                            i,
                                          );
                                          return (
                                            <Bar
                                              key={i}
                                              dataKey={s.dataKey}
                                              fill={fillColor}
                                              radius={[4, 4, 0, 0]}
                                              maxBarSize={45}
                                            />
                                          );
                                        })}
                                      </BarChart>
                                    )}
                                  </ResponsiveContainer>
                                </div>
                              </div>
                            ) : (
                              /* Text & Markdown Tables Rendering */
                              <div
                                dir={isArabic(section.content) ? "rtl" : "ltr"}
                                className="text-slate-800 text-start leading-loose"
                              >
                                {typeof section.content === "string" ? (
                                  <ReactMarkdown
                                    remarkPlugins={[remarkGfm]}
                                    components={{
                                      table: ({ node, ...props }) => (
                                        <div className="overflow-x-auto my-4 rounded-xl border border-slate-200 bg-white shadow-2xs">
                                          <table
                                            className="w-full text-start border-collapse text-xs sm:text-sm"
                                            {...props}
                                          />
                                        </div>
                                      ),
                                      thead: ({ node, ...props }) => (
                                        <thead
                                          className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold text-xs"
                                          {...props}
                                        />
                                      ),
                                      th: ({ node, ...props }) => (
                                        <th
                                          className="px-4 py-3 font-bold border-b border-slate-200 text-start text-slate-800"
                                          {...props}
                                        />
                                      ),
                                      tbody: ({ node, ...props }) => (
                                        <tbody className="divide-y divide-slate-100" {...props} />
                                      ),
                                      tr: ({ node, ...props }) => (
                                        <tr
                                          className="hover:bg-blue-50/30 transition-colors"
                                          {...props}
                                        />
                                      ),
                                      td: ({ node, ...props }) => (
                                        <td
                                          className="px-4 py-3 text-slate-800 text-start font-normal leading-relaxed border-b border-slate-100"
                                          {...props}
                                        />
                                      ),
                                      p: ({ node, ...props }) => (
                                        <p
                                          className="leading-loose text-sm sm:text-base text-slate-700 mb-3"
                                          {...props}
                                        />
                                      ),
                                      strong: ({ node, ...props }) => (
                                        <strong className="font-bold text-slate-900" {...props} />
                                      ),
                                      h3: ({ node, ...props }) => (
                                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50/80 border border-blue-200/60 text-blue-900 text-xs font-bold mb-3 mt-2">
                                          <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                                          <span {...props} />
                                        </div>
                                      ),
                                      h4: ({ node, ...props }) => (
                                        <h4
                                          className="text-sm font-bold text-slate-800 mt-3 mb-1.5"
                                          {...props}
                                        />
                                      ),
                                      ol: ({ node, ...props }) => (
                                        <ol
                                          className="space-y-3 my-4 list-none p-0 m-0 [counter-reset:exec-counter]"
                                          {...props}
                                        />
                                      ),
                                      ul: ({ node, ...props }) => (
                                        <ul
                                          className="space-y-2.5 my-3 list-none p-0 m-0"
                                          {...props}
                                        />
                                      ),
                                      li: ({ node, ...props }) => (
                                        <li
                                          className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/70 text-xs sm:text-sm text-slate-800 leading-loose flex items-start gap-3.5 transition-all hover:bg-white hover:border-slate-300 hover:shadow-xs [counter-increment:exec-counter] before:content-[counter(exec-counter)] before:w-6 before:h-6 before:rounded-md before:bg-blue-100 before:text-blue-700 before:font-bold before:font-mono before:text-xs before:flex before:items-center before:justify-center before:shrink-0 before:mt-0.5 before:border before:border-blue-200"
                                          {...props}
                                        />
                                      ),
                                    }}
                                  >
                                    {section.content}
                                  </ReactMarkdown>
                                ) : (
                                  <pre className="text-xs font-mono whitespace-pre-wrap">
                                    {JSON.stringify(section.content, null, 2)}
                                  </pre>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* ACTIONABLE STRATEGIC LEVERS */}
                    {actionableLevers.length > 0 && (
                      <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 shadow-xs space-y-4">
                        <div className="flex items-center gap-2.5 text-blue-900 border-b border-blue-200/80 pb-3">
                          <Target className="w-5 h-5 text-[var(--apple-blue)] shrink-0" />
                          <h4 className="text-base font-bold tracking-tight">
                            Actionable Levers for Executive Leadership (المحددات الاستراتيجية
                            والتوصيات التنفيذية)
                          </h4>
                        </div>

                        <div className="prose prose-slate prose-lg max-w-none w-full">
                          <ul className="space-y-4 m-0 p-0 list-none">
                            {actionableLevers.map((lever, lIdx) => {
                              const isLevArabic = isArabic(lever);
                              return (
                                <li
                                  key={lIdx}
                                  dir={isLevArabic ? "rtl" : "ltr"}
                                  className="flex items-start gap-4"
                                >
                                  <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center flex-shrink-0 font-bold font-mono text-sm mt-1">
                                    {lIdx + 1}
                                  </span>
                                  <span
                                    className={`flex-1 text-slate-800 leading-relaxed text-start`}
                                  >
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                      {lever}
                                    </ReactMarkdown>
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </div>
                    )}

                    {/* TECHNICAL INSPECTOR TOGGLE */}
                    <div className="pt-2">
                      <button
                        onClick={() => setShowTechnicalInspector(!showTechnicalInspector)}
                        className="flex items-center space-x-2 text-xs font-mono text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                      >
                        <Code className="w-3.5 h-3.5" />
                        <span>
                          {showTechnicalInspector
                            ? "Hide Technical Metadata"
                            : "Show Technical Metadata & Ingestion Schema"}
                        </span>
                      </button>

                      {showTechnicalInspector && (
                        <div className="mt-3 p-4 rounded-xl bg-slate-900 text-slate-200 font-mono text-xs overflow-x-auto space-y-2 border border-slate-800">
                          <div className="flex items-center justify-between text-slate-400 pb-2 border-b border-slate-800">
                            <span>Source: {report.provider_used}</span>
                            <span>Report: {report.id}</span>
                          </div>
                          <pre className="text-[11px] leading-tight text-emerald-400">
                            {JSON.stringify(report, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  return typeof document !== "undefined" ? createPortal(modalContent, document.body) : null;
};
