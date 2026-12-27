import React, { useState } from "react";
import { useLanguage } from "../contexts/LanguageContext";

import {
  Compass,
  Target,
  Layers,
  ShieldCheck,
  Sparkles,
  Clock,
  AlertTriangle,
  Zap,
} from "lucide-react";
import {
  ResponsiveContainer,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Tooltip,
  Legend,
} from "recharts";

export const NationalSynthesisPage: React.FC = () => {
  const { t } = useLanguage();
  // A. 11-Dimension Radar Data (Cross-Report Synthesis)
  const radarData = [
    { subject: "Macro Stability (Yearbook #14)", Velmora: 78, Leader: 95 },
    { subject: "Government Efficiency (#9)", Velmora: 85, Leader: 93 },
    { subject: "Digital Services (Atlas #3)", Velmora: 97, Leader: 100 },
    { subject: "Startup Finance (#9)", Velmora: 82, Leader: 94 },
    { subject: "Skills (#12)", Velmora: 75, Leader: 80 },
    { subject: "Venture Capital (44% Share)", Velmora: 70, Leader: 100 },
    { subject: "AI Compute (Review #7)", Velmora: 82, Leader: 96 },
    { subject: "IP Protection (#21)", Velmora: 61, Leader: 94 },
    { subject: "Universities (#71)", Velmora: 75, Leader: 96 },
    { subject: "Research (#1 Region)", Velmora: 62, Leader: 92 },
    { subject: "Knowledge Outputs (#47)", Velmora: 35, Leader: 64 },
  ];

  // B. Performance Gap Matrix
  const [performanceMatrix, setPerformanceMatrix] = useState([
    {
      dimension: "الإنفاق الإجمالي على البحث والتطوير (R&D % of GDP)",
      current: "1.4% GDP",
      target: "2.5% GDP",
      gap: "عجز هيكلي (-1.1%)",
      priority: "High",
    },
    {
      dimension: "إنفاق قطاع الأعمال على R&D (Business R&D %)",
      current: "0.5% GDP",
      target: "1.2% GDP",
      gap: "عجز هيكلي (-0.7%)",
      priority: "High",
    },
    {
      dimension: "الباحثون لكل مليون نسمة (Researchers / Million)",
      current: "2,350",
      target: "4,000+ باحث",
      gap: "فجوة حادة (-1,650 باحث)",
      priority: "High",
    },
    {
      dimension: "براءات الاختراع الدولية (Patents / bn Crowns)",
      current: "0.62",
      target: "1.5+ (Top 20)",
      gap: "متوسطة",
      priority: "Medium",
    },
    {
      dimension: "ترخيص البراءات الجامعية (Licensed Patents)",
      current: "11%",
      target: "30%+",
      gap: "أقل من هالفوريا (34%)",
      priority: "Medium",
    },
    {
      dimension: "تمويل الشركات الناشئة والنامية (Startup Finance)",
      current: "81.6",
      target: "المحافظة على Top 10",
      gap: "أداء متقدم",
      priority: "Low",
    },
    {
      dimension: "الجامعات في قائمة أفضل 100 عالمياً (Standings Top 100)",
      current: "Lindmere",
      target: "جامعتان في Top 100",
      gap: "خليج كويل في المرتبة #143",
      priority: "Medium",
    },
    {
      dimension: "مؤشر إطار الملكية الفكرية (IP Framework Index)",
      current: "61.30%",
      target: "75.0% (Top 10)",
      gap: "الكفاءة النظامية 78.5% | الحوافز الضريبية 25%",
      priority: "Medium",
    },
    {
      dimension: "الحوسبة الفائقة للذكاء الاصطناعي (AI Review)",
      current: "64,000",
      target: "المحافظة على Top 10",
      gap: "ريادة حوسبية إقليمية",
      priority: "Low",
    },
    {
      dimension: "حصة رأس المال الجريء في الساحل الثلاثي (VC Monitor)",
      current: "1.92B",
      target: "مع تركيز Deep Tech",
      gap: "حصة Deep Tech لا تتجاوز 7%",
      priority: "Medium",
    },
  ]);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High":
        return "bg-rose-100 text-rose-800 border-rose-200 shadow-sm";
      case "Medium":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "Low":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      default:
        return "bg-slate-100 text-slate-800 border-slate-200";
    }
  };

  const handlePriorityToggle = (index: number) => {
    setPerformanceMatrix((prev) => {
      const newMatrix = [...prev];
      const current = newMatrix[index].priority;
      const next = current === "High" ? "Medium" : current === "Medium" ? "Low" : "High";
      newMatrix[index] = { ...newMatrix[index], priority: next };
      return newMatrix;
    });
  };

  // C. Strategic Roadmap Phases (3 Years)
  const roadmap = [
    {
      phase: "السنة الأولى: إصلاح البنية التشريعية والتمكينية",
      initiatives: [
        {
          action:
            "توقيع اتفاقية مستوى الخدمة (SLA) مع مراكز سوندهولت لتخصيص 20% من ساعات الحوسبة للشركات الجامعية المتخصصة في التقنية العميقة.",
          partner: "Sundholt Compute Centre",
          kpi: "20% Compute Allocation",
        },
        {
          action:
            "تأسيس مختبرات النمذجة المشتركة في ليندمير وخليج كويل بتمويل مشترك بين صندوق الابتكار والجامعات.",
          partner: "Velmora Innovation Fund",
          kpi: "2 Shared Labs Active",
        },
        {
          action:
            "إطلاق مبادرة المسارات السريعة (Fast-Track) لترخيص ابتكارات الذكاء الاصطناعي والأبحاث الحيوية لتقليص مدة التسجيل.",
          partner: "Velmora Patent Office",
          kpi: "90 Days Max Licensing",
        },
        {
          action:
            "توسيع حوافز دخل براءات الاختراع عبر نظام (Patent Box) لتشمل جميع الصناعات بدلاً من صناعتين.",
          partner: "Velmora Tax Office",
          kpi: "All Industries Covered",
        },
      ],
    },
    {
      phase: "السنة الثانية: التمويل الجريء والتحويل التجاري",
      initiatives: [
        {
          action:
            "إنشاء صندوق تمويل مشترك (Co-matching Fund) مع المستثمرين الأفراد بسقف 50 مليون كراون لشركات الأجهزة الناشئة.",
          partner: "Kestrel Network",
          kpi: "50M Crowns Matching Limit",
        },
        {
          action:
            "إلزام مكاتب نقل التقنية (TTOs) في أربع جامعات باعتماد نماذج ترخيص موحدة لحقوق الملكية الفكرية.",
          partner: "4 Universities",
          kpi: "100% TTO Standardization",
        },
        {
          action:
            "تخصيص 10% من المشتريات العامة لمنتجات براءات الاختراع الوطنية الناشئة كمشترٍ أول (First Buyer).",
          partner: "Public Purchasing Office",
          kpi: "10% Procurement Share",
        },
        {
          action: "ربط حوافز المكاتب الإقليمية بنسب الاستثمار المباشر في مختبرات R&D المحلية.",
          partner: "Tidewater Council",
          kpi: "5 Regional Labs Established",
        },
      ],
    },
    {
      phase: "السنة الثالثة: النضج والأثر الاقتصادي الشامل",
      initiatives: [
        {
          action:
            "دمج نتائج مؤشرات R&D بشكل مباشر ضمن معادلة تخصيص الميزانيات السنوية للجامعات العامة.",
          partner: "Velmora Budget Office",
          kpi: "R&D = 15% of Weight",
        },
        {
          action:
            "إطلاق تحديات الـ 'Reverse Pitch' حيث تعرض الشركات الصناعية الكبرى اختناقاتها ليتم حلها من قبل الشركات المحلية الصغيرة والمتوسطة.",
          partner: "Marrel Industry Group",
          kpi: "5 Annual Reverse Pitches",
        },
        {
          action: "تصدير أول 10 تقنيات (Deep Tech) مبنية على أبحاث محلية إلى أسواق الساحل الثلاثي.",
          partner: "Tri-Coast Trade Desk",
          kpi: "100M+ Export Value",
        },
        {
          action:
            "إدراج 3 شركات تقنية عميقة ناشئة في السوق المالية مدعومة بالكامل بمنظومة الابتكار الوطنية.",
          partner: "Lindmere Exchange",
          kpi: "3 DeepTech Listings",
        },
      ],
    },
  ];

  // D. Strategic Quadrants
  const quadrants = [
    {
      name: "محور النضج المؤسسي وجاذبية الاستثمار الأجنبي المباشر",
      reports: ["Competitiveness Yearbook", "Investment Report", "Entrepreneurship Survey"],
      color: "text-emerald-600",
      gap: "تركيز الاستثمارات الأجنبية المباشرة في الإنتاج والمبيعات دون اشتراطات لنقل التقنية، حيث لا يذهب إلى البحث والتقنية سوى 12.5%.",
      directive: "حوكمة حوافز المكاتب الإقليمية بمعايير نقل التقنية وعدد المختبرات المنفذة محلياً.",
    },
    {
      name: "كفاءة رأس المال البشري وقوة البحث الأساسي",
      reports: ["University Standings (#71)", "AI Review (#7)"],
      color: "text-blue-600",
      gap: "تمركز قوة الحوسبة والمواهب الأكاديمية في الأبحاث الأساسية دون ربطها بحل تحديات القطاع الصناعي مباشرة.",
      directive:
        "توحيد سياسات الترخيص التقني (TTOs) لضمان انسيابية نقل الابتكارات من المختبرات الجامعية إلى الصناعة.",
    },
    {
      name: "سيولة رأس المال الجريء وتسارع المنظومة الناشئة",
      reports: ["VC Monitor (1.92B)", "Startup Cities"],
      color: "text-amber-600",
      gap: "استحواذ قطاعات التجارة الإلكترونية والخدمات المالية على 58% من السيولة الجريئة، مما يسبب جفافاً تمويلياً لمراحل تأسيس الـ DeepTech.",
      directive:
        "تأسيس صندوق (Co-matching Fund) مشترك يستهدف تمويل تصنيع الأجهزة والنماذج الأولية حصراً.",
    },
    {
      name: "الفجوة الهيكلية للابتكار وتحديات التحويل التجاري",
      reports: ["World Innovation Atlas (#24)", "IP Framework", "Research Tracker"],
      color: "text-rose-600",
      gap: "الفجوة الحرجة بين المدخلات والبنية التحتية الممتازة مقابل ضآلة مخرجات براءات الاختراع المترجمة تجارياً.",
      directive:
        "تأسيس حاضنات تقنية عميقة مرتبطة بمكتب البراءات لتسريع إجراءات الترخيص للاختراعات.",
    },
  ];

  return (
    <div className="space-y-10 pb-20 w-full font-sans">
      {/* 1. HERO BANNER: THE STRATEGIC MANDATE */}
      <div className="bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 text-white shadow-2xl rounded-3xl p-8 sm:p-10 mb-10 border border-emerald-800/30 relative overflow-hidden">
        <div className="absolute top-0 end-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-6 w-full flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3.5 py-1 rounded-full text-xs font-bold shadow-2xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span dir="rtl">
              التحليل التجميعي الشامل عبر 11 تقريراً دولياً (بيانات تجريبية 2041/2042)
            </span>
          </div>

          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight leading-tight text-center">
            National Strategic Synthesis & R&D Macro Command Center
          </h1>

          <p
            dir="rtl"
            className="text-base md:text-lg text-emerald-100/90 leading-relaxed font-medium text-center max-w-4xl mx-auto"
          >
            تمتلك فيلمورا كل المقومات الاقتصادية والمؤسسية والبنية التحتية لتصبح قوة ابتكارية
            عالمية، مع تحقيق نتائج متقدمة مثل{" "}
            <strong>
              وصول معهد ليندمير للتقنية إلى المرتبة #71 عالمياً في University Standings 2042
            </strong>{" "}
            و<strong>المرتبة #7 عالمياً في حوسبة الذكاء الاصطناعي (64,000 معالج)</strong> و
            <strong>المرتبة #24 في الأطلس العالمي للابتكار</strong>. يتركز التحدي الوطني في تسريع
            تحويل الاستثمارات والمدخلات إلى براءات اختراع مرخصة تجارياً وتجاوز الفجوات الهيكلية في
            تسويق الأبحاث.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 w-full">
            <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-5 hover:bg-white/15 transition-all flex flex-col justify-between shadow-lg text-end">
              <span className="text-xs font-bold text-slate-300 mb-2">
                <bdi>الأطلس العالمي للابتكار</bdi>
              </span>
              <div className="text-2xl md:text-3xl font-black text-white font-mono">
                <bdi>المرتبة #24</bdi>
              </div>
              <span className="text-[11px] font-semibold text-emerald-300 mt-2">
                <bdi>المدخلات #17 • المخرجات #38</bdi>
              </span>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-5 hover:bg-white/15 transition-all flex flex-col justify-between shadow-lg text-end">
              <span className="text-xs font-bold text-slate-300 mb-2">
                <bdi>تصنيف الجامعات 2042</bdi>
              </span>
              <div className="text-2xl md:text-3xl font-black text-white font-mono">
                <bdi>Lindmere #71</bdi>
              </div>
              <span className="text-[11px] font-semibold text-emerald-300 mt-2">
                <bdi>Quill Bay #143 • Sundholt #218</bdi>
              </span>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-5 hover:bg-white/15 transition-all flex flex-col justify-between shadow-lg text-end">
              <span className="text-xs font-bold text-slate-300 mb-2">
                <bdi>حوسبة الذكاء الاصطناعي</bdi>
              </span>
              <div className="text-2xl md:text-3xl font-black text-white font-mono">
                <bdi>المرتبة #7</bdi>
              </div>
              <span className="text-[11px] font-semibold text-emerald-300 mt-2">
                <bdi>64,000 معالج معياري</bdi>
              </span>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-5 hover:bg-white/15 transition-all flex flex-col justify-between shadow-lg text-end">
              <span className="text-xs font-bold text-slate-300 mb-2">
                <bdi>إطار الملكية الفكرية</bdi>
              </span>
              <div className="text-2xl md:text-3xl font-black text-white font-mono">
                <bdi>المرتبة #21</bdi>
              </div>
              <span className="text-[11px] font-semibold text-emerald-300 mt-2">
                <bdi>الكفاءة النظامية 78.5%</bdi>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. THE MACRO RADAR & QUADRANT SCATTER */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* A. 11-DIMENSION RADAR */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-4">
          <div
            className="flex items-center justify-between border-b border-slate-100 pb-4"
            dir="rtl"
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-blue-600 uppercase tracking-wider">
                <Compass className="w-4 h-4" />
                <span>رادار الأداء الاستراتيجي</span>
              </div>
              <h3 className="text-xl font-black text-slate-900 mt-1 text-end" dir="ltr">
                {t("synth_radar")}
              </h3>
            </div>
            <span
              className="text-xs font-mono bg-blue-50 text-blue-700 px-3 py-1 rounded-full font-bold border border-blue-100"
              dir="ltr"
            >
              Velmora vs Leader
            </span>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed" dir="rtl">
            مقارنة أداء فيلمورا في أبعاد التقارير الـ 11 الدولية: تظهر الريادة العالية في الاستقرار
            الكلي والسياسات والبنية التحتية والذكاء الاصطناعي، مقابل حاجة التوسع في مخرجات تسويق
            الأبحاث والملكية الفكرية.
          </p>

          <div className="w-full h-[400px] pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="62%" data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: "#334155", fontSize: 10, fontWeight: 600 }}
                />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(255, 255, 255, 0.96)",
                    borderRadius: "12px",
                    border: "1px solid #E2E8F0",
                    color: "#0F172A",
                    fontSize: "12px",
                    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1)",
                  }}
                  formatter={(val: number, name: string) => [`${val} / 100`, name]}
                />
                <Radar
                  name="فيلمورا (Velmora)"
                  dataKey="Velmora"
                  stroke="#0A5C36"
                  fill="#0A5C36"
                  fillOpacity={0.45}
                />
                <Radar
                  name="المتصدر العالمي (Global Leader)"
                  dataKey="Leader"
                  stroke="#1E293B"
                  fill="#1E293B"
                  fillOpacity={0.15}
                />
                <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* B. SCATTER / QUADRANT CHART */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-4 flex flex-col justify-between">
          <div>
            <div
              className="flex items-center justify-between border-b border-slate-100 pb-4"
              dir="rtl"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 uppercase tracking-wider">
                  <Layers className="w-4 h-4" />
                  <span>التحليل الهيكلي الشامل</span>
                </div>
                <h3 className="text-xl font-black text-slate-900 mt-1 text-end" dir="rtl">
                  {t("synth_quadrants")}
                </h3>
              </div>
              <span
                className="text-xs font-mono bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full font-bold border border-indigo-100"
                dir="ltr"
              >
                11 Benchmark Reports
              </span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed mt-4" dir="rtl">
              تصنيف التقارير المرجعية ضمن أربعة أبعاد استراتيجية تقيّم دورة الابتكار الوطنية: بدءاً من{" "}
              <strong>النضج المؤسسي</strong> و<strong>توليد المعرفة</strong>، مروراً بـ{" "}
              <strong>التمويل الجريء</strong>، وصولاً إلى تحديات <strong>التحويل التجاري</strong>.
            </p>

            {/* Custom Quadrant Visual Matrix */}
            <div
              className="mt-6 grid grid-cols-1 xl:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/90 text-xs"
              dir="rtl"
            >
              {quadrants.map((quad, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col space-y-2.5"
                >
                  <div>
                    <span
                      className={`text-[11px] font-bold ${quad.color} uppercase font-mono leading-tight block mb-1`}
                    >
                      {quad.name}
                    </span>
                    <p className="text-[11px] font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded inline-block">
                      التقارير: {quad.reports.join(" • ")}
                    </p>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 space-y-2 mt-auto">
                    <div>
                      <span className="text-[10px] font-bold text-rose-700 block mb-0.5 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> الفجوة الهيكلية (Structural Gap):
                      </span>
                      <p className="text-[11px] font-medium text-slate-700 leading-snug">
                        {quad.gap}
                      </p>
                    </div>
                    <div className="border-t border-slate-200/60 pt-2">
                      <span className="text-[10px] font-bold text-emerald-700 block mb-0.5 flex items-center gap-1">
                        <Zap className="w-3 h-3" /> التوجيه الاستراتيجي (Strategic Directive):
                      </span>
                      <p className="text-[11px] font-medium text-slate-700 leading-snug">
                        {quad.directive}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. PERFORMANCE MATRIX TABLE */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4" dir="rtl">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 uppercase tracking-wider">
              <Target className="w-4 h-4" />
              <span>مصفوفة فجوات الأداء والمستهدفات الوطنية</span>
            </div>
            <h3 className="text-xl font-black text-slate-900 mt-1 text-end" dir="ltr">
              National Performance Gap Matrix
            </h3>
          </div>
          <span
            className="text-xs font-mono bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full font-bold border border-emerald-100"
            dir="ltr"
          >
            Demo Benchmarks
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-end text-xs">
            <thead className="bg-slate-50 text-slate-700 uppercase font-bold text-[11px] border-b border-slate-200">
              <tr>
                <th className="p-3.5 text-center">الأولوية</th>
                <th className="p-3.5 text-center">حجم الفجوة والتوصيف</th>
                <th className="p-3.5 text-center">المستهدف الوطني (2050)</th>
                <th className="p-3.5 text-center">الوضع الحالي (Demo 2041/2042)</th>
                <th className="p-3.5 text-end">البُعد الاستراتيجي / المؤشر</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 font-medium text-end">
              {performanceMatrix.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3.5 text-center">
                    <button
                      onClick={() => handlePriorityToggle(idx)}
                      className={`px-3.5 py-1 rounded-full text-[10px] font-bold border transition-all cursor-pointer hover:opacity-90 active:scale-95 min-w-[70px] ${getPriorityColor(row.priority)}`}
                    >
                      {row.priority}
                    </button>
                  </td>
                  <td className="p-3.5 text-center text-slate-600">
                    <bdi>{row.gap}</bdi>
                  </td>
                  <td className="p-3.5 text-center font-mono text-slate-700">
                    <bdi>{row.target}</bdi>
                  </td>
                  <td
                    className="p-3.5 text-center font-mono font-bold text-blue-700 bg-blue-50/30 rounded"
                    dir="ltr"
                  >
                    {row.current}
                  </td>
                  <td className="p-3.5 font-bold text-slate-900 text-end">
                    <bdi>{row.dimension}</bdi>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. STRATEGIC ROADMAP PHASES */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4" dir="rtl">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 uppercase tracking-wider">
              <Clock className="w-4 h-4" />
              <span>خارطة طريق التحول والإصلاح الهيكلي للمنظومة</span>
            </div>
            <h3 className="text-xl font-black text-slate-900 mt-1 text-end w-full flex items-center justify-start gap-2">
              <span>خارطة الطريق الاستراتيجية للتحول والإصلاح الهيكلي</span>
            </h3>
          </div>
          <span
            className="text-xs font-mono bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full font-bold border border-indigo-100"
            dir="ltr"
          >
            3 Phased Execution
          </span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" dir="rtl">
          {roadmap.map((phase, pIdx) => (
            <div
              key={pIdx}
              className="p-6 rounded-2xl bg-slate-50/60 border border-slate-200/80 flex flex-col space-y-4 shadow-2xs hover:border-indigo-300 hover:shadow-md transition-all relative overflow-hidden group"
            >
              <div className="absolute top-0 end-0 w-2 h-full bg-indigo-500/20 group-hover:bg-indigo-500/50 transition-colors" />
              <div className="space-y-1.5 border-b border-slate-200/60 pb-3">
                <span className="text-[10px] font-bold text-indigo-700 uppercase font-mono bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
                  Phase {pIdx + 1}
                </span>
                <h4 className="text-base font-extrabold text-slate-900 tracking-tight leading-snug pt-1">
                  {phase.phase}
                </h4>
              </div>
              <ul className="space-y-4 pt-2" dir="rtl">
                {phase.initiatives.map((init, iIdx) => (
                  <li
                    key={iIdx}
                    className="flex flex-col space-y-2 text-sm text-slate-700 font-medium text-end"
                  >
                    <div className="flex items-start">
                      <span className="text-indigo-500 ms-2 font-black text-lg leading-none mt-[-2px]">
                        •
                      </span>
                      <span className="leading-relaxed text-xs pe-1">{init.action}</span>
                    </div>
                    <div className="flex items-center gap-2 pe-4 flex-wrap" dir="ltr">
                      <span className="inline-flex items-center gap-1 text-[10px] bg-slate-800 text-slate-100 px-2 py-1 rounded-md font-bold shadow-xs">
                        <ShieldCheck className="w-3 h-3" /> Partner: {init.partner}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-100 text-emerald-800 px-2 py-1 rounded-md font-bold border border-emerald-200 shadow-xs">
                        <Target className="w-3 h-3" /> KPI: {init.kpi}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
