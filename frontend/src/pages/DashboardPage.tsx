import React, { useCallback, useState, useEffect } from "react";
import { Search, List, LayoutGrid, ChevronRight, Building2, Globe } from "lucide-react";
import { URLAnalyzer } from "../components/ui/URLAnalyzer";
import { ingestURL, fetchReports, deleteReport } from "../lib/api";
import { IntelligenceReport } from "../types";
import { DEMO_REPORTS, DemoReport, reportLogo } from "../data/reports";
import { PriorityReportCard } from "../components/reports/PriorityReportCard";
import { IntelligenceCard } from "../components/reports/IntelligenceCard";
import { ReportDetailModal } from "../components/modals/ReportDetailModal";

export const DashboardPage: React.FC = () => {
  const [viewMode, setViewMode] = useState<"list" | "grid">("grid");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [reports, setReports] = useState<IntelligenceReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<IntelligenceReport | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPillar, setSelectedPillar] = useState<string>("All");
  const [logoErrors, setLogoErrors] = useState<Record<string, boolean>>({});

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

  const handleDeleteCustomReport = async (reportId: string) => {
    try {
      await deleteReport(reportId);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch (err) {
      alert(`Failed to delete custom report. ${err instanceof Error ? err.message : ""}`);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAnalyzeURL = async (url: string) => {
    setIsAnalyzing(true);
    try {
      const report = await ingestURL(url);
      setReports((prev) => [report, ...prev.filter((item) => item.id !== report.id)]);
      setSelectedReport(DEMO_REPORTS.find((item) => item.id === report.id) ?? report);
    } catch (err) {
      alert(`Ingestion Error: ${err instanceof Error ? err.message : "Failed to ingest URL"}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const filteredReports = reports.filter((r) => {
    const pillarTag = r.categoryTag || "Cross-cutting";
    const matchesSearch =
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.organization && r.organization.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (r.domain && r.domain.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesPillar = selectedPillar === "All" || pillarTag === selectedPillar;
    return matchesSearch && matchesPillar;
  });

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-6 md:space-y-8 pb-16">
      <div className="mb-6">
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">
          Intelligence Reports Library
        </h1>
        <p className="text-slate-500 mt-2 font-medium">
          Live monitoring of key international innovation indices and innovation reports.
        </p>
      </div>

      {/* TOP INGESTION ENGINE BOX */}
      <div className="pb-6 mb-6 border-b border-slate-200">
        <URLAnalyzer onAnalyze={handleAnalyzeURL} isAnalyzing={isAnalyzing} />
      </div>

      {/* 2. FILTERS, SEARCH BAR & VIEW TOGGLE */}
      <div className="flex flex-col xl:flex-row justify-between items-center gap-4 mb-6">
        {/* Strategic Pillar Filter Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 no-scrollbar w-full xl:w-auto">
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

        <div className="flex items-center gap-3 w-full xl:w-auto shrink-0">
          {/* Search Bar */}
          <div className="relative flex-1 md:w-80">
            <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reports, publisher, domain..."
              className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--apple-blue)] shadow-xs placeholder-slate-400 font-sans"
            />
          </div>

          {/* VIEW TOGGLE */}
          <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 shrink-0">
            <button
              onClick={() => setViewMode("list")}
              title="List View"
              className={`p-1.5 rounded-md transition-all cursor-pointer ${viewMode === "list" ? "bg-white shadow-sm text-blue-600" : "text-slate-500 hover:text-slate-700"}`}
            >
              <List className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode("grid")}
              title="Grid View"
              className={`p-1.5 rounded-md transition-all cursor-pointer ${viewMode === "grid" ? "bg-white shadow-sm text-blue-600" : "text-slate-500 hover:text-slate-700"}`}
            >
              <LayoutGrid className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. CONDITIONAL RENDERING: LIST VS GRID */}
      {viewMode === "grid" ? (
        // GRID VIEW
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
      ) : (
        // LIST VIEW
        <div className="flex flex-col gap-3">
          {filteredReports.map((report) => {
            const pillarTag = report.categoryTag || "Cross-cutting";
            const badgeText = report.badgeText || "Newly Added";
            const logoUrl = reportLogo(report.id);
            const isLogoError = logoErrors[report.id];

            return (
              <div
                key={report.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-blue-300 transition-all cursor-pointer shadow-xs hover:shadow-md group"
                onClick={() => setSelectedReport(report)}
              >
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  {/* Organization Icon/Logo */}
                  <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200/80 p-2 flex items-center justify-center shrink-0 group-hover:border-blue-200 transition-colors shadow-2xs">
                    {!isLogoError ? (
                      <img
                        src={logoUrl}
                        alt={report.organization}
                        onError={() => setLogoErrors((prev) => ({ ...prev, [report.id]: true }))}
                        className="w-full h-full object-contain filter group-hover:brightness-105 transition-all duration-300"
                      />
                    ) : (
                      <Building2 className="w-5 h-5 text-blue-600" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-100">
                        {pillarTag}
                      </span>
                      {report.domain && (
                        <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                          <Globe className="w-3 h-3" />
                          {report.domain}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                      {report.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 font-medium truncate">
                      {report.organization} • <span className="font-mono">{report.timeframe}</span>{" "}
                      • {report.country}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    {badgeText}
                  </span>
                  <button className="w-9 h-9 rounded-xl bg-slate-50 text-slate-400 flex items-center justify-center group-hover:bg-blue-50 group-hover:text-blue-600 transition-all border border-slate-100 group-hover:border-blue-200">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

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

      {/* Report Detail Sheet / Modal */}
      <ReportDetailModal key={selectedReport?.id} report={selectedReport} onClose={closeReport} />
    </div>
  );
};
