import React, { useState } from "react";
import {
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Target,
  Compass,
  BarChart3,
  PieChart as PieIcon,
  Zap,
  Award,
  Globe,
  Info,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { SixPillarReport } from "../../types";
import { cleanText } from "../../lib/text";

interface SixPillarReportViewerProps {
  report: SixPillarReport;
  onClose?: () => void;
}

const COLORS = ["#0A5C36", "#1E293B", "#94A3B8", "#D97706", "#2563EB", "#7C3AED"];

const formatRankBadge = (rank: string): React.ReactNode => {
  if (!rank || rank === "N/A") return null;
  const str = cleanText(String(rank))
    .replace(/^الترتيب\s*/, "")
    .trim();
  if (!str || str === "N/A") return null;
  const match = str.match(/#?(\d+(?:-\d+)?)\s*(.*)/);
  if (match) {
    const rankNum = `#${match[1]}`;
    const suffix = match[2] ? match[2].trim() : "عالمياً";
    return (
      <span className="inline-flex items-center gap-1 font-mono font-bold">
        <bdi dir="ltr">{rankNum}</bdi>
        {suffix && <span className="font-sans text-xs font-semibold">{suffix}</span>}
      </span>
    );
  }
  return <span className="font-mono text-xs font-bold">{str}</span>;
};

const splitBidiTitle = (rawTitle: string): { main: string; sub: string | null } => {
  if (!rawTitle) return { main: "", sub: null };
  const clean = cleanText(rawTitle);
  const match = clean.match(/^(.*?)\s*[([]([^()[\]]+)[)\]]\s*$/);
  if (match && match[1].trim() && match[2].trim()) {
    return {
      main: match[1].trim(),
      sub: match[2].trim(),
    };
  }
  return { main: clean, sub: null };
};

export const SixPillarReportViewer: React.FC<SixPillarReportViewerProps> = ({ report }) => {
  const [activeTab, setActiveTab] = useState<"all" | "1" | "2" | "3" | "4" | "5" | "6">("all");

  const docIntel = report.document_intelligence;
  const methodology = report["1_strategic_methodology"];
  const baselines = report["2_baselines_and_metrics"];
  const crossAnalysis = report["3_cross_dimensional_analysis"];
  const structuralGaps = report["4_structural_gaps"];
  const keyFindings = report["5_key_findings"];
  const roadmap = report["6_correction_roadmap"];

  // Parse numerical values for the original Recharts charts with clean labels
  const chartData = baselines.map((b) => {
    const rawVal = b.national_value.replace(/,/g, "");
    const numMatch = rawVal.match(/[-+]?[0-9]*\.?[0-9]+/);
    const numericVal = numMatch ? parseFloat(numMatch[0]) : 0;
    const cleanFull = cleanText(b.indicator_name);
    const bidi = splitBidiTitle(cleanFull);
    // Use the English subtitle if available for compact axis display, or clean title
    const shortLabel = bidi.sub
      ? bidi.sub
      : bidi.main.length > 22
        ? bidi.main.slice(0, 20) + ".."
        : bidi.main;

    return {
      name: shortLabel,
      fullName: cleanFull,
      arabicTitle: bidi.main,
      englishSub: bidi.sub,
      value: numericVal,
      displayValue: cleanText(b.national_value),
      rank: cleanText(String(b.global_rank)),
      category: cleanText(b.metric_category),
    };
  });

  const pieData = chartData.filter((d) => d.value > 0).slice(0, 5);

  const tabs = [
    { id: "all", label: "التقرير الشامل (6 أركان)", icon: Layers },
    { id: "1", label: "1. المنهجية والأثر", icon: Compass },
    { id: "2", label: "2. خط الأساس والبيانات", icon: BarChart3 },
    { id: "3", label: "3. التحليل المتقاطع", icon: Zap },
    { id: "4", label: "4. الفجوات الهيكلية", icon: ShieldAlert },
    { id: "5", label: "5. الخلاصات التنفيذية", icon: Award },
    { id: "6", label: "6. خارطة الطريق التنفيذية", icon: Target },
  ] as const;

  return (
    <div dir="rtl" className="space-y-8 pb-8 font-sans text-right">
      {/* Executive Hero Banner */}
      <div
        dir="rtl"
        className="rounded-2xl bg-gradient-to-br from-[#0B192C] via-[#1E3E62] to-[#003C43] text-white p-6 sm:p-8 shadow-xl border border-slate-700/60 relative overflow-hidden text-right"
      >
        <div className="absolute top-0 start-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider">
              <span>منصة الذكاء البحثي • بيانات تجريبية (Demo Data)</span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs font-mono text-slate-300 bg-white/10 px-3 py-1.5 rounded-full border border-white/10">
                <span>الإصدار:</span>
                <bdi dir="ltr" className="font-bold text-white">
                  {docIntel.publication_year}
                </bdi>
              </div>
            </div>
          </div>

          <div className="text-right">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-snug">
              <bdi dir="auto">{cleanText(docIntel.report_title)}</bdi>
            </h2>
            <p className="text-sm text-slate-200 mt-2 font-medium max-w-3xl flex items-center gap-2 text-right justify-start">
              <Globe className="w-4 h-4 text-blue-400 shrink-0" />
              <span>
                مجال التركيز الاستراتيجي:{" "}
                <bdi dir="auto">{cleanText(docIntel.primary_focus_area)}</bdi>
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Filter Tabs */}
      <div
        dir="rtl"
        className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar justify-start"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                isActive
                  ? "bg-blue-600 text-white shadow-xs font-semibold"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200/80 border border-slate-200/70"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* PILLAR 1: STRATEGIC METHODOLOGY */}
      {(activeTab === "all" || activeTab === "1") && (
        <section
          dir="rtl"
          className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-4 text-right"
        >
          <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold font-mono border border-blue-200 text-sm shrink-0">
              01
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap justify-start">
                <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                  الركيزة 1: المنهجية الاستراتيجية وعدسة المدخلات والمخرجات
                </h3>
                <bdi
                  dir="ltr"
                  className="text-xs font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md"
                >
                  Strategic Methodology
                </bdi>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed text-right">
                تقييم مدخلات البحث والابتكار مقابل المخرجات التجارية لتشخيص مواطن تسرب القيمة وفجوة
                الكفاءة.
              </p>
            </div>
          </div>

          <div
            dir="rtl"
            className="p-6 rounded-xl bg-slate-50 border border-slate-200/80 text-sm sm:text-base text-slate-800 leading-relaxed font-normal text-right whitespace-pre-line"
          >
            {cleanText(methodology.approach)}
          </div>
        </section>
      )}

      {/* PILLAR 2: BASELINES & CHART-READY NUMERICAL DATA */}
      {(activeTab === "all" || activeTab === "2") && (
        <section
          dir="rtl"
          className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-6 text-right"
        >
          <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold font-mono border border-emerald-200 text-sm shrink-0">
              02
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap justify-start">
                <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                  الركيزة 2: خط الأساس والبيانات الرقمية التفاعلية
                </h3>
                <bdi
                  dir="ltr"
                  className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md"
                >
                  Baselines & Visual Data
                </bdi>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed text-right">
                المؤشرات الرقمية المعتمدة والترتيب المقارن، مع توضيح طبيعة ووحدة القياس (النقاط
                المعيارية Score / 100، الأوزان والنسب المئوية %، والأحجام الاستثمارية) لتسهيل
                القراءة التنفيذية.
              </p>
            </div>
          </div>

          {/* Metric Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {baselines.map((metric, idx) => {
              const indicatorClean = cleanText(metric.indicator_name);
              const categoryClean = cleanText(metric.metric_category);
              const rankFormatted = formatRankBadge(metric.global_rank);
              const titleParsed = splitBidiTitle(indicatorClean);

              return (
                <div
                  key={idx}
                  dir="rtl"
                  className="p-4 rounded-xl bg-slate-50/90 border border-slate-200/80 flex flex-col justify-between space-y-3 hover:border-blue-300 transition-all shadow-2xs text-right"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-100 truncate max-w-[200px]">
                      {categoryClean}
                    </span>
                    {rankFormatted && (
                      <span className="text-xs font-bold bg-slate-900 text-white px-2 py-0.5 rounded shrink-0 font-mono">
                        {rankFormatted}
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-slate-900 leading-snug text-right">
                      <span>{titleParsed.main}</span>
                      {titleParsed.sub && (
                        <bdi
                          dir="ltr"
                          className="text-xs font-mono font-medium text-slate-500 ms-1.5 inline-block"
                        >
                          ({titleParsed.sub})
                        </bdi>
                      )}
                    </h4>
                    <div className="mt-2 flex items-baseline gap-2 justify-start">
                      <bdi
                        dir="ltr"
                        className="text-2xl font-extrabold text-slate-900 font-mono tracking-tight"
                      >
                        {cleanText(metric.national_value)}
                      </bdi>
                      {metric.unit && (
                        <span className="text-xs font-bold text-slate-600 font-sans">
                          {metric.unit}
                        </span>
                      )}
                    </div>

                    {/* Explicit Measurement Nature & Context */}
                    <div className="mt-3 pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2 text-xs text-slate-600 font-medium">
                      <span className="inline-flex items-center gap-1.5 bg-white text-slate-700 px-2 py-0.5 rounded-md border border-slate-200/80 shrink-0 font-sans text-xs">
                        <Info className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span>{metric.metric_nature}</span>
                      </span>
                      <span
                        className="text-slate-500 text-xs text-right leading-tight"
                        title={metric.metric_nature}
                      >
                        {metric.metric_nature}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Original Recharts Visualizations (Enforce dir="ltr" so axes & charts render correctly) */}
          {chartData.length > 0 && (
            <div dir="ltr" className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              {/* Bar Chart */}
              <div className="p-5 sm:p-6 rounded-2xl bg-slate-50/60 border border-slate-200/90 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Quantitative Baseline Comparison</span>
                  </h4>
                  <span className="text-xs font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                    Velmora Benchmark
                  </span>
                </div>
                <div className="w-full h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      margin={{ top: 15, right: 15, left: -15, bottom: 35 }}
                      style={{ outline: "none" }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: "#475569", fontWeight: 600 }}
                        angle={-20}
                        textAnchor="end"
                        interval={0}
                        height={45}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(10, 92, 54, 0.05)" }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div
                                dir="rtl"
                                className="bg-white/95 backdrop-blur-md p-3.5 rounded-xl border border-slate-200 shadow-xl space-y-2 text-right font-sans min-w-[220px] max-w-[320px] z-50"
                              >
                                <div className="text-xs font-bold text-slate-900 leading-snug">
                                  {data.fullName || data.name}
                                </div>
                                <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-slate-100">
                                  <span className="text-xs text-blue-700 font-bold bg-blue-50 border border-blue-100 px-2 py-0.5 rounded truncate max-w-[140px]">
                                    {data.category || "المؤشر"}
                                  </span>
                                  <div className="flex items-baseline gap-1.5 shrink-0">
                                    <bdi
                                      dir="ltr"
                                      className="text-sm font-extrabold text-[#0A5C36] font-mono"
                                    >
                                      {data.displayValue}
                                    </bdi>
                                    {data.rank && data.rank !== "N/A" && (
                                      <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                        <bdi dir="ltr">{data.rank}</bdi>
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar
                        dataKey="value"
                        fill="#0A5C36"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={45}
                        style={{ outline: "none" }}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pie / Donut Chart */}
              <div className="p-5 sm:p-6 rounded-2xl bg-slate-50/60 border border-slate-200/90 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <PieIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Metric Distribution & Relative Weight</span>
                  </h4>
                  <span className="text-xs font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                    Component Shares
                  </span>
                </div>
                <div className="w-full h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart style={{ outline: "none" }}>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={4}
                        style={{ outline: "none" }}
                      >
                        {pieData.map((_, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                            style={{ outline: "none" }}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div
                                dir="rtl"
                                className="bg-white/95 backdrop-blur-md p-3 rounded-xl border border-slate-200 shadow-xl space-y-1.5 text-right font-sans min-w-[200px] z-50"
                              >
                                <div className="text-xs font-bold text-slate-900 leading-snug">
                                  {data.fullName || data.name}
                                </div>
                                <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100">
                                  <span className="text-xs text-blue-700 font-bold bg-blue-50 border border-blue-100 px-2 py-0.5 rounded truncate max-w-[130px]">
                                    {data.category || "الوزن النسبي"}
                                  </span>
                                  <bdi
                                    dir="ltr"
                                    className="text-sm font-extrabold text-[#0A5C36] font-mono"
                                  >
                                    {data.displayValue}
                                  </bdi>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Legend
                        wrapperStyle={{ fontSize: "11px", paddingTop: "10px", fontWeight: 600 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* PILLAR 3: CROSS-DIMENSIONAL ANALYSIS */}
      {(activeTab === "all" || activeTab === "3") && (
        <section
          dir="rtl"
          className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-4 text-right"
        >
          <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold font-mono border border-amber-200 text-sm shrink-0">
              03
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap justify-start">
                <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                  الركيزة 3: التحليل الاستراتيجي المتقاطع
                </h3>
                <bdi
                  dir="ltr"
                  className="text-xs font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-md"
                >
                  Cross-Dimensional Strategic Analysis
                </bdi>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed text-right">
                تفكيك التمركز الكلي، تدفقات رأس المال، ومحاور احتجاز المواهب المعرفية في المنظومة
                الوطنية.
              </p>
            </div>
          </div>

          <div
            dir="rtl"
            className="p-6 sm:p-8 rounded-xl bg-gradient-to-br from-slate-50 to-blue-50/40 border border-slate-200 text-sm sm:text-base text-slate-800 leading-loose font-normal whitespace-pre-line text-right"
          >
            {cleanText(crossAnalysis.analysis_text)}
          </div>
        </section>
      )}

      {/* PILLAR 4: STRUCTURAL GAPS */}
      {(activeTab === "all" || activeTab === "4") && (
        <section
          dir="rtl"
          className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-4 text-right"
        >
          <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center font-bold font-mono border border-rose-200 text-sm shrink-0">
              04
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap justify-start">
                <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                  الركيزة 4: الفجوات الهيكلية والملاحظات النظامية
                </h3>
                <bdi
                  dir="ltr"
                  className="text-xs font-mono font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-md"
                >
                  Structural Gaps
                </bdi>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed text-right">
                تشخيص الفجوات المؤسسية والهيكلية وتأثيرها على منظومة البحث والتطوير والابتكار.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {structuralGaps.map((gap, idx) => {
              const titleParsed = splitBidiTitle(cleanText(gap.gap_title));
              const rootClean = cleanText(gap.root_cause_analysis);
              const impactClean = cleanText(gap.strategic_impact);

              return (
                <div
                  key={idx}
                  dir="rtl"
                  className="p-5 sm:p-6 rounded-xl bg-rose-50/40 border border-rose-200/80 border-r-4 border-r-rose-500 space-y-4 text-right"
                >
                  <div className="flex items-center gap-2.5 text-rose-900 justify-start flex-wrap">
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                    <h4 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
                      {titleParsed.main}
                    </h4>
                    {titleParsed.sub && (
                      <bdi
                        dir="ltr"
                        className="text-xs font-mono font-semibold px-2.5 py-1 rounded-md bg-white border border-rose-200 text-rose-800 shadow-2xs"
                      >
                        {titleParsed.sub}
                      </bdi>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                    <div className="p-4 rounded-xl bg-white border border-rose-100 space-y-2 shadow-2xs text-right">
                      <div className="flex items-center gap-2 justify-start">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                        <span className="font-bold text-slate-900 text-xs sm:text-sm">
                          تحليل السبب الجذري
                        </span>
                        <bdi
                          dir="ltr"
                          className="text-xs font-mono text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded font-bold"
                        >
                          Root Cause
                        </bdi>
                      </div>
                      <p className="text-slate-700 leading-relaxed font-normal text-right text-xs sm:text-sm pt-1">
                        {rootClean}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-white border border-rose-100 space-y-2 shadow-2xs text-right">
                      <div className="flex items-center gap-2 justify-start">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                        <span className="font-bold text-slate-900 text-xs sm:text-sm">
                          الأثر على منظومة الابتكار الوطنية
                        </span>
                        <bdi
                          dir="ltr"
                          className="text-xs font-mono text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded font-bold"
                        >
                          Strategic Impact
                        </bdi>
                      </div>
                      <p className="text-slate-700 leading-relaxed font-normal text-right text-xs sm:text-sm pt-1">
                        {impactClean}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* PILLAR 5: KEY STRATEGIC FINDINGS */}
      {(activeTab === "all" || activeTab === "5") && (
        <section
          dir="rtl"
          className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-4 text-right"
        >
          <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold font-mono border border-indigo-200 text-sm shrink-0">
              05
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap justify-start">
                <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                  الركيزة 5: النتائج التنفيذية الرئيسية
                </h3>
                <bdi
                  dir="ltr"
                  className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-md"
                >
                  Executive Key Findings
                </bdi>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed text-right">
                الخلاصات الاستراتيجية المباشرة المعتمدة على البيانات والأرقام التجريبية المقارنة.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {keyFindings.map((finding, idx) => {
              const findingClean = cleanText(finding);

              return (
                <div
                  key={idx}
                  dir="rtl"
                  className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-3.5 text-xs sm:text-sm text-slate-800 leading-relaxed text-right"
                >
                  <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 border border-indigo-200">
                    {idx + 1}
                  </div>
                  <div className="flex-1 font-medium text-slate-800 text-right leading-relaxed">
                    <bdi dir="auto">{findingClean}</bdi>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* PILLAR 6: CORRECTION ROADMAP */}
      {(activeTab === "all" || activeTab === "6") && (
        <section
          dir="rtl"
          className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-4 text-right"
        >
          <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold font-mono border border-emerald-200 text-sm shrink-0">
              06
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap justify-start">
                <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                  الركيزة 6: خارطة طريق الإصلاح التنفيذي
                </h3>
                <bdi
                  dir="ltr"
                  className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md"
                >
                  Strategic Roadmap
                </bdi>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed text-right">
                المبادرات التدخلية ذات الأولوية، الآليات المؤسسية، والعائد المحسوب على الاستثمار
                لصناع القرار.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {roadmap.map((item, idx) => {
              const titleParsed = splitBidiTitle(cleanText(item.initiative_title));
              const roiClean = cleanText(item.expected_roi);

              return (
                <div
                  key={idx}
                  dir="rtl"
                  className="p-6 rounded-2xl bg-gradient-to-br from-emerald-50/50 via-teal-50/30 to-blue-50/30 border border-emerald-200/80 border-r-4 border-r-emerald-600 space-y-4 shadow-xs text-right"
                >
                  <div className="flex items-center justify-between border-b border-emerald-200/60 pb-3 gap-3 flex-wrap">
                    <div className="flex items-center gap-2.5 text-emerald-900 justify-start flex-wrap">
                      <Target className="w-5 h-5 text-emerald-700 shrink-0" />
                      <h4 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900">
                        {titleParsed.main}
                      </h4>
                      {titleParsed.sub && (
                        <bdi
                          dir="ltr"
                          className="text-xs font-mono font-semibold px-2.5 py-0.5 rounded bg-white border border-emerald-200 text-emerald-800 shadow-2xs"
                        >
                          {titleParsed.sub}
                        </bdi>
                      )}
                    </div>
                    <span className="text-xs font-mono font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full border border-emerald-200 shrink-0">
                      المبادرة التنفيذية #{idx + 1}
                    </span>
                  </div>

                  {/* Implementation Steps */}
                  <div className="space-y-2.5">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-slate-700 text-right">
                      خطوات التنفيذ والإجراءات المؤسسية:
                    </h5>
                    <div className="space-y-2">
                      {item.implementation_steps.map((step, sIdx) => {
                        const stepClean = cleanText(step);
                        return (
                          <div
                            key={sIdx}
                            className="p-3.5 rounded-xl bg-white border border-emerald-100/90 text-xs sm:text-sm text-slate-800 flex items-start gap-3 shadow-2xs text-right"
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="font-normal flex-1 text-right leading-relaxed">
                              <bdi dir="auto">{stepClean}</bdi>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Expected ROI */}
                  <div className="p-4 rounded-xl bg-white/90 border border-emerald-200/90 space-y-1.5 shadow-2xs text-right">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5 justify-start">
                      <Zap className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>العائد الاستراتيجي المتوقع وتحقيق القيمة:</span>
                    </span>
                    <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-normal text-right">
                      <bdi dir="auto">{roiClean}</bdi>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
