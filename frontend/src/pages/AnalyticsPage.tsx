import React, { useCallback, useState, useEffect } from "react";
import { useLanguage } from "../contexts/LanguageContext";
import { fetchReports, deleteReport } from "../lib/api";
import { IntelligenceReport } from "../types";
import { DEMO_REPORTS, DemoReport } from "../data/reports";
import { PriorityReportCard } from "../components/reports/PriorityReportCard";
import { IntelligenceCard } from "../components/reports/IntelligenceCard";
import { ReportDetailModal } from "../components/modals/ReportDetailModal";
import { Search, Sparkles } from "lucide-react";

export const AnalyticsPage: React.FC = () => {
  const { t } = useLanguage();
  const [reports, setReports] = useState<IntelligenceReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<IntelligenceReport | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPillar, setSelectedPillar] = useState<string>("All");

  const PILLARS = [
    "All",
    "Cross-cutting",
    "Innovation Networks",
    "Human Capital",
    "Policy & Regulation",
    "Funding",
    "Private Sector Enablement",
  ];

  const closeReport = useCallback(() => setSelectedReport(null), []);

  const loadData = async () => {
    try {
      const uploaded = (await fetchReports()).filter((report) => !report.is_demo);
      setReports([...DEMO_REPORTS, ...uploaded]);
    } catch {
      setReports(DEMO_REPORTS);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeleteCustomReport = async (reportId: string) => {
    try {
      await deleteReport(reportId);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch (err) {
      alert(`Failed to delete custom report. ${err instanceof Error ? err.message : ""}`);
    }
  };

  const filteredReports = reports.filter((r) => {
    const pillarTag = r.categoryTag || "Cross-cutting";
    const matchesSearch =
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.organization && r.organization.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (r.domain && r.domain.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (r.domain_class && r.domain_class.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesPillar = selectedPillar === "All" || pillarTag === selectedPillar;
    return matchesSearch && matchesPillar;
  });

  return (
    <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 space-y-8 pb-16">
      {/* 1. CLEAN ELEGANT HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            {t("reports_library")}
          </h1>
          <p className="text-slate-500 mt-2 font-medium">
            Read the briefs of the demo benchmarks and of the documents you added.
          </p>
        </div>
      </div>

      {/* 2. FILTER & SEARCH BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Strategic Pillar Filter Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 no-scrollbar">
          {PILLARS.map((pillar) => {
            const isActive = selectedPillar === pillar;
            const count =
              pillar === "All"
                ? reports.length
                : reports.filter((r) => (r.categoryTag || "Cross-cutting") === pillar).length;

            return (
              <button
                key={pillar}
                onClick={() => setSelectedPillar(pillar)}
                className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "bg-[var(--apple-blue)] text-white shadow-sm"
                    : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
                }`}
              >
                <span>{pillar}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-80 flex-shrink-0">
          <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("reports_search")}
            className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--apple-blue)] shadow-xs placeholder-slate-400 font-sans"
          />
        </div>
      </div>

      {/* 3. UNIFIED 3-COLUMN RESPONSIVE GRID */}
      <div className="space-y-6 pt-2">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-blue-600" />
          <span>Global Benchmark Indices & Ingested Intelligence ({filteredReports.length})</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
          {filteredReports.map((report) => {
            const isPreset = DEMO_REPORTS.some((p) => p.id === report.id);
            if (isPreset) {
              return (
                <PriorityReportCard
                  key={report.id}
                  report={report as DemoReport}
                  onSelect={(rep) => setSelectedReport(rep)}
                />
              );
            }
            return (
              <IntelligenceCard
                key={report.id}
                report={report}
                onSelect={(rep) => setSelectedReport(rep)}
                onDelete={(id) => handleDeleteCustomReport(id)}
              />
            );
          })}
        </div>

        {filteredReports.length === 0 && (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2 shadow-xs">
            <p className="text-sm font-semibold text-slate-700">
              No reports matched your search criteria
            </p>
            <p className="text-xs text-slate-400">
              Try adjusting your keyword query or strategic pillar filter.
            </p>
          </div>
        )}
      </div>

      {/* EMBEDDED DETAIL MODAL */}
      <ReportDetailModal key={selectedReport?.id} report={selectedReport} onClose={closeReport} />
    </div>
  );
};
