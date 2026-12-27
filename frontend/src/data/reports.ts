/**
 * Cards and briefs of the eleven demo reports. Every institute, place and figure is invented.
 * The figures match the PDF files in `backend/demo/reports`, and each id is the name of its file.
 */

import type { DomainClassType, IntelligenceReport, SixPillarReport } from "../types";

export interface DemoReport extends IntelligenceReport {
  categoryTag: string;
  badgeText: string;
  domain_class: DomainClassType;
}

type Baseline = [
  category: string,
  arabic: string,
  english: string,
  value: string,
  rank: number | null,
  unit: Unit,
];

interface Source {
  id: string;
  logo: string;
  domain: string;
  title: string;
  organization: string;
  categoryTag: string;
  domainClass: DomainClassType;
  badge: string;
  timeframe: string;
  schedule: string;
  summary: string;
  executive: string;
  focus: string;
  approach: string;
  baselines: Baseline[];
  cross: string;
  gaps: Array<[title: string, cause: string, impact: string]>;
  findings: string[];
  roadmap: Array<[title: string, steps: string[], result: string]>;
  overview: string;
  standing: string;
  chart: {
    title: string;
    rows: Array<Record<string, string | number>>;
    series: string[];
    type?: "bar" | "line";
  };
  regional: string;
  swot: [strength: string, weakness: string, opportunity: string, threat: string];
  levers: string[];
}

const UNITS = {
  score: ["نقطة (Score / 100)", "نقاط معيارية (Score / 100)"],
  ten: ["نقطة (Score / 10)", "نقاط معيارية (Score / 10)"],
  gdp: ["من الناتج المحلي", "نسبة مئوية (% GDP)"],
  percent: ["نسبة مئوية", "مقياس مئوي (%)"],
  growth: ["معدل نمو سنوي", "معدل نمو مئوي (%)"],
  crowns: ["مليار كراون", "حجم استثماري (Crowns)"],
  chips: ["معالج معياري مكافئ", "بنية حوسبة (Accelerators)"],
  papers: ["ورقة بحثية محكمة", "إنتاج بحثي تراكمي"],
  patents: ["براءة / مليار كراون", "كثافة براءات الاختراع (Patent Density)"],
  people: ["باحث / مليون نسمة", "كثافة الباحثين (Researchers)"],
  count: ["عدد", "قيمة عددية (Count)"],
  months: ["شهراً", "مدة زمنية (Months)"],
  years: ["سنة", "مدة زمنية (Years)"],
  share: ["حصة بحثية", "حصة كسرية (Fractional Share)"],
} as const;
type Unit = keyof typeof UNITS;

/** The leading economy for each category, shown under the axis labels of the charts. */
export const CATEGORY_LEADERS: Record<string, { country: string; mark: string; label: string }> =
  {};

const MARKS: Record<string, string> = {
  Halvoria: "🔵",
  Aurelind: "🟠",
  Caldrith: "🟢",
  Velmora: "🟩",
  "Port Halvor": "🔵",
  "Aurelind City": "🟠",
};

function leaders(entries: Array<[category: string, country: string, label?: string]>) {
  for (const [category, country, label] of entries)
    CATEGORY_LEADERS[category] = { country, mark: MARKS[country], label: label ?? category };
}

leaders([
  ["Institutions", "Halvoria"],
  ["Human Capital", "Aurelind"],
  ["Infrastructure", "Halvoria"],
  ["Market Depth", "Aurelind"],
  ["Business Activity", "Halvoria", "Business Act."],
  ["Knowledge Outputs", "Halvoria", "Knowledge"],
  ["Creative Outputs", "Caldrith", "Creative"],
  ["Compute Capacity", "Halvoria"],
  ["Firm Adoption", "Halvoria"],
  ["Private Investment", "Halvoria"],
  ["Research Papers", "Aurelind"],
  ["Language Models", "Halvoria"],
  ["Schools", "Aurelind"],
  ["Technical Skills", "Caldrith"],
  ["Higher Education", "Halvoria", "Higher Ed."],
  ["Digital Access", "Halvoria"],
  ["R&I Sector", "Halvoria"],
  ["Knowledge Economy", "Aurelind", "Knowl. Econ."],
  ["Enabling Env", "Aurelind"],
  ["Economic Performance", "Halvoria", "Economic Perf."],
  ["Government Efficiency", "Aurelind", "Gov Efficiency"],
  ["Business Efficiency", "Halvoria"],
  ["Core Infrastructure", "Aurelind", "Infrastructure"],
  ["System Efficiency", "Aurelind"],
  ["Patents", "Halvoria"],
  ["Trademarks", "Halvoria"],
  ["Enforcement", "Aurelind"],
  ["Commercial Use", "Halvoria"],
  ["Performance", "Port Halvor"],
  ["Funding", "Port Halvor"],
  ["Market Reach", "Aurelind City"],
  ["Talent", "Port Halvor"],
  ["Knowledge", "Aurelind City"],
]);

const SOURCES: Source[] = [
  {
    id: "world-innovation-atlas",
    logo: "meridian",
    domain: "meridian.example",
    title: "World Innovation Atlas 2041/2042",
    organization: "Meridian Institute for Innovation Metrics",
    categoryTag: "Cross-cutting",
    domainClass: "POLICY_AND_IP",
    badge: "Rank #24 (Score 52.40)",
    timeframe: "2041/2042",
    schedule: "Published annually in September",
    summary:
      "The World Innovation Atlas 2041/2042 captures the innovation systems of 120 economies.",
    executive:
      "تحتل فيلمورا المرتبة #24 من بين 120 اقتصاداً بنتيجة 52.40 نقطة. تتقدم في مدخلات الابتكار (المرتبة #17) بينما تتأخر في المخرجات (المرتبة #38)، وهي فجوة كفاءة تبلغ 21 مركزاً.",
    focus: "Meridian Institute for Innovation Metrics",
    approach:
      "يعتمد الأطلس على هيكل من مستويين رئيسيين: مدخلات الابتكار (5 محاور: المؤسسات #15، رأس المال البشري #28، البنية التحتية #12، عمق السوق #19، ونشاط الأعمال #36) ومخرجات الابتكار (محورين: المخرجات المعرفية #47 والمخرجات الإبداعية #33). تبلغ فجوة كفاءة الابتكار 21 مركزاً بين المدخلات (المرتبة #17) والمخرجات (المرتبة #38)، مما يحدد أولوية العمل في تسريع التحويل التجاري للأبحاث.",
    baselines: [
      ["Overall Standing", "الترتيب العام في الأطلس", "Overall Score", "52.40", 24, "score"],
      ["Innovation Inputs", "مدخلات الابتكار", "Innovation Inputs", "61.80", 17, "score"],
      ["Innovation Outputs", "مخرجات الابتكار", "Innovation Outputs", "39.10", 38, "score"],
      ["Digital Services", "استخدام الخدمات الرقمية", "Digital Services", "96.5", 3, "score"],
      [
        "Venture & Clusters",
        "تطوير العناقيد الابتكارية",
        "Cluster Development",
        "84.2",
        8,
        "score",
      ],
      ["Venture & Clusters", "تمويل الشركات الناشئة", "Startup Finance", "81.6", 9, "score"],
      ["R&D Expenditure", "الإنفاق الكلي على البحث والتطوير", "R&D % GDP", "1.4%", null, "gdp"],
      ["R&D Expenditure", "بحوث قطاع الأعمال", "Business R&D", "0.5%", 44, "gdp"],
      ["Intellectual Property", "براءات الاختراع الدولية", "Intl. Patents", "0.62", 41, "patents"],
      ["Productivity", "نمو إنتاجية العمل السنوي", "Labour Productivity", "0.6%", 88, "growth"],
    ],
    cross:
      "يكشف التحليل المتقاطع لبيانات الأطلس عن مفارقة هيكلية واضحة: تمتلك فيلمورا بنية رقمية وتمويلية متقدمة تضعها ضمن العشرة الأوائل في 3 مؤشرات فرعية (الخدمات الرقمية #3، العناقيد #8، وتمويل الشركات الناشئة #9). ومع ذلك، تتراجع في المخرجات المعرفية إلى المرتبة #47. يعود هذا التباين إلى انخفاض مساهمة قطاع الأعمال في البحث والتطوير وضعف مكاتب نقل التقنية في الجامعات.",
    gaps: [
      [
        "فجوة كفاءة الابتكار (Innovation Efficiency Gap)",
        "الفرق بين مدخلات الابتكار (المرتبة #17) ومخرجاته (المرتبة #38) يبلغ 21 مركزاً نتيجة تعثر تحويل البراءات والأبحاث إلى منتجات تجارية.",
        "تتسع الفجوة في الإصدار القادم إذا استمر نمو المدخلات أسرع من المخرجات.",
      ],
      [
        "ضعف نمو إنتاجية العمل (Labour Productivity Drag)",
        "سجلت فيلمورا نمواً محدوداً في إنتاجية العمل (0.6% | المرتبة #88)، مما يشكل العائق الأكبر أمام تحسين ركيزة المعرفة.",
        "يستوجب توجيه مشاريع الأتمتة والذكاء الاصطناعي نحو القطاعات الصناعية لرفع الكفاءة التشغيلية.",
      ],
      [
        "انخفاض إنفاق قطاع الأعمال على R&D (Business R&D)",
        "ينفذ قطاع الأعمال بحوثاً تعادل 0.5% فقط من الناتج المحلي (المرتبة #44)، وتشتري الشركات معظم معداتها المتقدمة من الخارج.",
        "يحد من تطوير الصناعات المتقدمة محلياً ويزيد الاعتماد على استيراد التقنيات الجاهزة.",
      ],
    ],
    findings: [
      "تحتل فيلمورا الترتيب العام #24 من 120 اقتصاداً بنقاط 52.40/100.",
      "الخدمات الرقمية هي أقوى المؤشرات بنتيجة 96.5 نقطة والمرتبة #3.",
      "فجوة الكفاءة بين المدخلات (#17) والمخرجات (#38) هي النتيجة الرئيسية لهذا الإصدار.",
      "الصادرات عالية التقنية لا تتجاوز 3.8% من إجمالي التجارة.",
    ],
    roadmap: [
      [
        "برنامج المنح المطابقة لبحوث قطاع الأعمال",
        [
          "إطلاق منح مطابقة تغطي نصف تكلفة المشاريع البحثية المشتركة مع الجامعات.",
          "ربط المنحة بتسجيل براءة أو نموذج أولي خلال 24 شهراً.",
        ],
        "رفع بحوث قطاع الأعمال من 0.5% إلى 1.2% من الناتج المحلي خلال عشر سنوات.",
      ],
      [
        "مكاتب مشتركة لنقل التقنية",
        ["دمج خدمات الترخيص لأربع جامعات في مكتب واحد.", "نشر نموذج ترخيص موحد للشركات المحلية."],
        "تقليص فجوة المدخلات والمخرجات إلى أقل من 10 مراكز.",
      ],
    ],
    overview: `يعتمد الأطلس العالمي للابتكار (World Innovation Atlas) على هيكل متوازن من مستويين رئيسيين (مدخلات ومخرجات) مقسمين على 7 ركائز أساسية (Pillars).

### المتصدرون العالميون لكل ركيزة (Pillar Global Leaders #1):

| الركيزة (Atlas Pillar) | المتصدر العالمي (#1 Leader) | نقاط المتصدر (Leader Score) | نقاط فيلمورا (Velmora Score) |
| --- | --- | --- | --- |
| **Institutions (المؤسسات)** | **🔵 Halvoria** | 88.0 | 72.4 (#15) |
| **Human Capital (رأس المال البشري)** | **🟠 Aurelind** | 69.5 | 51.3 (#28) |
| **Infrastructure (البنية التحتية)** | **🔵 Halvoria** | 74.2 | 66.9 (#12) |
| **Market Depth (عمق السوق)** | **🟠 Aurelind** | 71.0 | 58.7 (#19) |
| **Business Activity (نشاط الأعمال)** | **🔵 Halvoria** | 66.3 | 44.6 (#36) |
| **Knowledge Outputs (المخرجات المعرفية)** | **🔵 Halvoria** | 63.8 | 35.2 (#47) |
| **Creative Outputs (المخرجات الإبداعية)** | **🟢 Caldrith** | 60.4 | 43.0 (#33) |

📌 **إيضاح استراتيجي للصدارة العالمية:** هالفوريا هي المتصدرة العامة للأطلس (#1 Overall بمجموع 71.90 نقطة) بفضل استقرارها في المراكز الأولى في أربع ركائز، بينما تتصدر أوريليند ركيزتين وكالدريث ركيزة المخرجات الإبداعية.`,
    standing: `### 1.2 المسار والترتيب في الأطلس العالمي للابتكار:

| المؤشر الرئيسي | النقاط | الترتيب العالمي | التقييم |
| --- | --- | --- | --- |
| **الترتيب العام في الأطلس (Overall Score)** | 52.40 | **#24** | متقدم |
| **مدخلات الابتكار (Innovation Inputs)** | 61.80 | **#17** | قوي |
| **مخرجات الابتكار (Innovation Outputs)** | 39.10 | **#38** | فجوة كفاءة |
| **استخدام الخدمات الرقمية (Digital Services)** | 96.5 | **#3** | ريادة |
| **تطوير العناقيد الابتكارية (Cluster Development)** | 84.2 | **#8** | ★★★★★ ضمن أول 10 |
| **تمويل الشركات الناشئة (Startup Finance)** | 81.6 | **#9** | ★★★★★ ضمن أول 10 |
| **الإنفاق الكلي على البحث والتطوير (R&D % GDP)** | 1.4% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **بحوث قطاع الأعمال (Business R&D)** | 0.5% | **#44** | ★★★ ضمن أول 50 |
| **براءات الاختراع الدولية (Intl. Patents)** | 0.62 | **#41** | ★★★ ضمن أول 50 |
| **نمو إنتاجية العمل السنوي (Labour Productivity)** | 0.6% | **#88** | أولوية تحسين |`,
    chart: {
      title: "Velmora vs Leading Economy: 7 Atlas Pillars (Scores 0-100)",
      rows: [
        { category: "Institutions", Velmora: 72.4, Leader: 88.0, Average: 48.1 },
        { category: "Human Capital", Velmora: 51.3, Leader: 69.5, Average: 37.0 },
        { category: "Infrastructure", Velmora: 66.9, Leader: 74.2, Average: 45.2 },
        { category: "Market Depth", Velmora: 58.7, Leader: 71.0, Average: 40.3 },
        { category: "Business Activity", Velmora: 44.6, Leader: 66.3, Average: 33.8 },
        { category: "Knowledge Outputs", Velmora: 35.2, Leader: 63.8, Average: 27.4 },
        { category: "Creative Outputs", Velmora: 43.0, Leader: 60.4, Average: 28.9 },
      ],
      series: ["Velmora", "Leader", "Average"],
    },
    regional: `### 1.3 التحليل المقارن مع اقتصادات الساحل الثلاثي:

تأتي فيلمورا في المركز الثاني ضمن اقتصادات الساحل الثلاثي بعد أوستراني:

| الاقتصاد | الترتيب العام | النقاط (Score) | ترتيب المدخلات | ترتيب المخرجات | براءات لكل مليار كراون |
| --- | --- | --- | --- | --- | --- |
| **أوستراني (Ostrany)** | #19 | 55.10 | #15 | #29 | 0.71 |
| **فيلمورا (Velmora)** | **#24** | **52.40** | **#17** | **#38** | **0.62** |
| **كالدريث (Caldrith)** | #31 | 48.30 | #30 | #34 | 0.58 |
| **مارينزا (Marenza)** | #45 | 42.70 | #41 | #52 | 0.33 |
| **سولفين (Solvane)** | #58 | 38.90 | #55 | #63 | 0.21 |
| **برينيك (Brennick)** | #71 | 34.60 | #66 | #78 | 0.12 |`,
    swot: [
      "**نقاط القوة:** الخدمات الرقمية (#3) وتطوير العناقيد (#8) وتمويل الشركات الناشئة (#9).",
      "**نقاط الضعف:** المخرجات المعرفية (#47) وبحوث قطاع الأعمال التي لا تتجاوز 0.5% من الناتج المحلي.",
      "**الفرص:** المنح المطابقة ومكاتب نقل التقنية المشتركة بين الجامعات.",
      "**التهديدات:** نمو المدخلات أسرع من المخرجات وضعف إنتاجية العمل (#88).",
    ],
    levers: [
      "**رفع بحوث قطاع الأعمال:** إطلاق منح مطابقة تستهدف 1.2% من الناتج المحلي خلال عشر سنوات.",
      "**توحيد نقل التقنية:** إنشاء مكاتب ترخيص مشتركة لتسريع وصول البراءات إلى الشركات المحلية.",
      "**تحفيز الإنتاجية:** توجيه مشاريع الأتمتة إلى المصانع المتوسطة ذات النمو المنخفض.",
    ],
  },
  {
    id: "compute-and-ai-review",
    logo: "norvane",
    domain: "norvane-lab.example",
    title: "Compute and AI Review 2042",
    organization: "Norvane Laboratory for Applied AI",
    categoryTag: "Cross-cutting",
    domainClass: "MACRO_COMPETITIVENESS",
    badge: "Compute #7 Globally",
    timeframe: "2042",
    schedule: "Published annually in April",
    summary:
      "The 2042 review tracks AI compute capacity, private investment, adoption by firms and language models in 45 economies.",
    executive:
      "تحتل فيلمورا المرتبة #7 من 45 اقتصاداً في سعة الحوسبة بواقع 64,000 معالج قيد الاستخدام، مع نمو تبني الشركات للذكاء الاصطناعي من 26.0% إلى 37.5% خلال عام واحد.",
    focus: "Norvane Laboratory for Applied AI",
    approach:
      "يقيس التقرير انتشار الذكاء الاصطناعي عبر 5 أبعاد: سعة الحوسبة، وتبني الشركات، والاستثمار الخاص، والأوراق البحثية، والنماذج اللغوية. تُحسب المعالجات المركبة والمستخدمة فعلياً وتُحول إلى وحدة معيارية واحدة، وشمل مسح التبني 6,200 شركة لا يقل عدد موظفيها عن 20 موظفاً.",
    baselines: [
      ["AI Compute", "سعة الحوسبة للذكاء الاصطناعي", "Accelerators", "64,000", 7, "chips"],
      ["AI Compute", "حصة السعة الإقليمية", "Tri-Coast Share", "48%", 1, "percent"],
      [
        "Private Capital",
        "الاستثمار الخاص في الذكاء الاصطناعي",
        "Private Investment",
        "0.84",
        null,
        "crowns",
      ],
      ["Adoption", "تبني الشركات للذكاء الاصطناعي", "Firm Adoption", "37.5%", null, "percent"],
      ["Research", "الأوراق البحثية (2037-2041)", "AI Papers", "12,400", 18, "papers"],
      ["Language Models", "نموذج Tessel-20 اللغوي", "Regional Test", "71.2", 1, "score"],
      ["Utilisation", "ساعات الحوسبة للمشاريع الصناعية", "Industry Hours", "9%", null, "percent"],
    ],
    cross:
      "يظهر التحليل المتقاطع أن قوة فيلمورا تتركز في البنية التحتية (82 نقطة) والنماذج اللغوية (74 نقطة)، بينما يبقى الاستثمار الخاص عند 44 نقطة فقط. لا تذهب سوى 9% من ساعات المعالجات إلى مشاريع تقودها شركات صناعية، أي أن السعة المتاحة تخدم البحث الأساسي أكثر من خدمة الإنتاج.",
    gaps: [
      [
        "ضعف ارتباط الحوسبة بالصناعة (Compute Utilisation Gap)",
        "تستخدم الحوسبة غالباً للبحث الأساسي، ولا تتجاوز حصة المشاريع الصناعية 9% من ساعات المعالجات.",
        "يؤخر تحويل السعة الحوسبية إلى منتجات وخدمات قابلة للتصدير.",
      ],
      [
        "الطلب على الكهرباء (Energy Demand)",
        "قد يتضاعف طلب مراكز البيانات على الكهرباء بحلول 2046، وقد تأجل موقع في سوندهولت لعدم جاهزية الربط الكهربائي.",
        "يتطلب تنسيق خطط التوسع في مراكز البيانات مع خطط شبكة الكهرباء.",
      ],
    ],
    findings: [
      "المرتبة #7 من 45 اقتصاداً في سعة الحوسبة بواقع 64,000 معالج.",
      "ارتفع تبني الشركات للذكاء الاصطناعي من 26.0% في 2040 إلى 37.5% في 2041.",
      "حقق النموذج المفتوح Tessel-20 نتيجة 71.2 وهي الأفضل بين نماذج الساحل الثلاثي.",
      "نشر الباحثون 12,400 ورقة بين 2037 و2041، وقليل منها بمشاركة الصناعة.",
    ],
    roadmap: [
      [
        "تخصيص حصة من الحوسبة للشركات التقنية الناشئة",
        [
          "حجز نسبة ثابتة من ساعات المعالجات في مراكز سوندهولت للشركات الناشئة.",
          "توسيع التجربة التي شملت 40 شركة وامتلأت ساعاتها خلال ستة أسابيع.",
        ],
        "رفع حصة المشاريع الصناعية من 9% إلى 20% من ساعات الحوسبة.",
      ],
    ],
    overview: `يتابع التقرير (Compute and AI Review) انتشار الذكاء الاصطناعي في 45 اقتصاداً عبر خمسة أبعاد معيارية.

### المتصدرون العالميون لكل بُعد (Dimension Leaders #1):

| البُعد (Dimension) | المتصدر العالمي (#1 Leader) | نقاط المتصدر | نقاط فيلمورا |
| --- | --- | --- | --- |
| **Compute Capacity (سعة الحوسبة)** | **🔵 Halvoria** | 96 | 82 (#7) |
| **Firm Adoption (تبني الشركات)** | **🔵 Halvoria** | 84 | 58 |
| **Private Investment (الاستثمار الخاص)** | **🔵 Halvoria** | 91 | 44 |
| **Research Papers (الأوراق البحثية)** | **🟠 Aurelind** | 90 | 52 (#18) |
| **Language Models (النماذج اللغوية)** | **🔵 Halvoria** | 88 | 74 |`,
    standing: `### 2.2 المسار والترتيب في مراجعة الحوسبة والذكاء الاصطناعي:

| المؤشر الرئيسي | القيمة | الترتيب العالمي | التقييم |
| --- | --- | --- | --- |
| **سعة الحوسبة للذكاء الاصطناعي (Accelerators)** | 64,000 | **#7** | ريادة إقليمية |
| **حصة السعة الإقليمية (Tri-Coast Share)** | 48% | **#1** | ★★★★★ ضمن أول 10 |
| **الاستثمار الخاص في الذكاء الاصطناعي (Private Investment)** | 0.84 مليار | لا يوجد ترتيب | أولوية تحسين |
| **تبني الشركات للذكاء الاصطناعي (Firm Adoption)** | 37.5% | لا يوجد ترتيب | نمو سريع |
| **الأوراق البحثية (2037-2041) (AI Papers)** | 12,400 | **#18** | متقدم |
| **نموذج Tessel-20 اللغوي (Regional Test)** | 71.2 | **#1** | ★★★★★ ضمن أول 10 |
| **ساعات الحوسبة للمشاريع الصناعية (Industry Hours)** | 9% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |`,
    chart: {
      title: "Velmora vs Leading Economy: AI Dimensions (Scores 0-100)",
      rows: [
        { category: "Compute Capacity", Velmora: 82, Leader: 96 },
        { category: "Firm Adoption", Velmora: 58, Leader: 84 },
        { category: "Private Investment", Velmora: 44, Leader: 91 },
        { category: "Research Papers", Velmora: 52, Leader: 90 },
        { category: "Language Models", Velmora: 74, Leader: 88 },
      ],
      series: ["Velmora", "Leader"],
    },
    regional: `### 2.3 التحليل المقارن مع اقتصادات الساحل الثلاثي:

تمثل سعة الحوسبة في فيلمورا **48%** من إجمالي السعة المركبة في منطقة الساحل الثلاثي، ومعظمها في ثلاثة مراكز بيانات قرب سوندهولت. كما يعد نموذج **Tessel-20** المدرب في ليندمير أفضل نموذج لغوي مبني في المنطقة بنتيجة 71.2 من 100.`,
    swot: [
      "**نقاط القوة:** سعة حوسبة في المرتبة #7 ونموذج لغوي مفتوح يتصدر المنطقة.",
      "**نقاط الضعف:** الاستثمار الخاص عند 44 نقطة، واستخدام صناعي لا يتجاوز 9% من ساعات الحوسبة.",
      "**الفرص:** نماذج الصيانة والخدمات اللوجستية المبنية على بيانات متوفرة لدى الشركات المحلية.",
      "**التهديدات:** تضاعف الطلب على الكهرباء بحلول 2046 وتأخر ربط المواقع الجديدة بالشبكة.",
    ],
    levers: [
      "**ربط الحوسبة بالصناعة:** حجز ساعات معالجات سنوية للشركات التقنية الناشئة.",
      "**تنسيق الطاقة:** اعتماد خطة ربط كهربائي مسبقة لكل مركز بيانات جديد.",
      "**نماذج تطبيقية:** تمويل نماذج متخصصة للصيانة واللوجستيات ببيانات محلية.",
    ],
  },
  {
    id: "knowledge-society-index",
    logo: "openknowledge",
    domain: "openknowledge.example",
    title: "Knowledge Society Index 2041/2042",
    organization: "Open Council for Knowledge and Learning",
    categoryTag: "Human Capital",
    domainClass: "ACADEMIC_RANKING",
    badge: "Skills #12 Globally",
    timeframe: "2041/2042",
    schedule: "Published annually in November",
    summary:
      "The index evaluates 7 sectors in 95 economies, from schools and technical skills to research and the knowledge economy.",
    executive:
      "تحتل فيلمورا المرتبة #29 من 95 اقتصاداً بنتيجة 58.6 نقطة. تتقدم في المهارات التقنية (المرتبة #12) وتسجل أدنى نتائجها في قطاع البحث والابتكار (36.5 نقطة).",
    focus: "Open Council for Knowledge and Learning",
    approach:
      "يغطي المؤشر 7 قطاعات معرفية من التعليم المدرسي إلى اقتصاد المعرفة، ويجمع كل قطاع بين 8 و21 مؤشراً فرعياً. لا تُنشر نتيجة القطاع إلا عند توفر ثلثي مؤشراته على الأقل، ولا تقارن النتائج بإصدارات ما قبل 2039 بسبب تغير الأوزان.",
    baselines: [
      ["Overall Standing", "الترتيب العام في المؤشر", "Overall Score", "58.6", 29, "score"],
      ["Skills", "المهارات التقنية والمهنية", "Technical Skills", "74.8", 12, "score"],
      ["Digital", "الوصول الرقمي", "Digital Access", "88.9", null, "score"],
      ["Research", "قطاع البحث والابتكار", "R&I Sector", "36.5", null, "score"],
      ["Human Capital", "الباحثون لكل مليون نسمة", "Researchers", "2,350", 31, "people"],
      ["Human Capital", "خريجو العلوم والهندسة", "STEM Graduates", "29%", null, "percent"],
      ["Human Capital", "حصة النساء من خريجي العلوم", "Women in STEM", "46%", null, "percent"],
    ],
    cross:
      "تملك فيلمورا قاعدة تعليمية جيدة في المهارات التقنية (74.8) والوصول الرقمي (88.9)، لكنها لا تنعكس على قطاع البحث والابتكار (36.5). السبب هو تسرب الخريجين: بعد أربع سنوات من التخرج يعمل 17% فقط من حملة الدكتوراه في البحث والتطوير.",
    gaps: [
      [
        "تسرب المواهب البحثية (Research Talent Leakage)",
        "يعمل 17% فقط من خريجي الدكتوراه في البحث والتطوير بعد أربع سنوات من التخرج.",
        "يبقي كثافة الباحثين عند 2,350 لكل مليون نسمة مقابل 7,900 في أوريليند.",
      ],
      [
        "فجوة التعليم العلمي بين المدن والأودية (Rural Science Gap)",
        "عدد معلمي العلوم أقل في مدارس الأودية الريفية، وتعادل فجوة النتائج سنة دراسية كاملة.",
        "تضيق قاعدة المواهب التي تغذي التخصصات العلمية مستقبلاً.",
      ],
    ],
    findings: [
      "المرتبة #29 من 95 اقتصاداً بنتيجة 58.6 نقطة.",
      "نمت حصة خريجي العلوم والهندسة ست سنوات متتالية لتبلغ 29% من الخريجين.",
      "بلغ عدد الباحثين 2,350 باحثاً لكل مليون نسمة (المرتبة #31).",
    ],
    roadmap: [
      [
        "برنامج الدكتوراه الصناعية",
        [
          "تمويل مقاعد دكتوراه مشتركة بين الجامعات والشركات الصناعية.",
          "إلزام الشركة المستضيفة بعقد بحثي لمدة عامين بعد التخرج.",
        ],
        "زيادة الباحثين في الصناعة بنسبة 40% أسوة ببرنامج كالدريث.",
      ],
    ],
    overview: `يصف مؤشر مجتمع المعرفة (Knowledge Society Index) قدرة 95 اقتصاداً على إنتاج المعرفة ونشرها واستخدامها عبر سبعة قطاعات.

### المتصدرون العالميون لكل قطاع (Sector Leaders #1):

| القطاع (Sector) | المتصدر العالمي (#1 Leader) | نقاط المتصدر | نقاط فيلمورا |
| --- | --- | --- | --- |
| **Schools (التعليم المدرسي)** | **🟠 Aurelind** | 82.4 | 63.1 |
| **Technical Skills (المهارات التقنية)** | **🟢 Caldrith** | 80.2 | 74.8 (#12) |
| **Higher Education (التعليم العالي)** | **🔵 Halvoria** | 78.9 | 57.2 |
| **Digital Access (الوصول الرقمي)** | **🔵 Halvoria** | 95.1 | 88.9 |
| **R&I Sector (البحث والابتكار)** | **🔵 Halvoria** | 72.6 | 36.5 |
| **Knowledge Economy (اقتصاد المعرفة)** | **🟠 Aurelind** | 74.0 | 52.8 |
| **Enabling Env (البيئة التمكينية)** | **🟠 Aurelind** | 81.7 | 60.3 |`,
    standing: `### 3.2 المسار والترتيب في مؤشر مجتمع المعرفة:

| المؤشر الرئيسي | القيمة | الترتيب العالمي | التقييم |
| --- | --- | --- | --- |
| **الترتيب العام في المؤشر (Overall Score)** | 58.6 | **#29** | متقدم |
| **المهارات التقنية والمهنية (Technical Skills)** | 74.8 | **#12** | ريادة |
| **الوصول الرقمي (Digital Access)** | 88.9 | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **قطاع البحث والابتكار (R&I Sector)** | 36.5 | لا يوجد ترتيب | أولوية تحسين |
| **الباحثون لكل مليون نسمة (Researchers)** | 2,350 | **#31** | متوسط |
| **خريجو العلوم والهندسة (STEM Graduates)** | 29% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **حصة النساء من خريجي العلوم (Women in STEM)** | 46% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |`,
    chart: {
      title: "Velmora vs Leading Economy: 7 Knowledge Sectors (Scores 0-100)",
      rows: [
        { category: "Schools", Velmora: 63.1, Leader: 82.4, Average: 55.0 },
        { category: "Technical Skills", Velmora: 74.8, Leader: 80.2, Average: 49.7 },
        { category: "Higher Education", Velmora: 57.2, Leader: 78.9, Average: 44.3 },
        { category: "Digital Access", Velmora: 88.9, Leader: 95.1, Average: 60.8 },
        { category: "R&I Sector", Velmora: 36.5, Leader: 72.6, Average: 27.9 },
        { category: "Knowledge Economy", Velmora: 52.8, Leader: 74.0, Average: 43.5 },
        { category: "Enabling Env", Velmora: 60.3, Leader: 81.7, Average: 51.2 },
      ],
      series: ["Velmora", "Leader", "Average"],
    },
    regional: `### 3.3 التحليل المقارن مع اقتصادات الساحل الثلاثي:

تتصدر كالدريث قطاع المهارات التقنية عالمياً بنتيجة **80.2**، وتليها فيلمورا إقليمياً بنتيجة **74.8**. رفعت كالدريث عدد الباحثين في الصناعة بنسبة **40%** من خلال برنامج الدكتوراه الصناعية، وهو نموذج قابل للتطبيق في فيلمورا.`,
    swot: [
      "**نقاط القوة:** المهارات التقنية (#12) والوصول الرقمي (88.9 نقطة).",
      "**نقاط الضعف:** قطاع البحث والابتكار (36.5 نقطة) وتسرب حملة الدكتوراه.",
      "**الفرص:** الدكتوراه الصناعية والتوسع في الكليات التقنية.",
      "**التهديدات:** اتساع الفجوة التعليمية بين المدن ومدارس الأودية.",
    ],
    levers: [
      "**الدكتوراه الصناعية:** ربط الخريجين بالشركات عبر مقاعد ممولة مشتركة.",
      "**معلمو العلوم:** حوافز للتدريس في مدارس الأودية الريفية.",
      "**الكليات التقنية:** زيادة المقاعد في التخصصات ذات التوظيف السريع.",
    ],
  },
  {
    id: "competitiveness-yearbook",
    logo: "alder",
    domain: "alderschool.example",
    title: "Economic Competitiveness Yearbook 2041/2042",
    organization: "Alder School of Economic Policy",
    categoryTag: "Cross-cutting",
    domainClass: "MACRO_COMPETITIVENESS",
    badge: "Rank #14 Globally",
    timeframe: "2041/2042",
    schedule: "Published annually in June",
    summary:
      "The yearbook evaluates 60 economies across Economic Performance, Government Efficiency, Business Efficiency and Infrastructure.",
    executive:
      "تقدمت فيلمورا إلى المرتبة #14 من 60 اقتصاداً بنتيجة 78.2 بعد أن كانت في المرتبة #19، بدعم من كفاءة الحكومة (المرتبة #9). ويعد نقص الفنيين أكبر عائق أمام النمو بحسب المديرين.",
    focus: "Alder School of Economic Policy",
    approach:
      "يقارن الكتاب السنوي 60 اقتصاداً عبر 4 عوامل رئيسية: الأداء الاقتصادي، وكفاءة الحكومة، وكفاءة الأعمال، والبنية التحتية. يأتي ثلثا الوزن من الإحصاءات والثلث الأخير من مسح شمل 5,100 مدير بين فبراير وأبريل 2042.",
    baselines: [
      ["Overall Standing", "الترتيب العام للتنافسية", "Overall Score", "78.2", 14, "score"],
      ["Government", "كفاءة الحكومة", "Government Efficiency", "84.6", 9, "score"],
      ["Business", "كفاءة الأعمال", "Business Efficiency", "76.3", 15, "score"],
      ["Economy", "الأداء الاقتصادي", "Economic Performance", "71.5", 18, "score"],
      ["Infrastructure", "البنية التحتية", "Infrastructure", "69.8", 22, "score"],
      ["Skills", "مديرون يواجهون نقص الفنيين", "Technician Shortage", "46%", null, "percent"],
      [
        "Diversification",
        "ناتج القطاعات غير المرتبطة بالموارد",
        "Non-resource Output",
        "58%",
        null,
        "gdp",
      ],
    ],
    cross:
      "تقدم كفاءة الحكومة (#9) على بقية العوامل بفارق واضح، بينما تتأخر البنية التحتية (#22) بسبب البنية العلمية التي تأتي في المرتبة #27. ومع أن القطاعات غير المرتبطة بالموارد بلغت 58% من الناتج، يعتمد النمو على المشاريع العامة الكبرى: عندما تباطأ الاستثمار العام في 2040 تباطأ الاستثمار الخاص في الربع نفسه.",
    gaps: [
      [
        "نقص الكفاءات الفنية (Technician Shortage)",
        "يبلغ 46% من المديرين عن نقص في الفنيين، وهي أعلى نسبة في منطقة الساحل الثلاثي.",
        "يرفع تكلفة المشاريع الصناعية ويؤخر تشغيل المصانع الجديدة.",
      ],
      [
        "تأخر البنية العلمية (Scientific Infrastructure)",
        "تأتي البنية العلمية في المرتبة #27، أي أقل بكثير من الترتيب العام للاقتصاد.",
        "يحد من قدرة الجامعات والشركات على تنفيذ بحوث تطبيقية متقدمة.",
      ],
    ],
    findings: [
      "التقدم 5 مراكز من #19 إلى #14 بنتيجة 78.2 نقطة.",
      "كفاءة الحكومة هي أقوى العوامل في المرتبة #9 بنتيجة 84.6 نقطة.",
      "ارتفعت حصة القطاعات غير المرتبطة بالموارد من 51% في 2036 إلى 58% في 2041.",
      "المرتبة #17 في التنافسية الرقمية.",
    ],
    roadmap: [
      [
        "الاعتراف السريع بالشهادات الفنية",
        [
          "اعتماد قائمة شهادات فنية أجنبية معترف بها مسبقاً.",
          "إصدار الترخيص المهني خلال 30 يوماً عبر المنصة الرقمية.",
        ],
        "تخفيف نقص الفنيين خلال عامين.",
      ],
    ],
    overview: `يجمع الكتاب السنوي للتنافسية (Economic Competitiveness Yearbook) بين الإحصاءات ومسح المديرين لقياس قدرة 60 اقتصاداً على النمو.

### المتصدرون العالميون لكل عامل (Factor Leaders #1):

| العامل (Factor) | المتصدر العالمي (#1 Leader) | نقاط المتصدر | نقاط فيلمورا |
| --- | --- | --- | --- |
| **Economic Performance (الأداء الاقتصادي)** | **🔵 Halvoria** | 90.2 | 71.5 (#18) |
| **Government Efficiency (كفاءة الحكومة)** | **🟠 Aurelind** | 93.4 | 84.6 (#9) |
| **Business Efficiency (كفاءة الأعمال)** | **🔵 Halvoria** | 92.0 | 76.3 (#15) |
| **Infrastructure (البنية التحتية)** | **🟠 Aurelind** | 91.1 | 69.8 (#22) |`,
    standing: `### 4.2 المسار والترتيب في الكتاب السنوي للتنافسية:

| المؤشر الرئيسي | النقاط | الترتيب العالمي | التقييم |
| --- | --- | --- | --- |
| **الترتيب العام للتنافسية (Overall Score)** | 78.2 | **#14** | تقدم 5 مراكز |
| **كفاءة الحكومة (Government Efficiency)** | 84.6 | **#9** | ريادة |
| **كفاءة الأعمال (Business Efficiency)** | 76.3 | **#15** | قوي |
| **الأداء الاقتصادي (Economic Performance)** | 71.5 | **#18** | مستقر |
| **البنية التحتية (Infrastructure)** | 69.8 | **#22** | أولوية تحسين |
| **مديرون يواجهون نقص الفنيين (Technician Shortage)** | 46% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **ناتج القطاعات غير المرتبطة بالموارد (Non-resource Output)** | 58% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |`,
    chart: {
      title: "Velmora vs Leading Economy: Competitiveness Factors (Scores 0-100)",
      rows: [
        { category: "Economic Performance", Velmora: 71.5, Leader: 90.2 },
        { category: "Government Efficiency", Velmora: 84.6, Leader: 93.4 },
        { category: "Business Efficiency", Velmora: 76.3, Leader: 92.0 },
        { category: "Core Infrastructure", Velmora: 69.8, Leader: 91.1 },
      ],
      series: ["Velmora", "Leader"],
    },
    regional: `### 4.3 التحليل المقارن مع اقتصادات الساحل الثلاثي:

سجلت فيلمورا أعلى نسبة في الساحل الثلاثي من المديرين الذين يواجهون نقصاً في الفنيين (**46%**). وفي المقابل تتميز بإصدار أسرع للتراخيص وخدمات عامة رقمية بالكامل تقريباً، وهو ما يدعم جذب المكاتب الإقليمية للشركات الدولية.`,
    swot: [
      "**نقاط القوة:** كفاءة الحكومة (#9) والخدمات العامة الرقمية.",
      "**نقاط الضعف:** البنية العلمية (#27) ونقص الفنيين.",
      "**الفرص:** استضافة المكاتب الإقليمية لمختبرات بحثية إلى جانب فرق المبيعات.",
      "**التهديدات:** اعتماد النمو على المشاريع العامة الكبرى.",
    ],
    levers: [
      "**الشهادات الفنية:** تسريع الاعتراف بالشهادات الأجنبية لسد نقص الفنيين.",
      "**المختبرات الإقليمية:** حوافز للشركات الدولية التي تنشئ مختبراً محلياً.",
      "**البنية العلمية:** إتاحة المختبرات الجامعية للشركات بنظام الحجز.",
    ],
  },
  {
    id: "venture-capital-monitor",
    logo: "kestrel",
    domain: "kestrel.example",
    title: "Tri-Coast Venture Capital Monitor 2041/2042",
    organization: "Kestrel Venture Research Network",
    categoryTag: "Funding",
    domainClass: "VENTURE_CAPITAL",
    badge: "1.92B (44% Tri-Coast)",
    timeframe: "2041/2042",
    schedule: "Published annually in January",
    summary:
      "The monitor tracks venture capital investments, deals and sector shares in the six economies of the Tri-Coast region.",
    executive:
      "بلغ الاستثمار الجريء في فيلمورا 1.92 مليار كراون في 2042، أي 44% من إجمالي الساحل الثلاثي، بنمو سنوي 28%. لكن التقنية العميقة لم تحصل إلا على 7% من رأس المال.",
    focus: "Kestrel Venture Research Network",
    approach:
      "يرصد التقرير كل جولة استثمارية معلنة أكدها مستثمر واحد على الأقل في اقتصادات الساحل الثلاثي الستة. تُستبعد الديون والمنح وشراء الأسهم القائمة، وتُقدَّر الجولات غير المنشورة من حجم جولات مماثلة وتمثل 6% من الإجمالي.",
    baselines: [
      ["Venture Capital", "إجمالي الاستثمار الجريء", "VC Investment", "1.92", 1, "crowns"],
      ["Venture Capital", "الحصة من الساحل الثلاثي", "Regional Share", "44%", 1, "percent"],
      ["Venture Capital", "النمو السنوي للاستثمار", "Annual Growth", "28%", null, "growth"],
      ["Deals", "عدد الصفقات المنفذة", "Deals", "212", null, "count"],
      ["Sectors", "حصة التجارة والخدمات المالية", "Trade & Fintech", "58%", null, "percent"],
      ["Sectors", "حصة التقنية العميقة", "Deep Tech Share", "7%", null, "percent"],
      ["Stages", "حصة الجولات المبكرة", "Early Rounds", "61%", null, "percent"],
    ],
    cross:
      "يتركز رأس المال الجريء في التجارة الإلكترونية والخدمات المالية (58%)، بينما تحصل التقنية العميقة على 7% مقابل 21% في هالفوريا. ولم تذهب أي جولة تتجاوز 20 مليون كراون إلى شركة أجهزة في 2042، مما يعني أن وفرة السيولة لا تصل إلى الشركات القائمة على البحث.",
    gaps: [
      [
        "شح تمويل التقنية العميقة (Deep Tech Funding Gap)",
        "حصلت التقنية العميقة على 7% فقط من رأس المال مقابل 21% في هالفوريا.",
        "تنتقل الشركات القائمة على البحث إلى الخارج عند مرحلة التصنيع.",
      ],
      [
        "تركز المستثمرين (Investor Concentration)",
        "شارك عشرة مستثمرين في أكثر من نصف الصفقات.",
        "يصبح السوق حساساً لقرارات مجموعة صغيرة من الصناديق.",
      ],
    ],
    findings: [
      "ارتفع الاستثمار من 1.50 مليار كراون في 2041 إلى 1.92 مليار في 2042.",
      "بلغ عدد الصفقات 212 صفقة مقارنة بـ 187 في العام السابق.",
      "متوسط المدة بين الجولتين الأولى والثانية 19 شهراً.",
    ],
    roadmap: [
      [
        "صندوق مطابق للنماذج الأولية",
        [
          "مطابقة كل كراون خاص يستثمر في نماذج الأجهزة الأولية.",
          "تخصيص لجنة فنية لتقييم مشاريع التقنية العميقة.",
        ],
        "رفع حصة التقنية العميقة من 7% إلى 15% خلال ثلاث سنوات.",
      ],
    ],
    overview: `يسجل التقرير (Tri-Coast Venture Capital Monitor) صفقات رأس المال الجريء في ستة اقتصادات.

### تطور الاستثمار الجريء في فيلمورا (Investment by Year):

| السنة | الاستثمار (مليار كراون) | عدد الصفقات |
| --- | --- | --- |
| **2039** | 0.94 | 121 |
| **2040** | 1.21 | 158 |
| **2041** | 1.50 | 187 |
| **2042** | **1.92** | **212** |`,
    standing: `### 5.2 المسار والترتيب في تقرير رأس المال الجريء:

| المؤشر الرئيسي | القيمة | الترتيب الإقليمي | التقييم |
| --- | --- | --- | --- |
| **إجمالي الاستثمار الجريء (VC Investment)** | 1.92 مليار | **#1** | ريادة إقليمية |
| **الحصة من الساحل الثلاثي (Regional Share)** | 44% | **#1** | ريادة إقليمية |
| **النمو السنوي للاستثمار (Annual Growth)** | 28% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **عدد الصفقات المنفذة (Deals)** | 212 | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **حصة التجارة والخدمات المالية (Trade & Fintech)** | 58% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **حصة التقنية العميقة (Deep Tech Share)** | 7% | لا يوجد ترتيب | فجوة تمويل |
| **حصة الجولات المبكرة (Early Rounds)** | 61% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |`,
    chart: {
      title: "Venture Investment in Velmora (Billion Crowns)",
      rows: [
        { category: "2039", Investment: 0.94 },
        { category: "2040", Investment: 1.21 },
        { category: "2041", Investment: 1.5 },
        { category: "2042", Investment: 1.92 },
      ],
      series: ["Investment"],
    },
    regional: `### 5.3 التحليل المقارن مع اقتصادات الساحل الثلاثي:

تستحوذ فيلمورا على الحصة الأكبر من رأس المال الجريء في المنطقة:

| الاقتصاد | الحصة من الاستثمار |
| --- | --- |
| **فيلمورا (Velmora)** | **44%** |
| **أوستراني (Ostrany)** | 29% |
| **كالدريث (Caldrith)** | 14% |
| **بقية الاقتصادات الثلاثة** | 13% |`,
    swot: [
      "**نقاط القوة:** صدارة الساحل الثلاثي بنسبة 44% من الاستثمار الجريء.",
      "**نقاط الضعف:** حصة التقنية العميقة لا تتجاوز 7%.",
      "**الفرص:** صناديق التقاعد تستثمر أقل من 1% من أصولها في رأس المال الجريء.",
      "**التهديدات:** اعتماد السوق على عشرة مستثمرين في أكثر من نصف الصفقات.",
    ],
    levers: [
      "**صندوق النماذج الأولية:** مطابقة الاستثمار الخاص في شركات الأجهزة.",
      "**صناديق التقاعد:** زيادة محدودة في الحصة تضاعف تمويل المراحل المتأخرة.",
      "**توسيع قاعدة المستثمرين:** استقطاب صناديق جديدة متخصصة في التقنية العميقة.",
    ],
  },
  {
    id: "startup-cities-report",
    logo: "foundersatlas",
    domain: "foundersatlas.example",
    title: "Global Startup Cities Report 2041/2042",
    organization: "Founders Atlas Foundation",
    categoryTag: "Private Sector Enablement",
    domainClass: "VENTURE_CAPITAL",
    badge: "Lindmere 8.6B Value",
    timeframe: "2041/2042",
    schedule: "Published annually in June",
    summary:
      "The report evaluates startup communities in 90 cities on ecosystem value, funding, market reach, talent and knowledge.",
    executive:
      "بلغت قيمة منظومة الشركات الناشئة في ليندمير 8.6 مليار كراون بنمو 24% خلال عام، وتحتل المدينة المرتبة #38 من 90 مدينة كأسرع المدن صعوداً في الساحل الثلاثي.",
    focus: "Founders Atlas Foundation",
    approach:
      "تُحسب قيمة المنظومة من مجموع التخارجات والقيمة التقديرية للشركات الناشئة خلال 30 شهراً. لا تحتسب المؤسسة إلا الشركات التي تبيع منتجاً خاصاً بها ويقل عمرها عن عشر سنوات، وتقيس 5 عوامل: الأداء، والتمويل، والوصول إلى السوق، والمواهب، والمعرفة.",
    baselines: [
      ["Ecosystem", "قيمة منظومة ليندمير", "Ecosystem Value", "8.6", 38, "crowns"],
      ["Ecosystem", "النمو السنوي للقيمة", "Annual Growth", "24%", null, "growth"],
      ["Ecosystem", "الشركات الناشئة النشطة", "Active Startups", "1,450", null, "count"],
      ["Funding", "التمويل المبكر (30 شهراً)", "Early-stage Funding", "1.3", null, "crowns"],
      ["Exits", "متوسط المدة حتى التخارج", "Years to Exit", "8.5", null, "years"],
      ["Founders", "شركات أسسها باحثون جامعيون", "Research Founders", "8%", null, "percent"],
    ],
    cross:
      "يتفوق عامل التمويل في ليندمير (68 نقطة) على عامل المعرفة (33 نقطة) بأكثر من الضعف. تملك الشركات الناشئة المحلية براءات قليلة، ولم يؤسس الباحثون الجامعيون سوى 8% منها، لذلك تنمو المنظومة في الخدمات الرقمية أكثر من نموها في التقنية العميقة.",
    gaps: [
      [
        "انتقال الشركات إلى الخارج (Scale-up Migration)",
        "نقلت شركة من كل ست شركات أكملت جولتها الثالثة مقرها الرئيسي خارج فيلمورا.",
        "تفقد المنظومة الوظائف والعوائد في مرحلة النمو الأعلى قيمة.",
      ],
      [
        "ضعف عامل المعرفة (Knowledge Gap)",
        "نتيجة المعرفة 33 نقطة بسبب قلة البراءات المملوكة للشركات الناشئة.",
        "يصعب على الشركات المحلية الدفاع عن منتجاتها في الأسواق الخارجية.",
      ],
    ],
    findings: [
      "قيمة منظومة ليندمير 8.6 مليار كراون والمرتبة #38 من 90 مدينة.",
      "1,450 شركة ناشئة نشطة وتمويل مبكر بلغ 1.3 مليار كراون خلال 30 شهراً.",
      "تحتاج الشركة 8.5 سنوات للتخارج مقابل 6.2 سنوات في أفضل عشر مدن.",
    ],
    roadmap: [
      [
        "برنامج العميل الأول",
        [
          "التزام الشركات الكبرى بعقد تجريبي سنوي مع الشركات الناشئة.",
          "منصة موحدة لنشر التحديات الصناعية واستقبال الحلول.",
        ],
        "رفع معدل بقاء الشركات: من لديها عميل محلي كبير تبقى 1.7 مرة أكثر من غيرها.",
      ],
    ],
    overview: `يقارن التقرير (Global Startup Cities Report) مجتمعات الشركات الناشئة في 90 مدينة عبر خمسة عوامل نجاح.

### المدن المتصدرة لكل عامل (Leading Cities #1):

| العامل (Factor) | المدينة المتصدرة (#1) | نقاط المتصدر | نقاط ليندمير |
| --- | --- | --- | --- |
| **Performance (الأداء)** | **🔵 Port Halvor** | 95 | 54 |
| **Funding (التمويل)** | **🔵 Port Halvor** | 97 | 68 |
| **Market Reach (الوصول إلى السوق)** | **🟠 Aurelind City** | 92 | 47 |
| **Talent (المواهب)** | **🔵 Port Halvor** | 94 | 59 |
| **Knowledge (المعرفة)** | **🟠 Aurelind City** | 90 | 33 |`,
    standing: `### 6.2 المسار والترتيب في تقرير المدن الناشئة:

| المؤشر الرئيسي | القيمة | الترتيب العالمي | التقييم |
| --- | --- | --- | --- |
| **قيمة منظومة ليندمير (Ecosystem Value)** | 8.6 مليار | **#38** | الأسرع صعوداً إقليمياً |
| **النمو السنوي للقيمة (Annual Growth)** | 24% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **الشركات الناشئة النشطة (Active Startups)** | 1,450 | لا يوجد ترتيب | نمو مستمر |
| **التمويل المبكر (30 شهراً) (Early-stage Funding)** | 1.3 مليار | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **متوسط المدة حتى التخارج (Years to Exit)** | 8.5 سنوات | لا يوجد ترتيب | أولوية تحسين |
| **شركات أسسها باحثون جامعيون (Research Founders)** | 8% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |`,
    chart: {
      title: "Lindmere vs Leading City: Success Factors (Scores 0-100)",
      rows: [
        { category: "Performance", Lindmere: 54, Leader: 95 },
        { category: "Funding", Lindmere: 68, Leader: 97 },
        { category: "Market Reach", Lindmere: 47, Leader: 92 },
        { category: "Talent", Lindmere: 59, Leader: 94 },
        { category: "Knowledge", Lindmere: 33, Leader: 90 },
      ],
      series: ["Lindmere", "Leader"],
    },
    regional: `### 6.3 التحليل المقارن مع اقتصادات الساحل الثلاثي:

ليندمير هي **أسرع المدن صعوداً** في الساحل الثلاثي. يسجل هذا التقرير استثماراً جريئاً بقيمة **1.55 مليار كراون** في فيلمورا خلال 2042 لأنه يستبعد الجولات غير المنشورة، وهو رقم أقل مما ورد في تقرير رأس المال الجريء الإقليمي (1.92 مليار).`,
    swot: [
      "**نقاط القوة:** نمو سنوي 24% وعامل تمويل عند 68 نقطة.",
      "**نقاط الضعف:** عامل المعرفة (33 نقطة) وطول مدة التخارج.",
      "**الفرص:** الشركات الكبرى كعميل أول وتأشيرة مؤسس للباحثين.",
      "**التهديدات:** انتقال شركة من كل ست شركات إلى الخارج بعد الجولة الثالثة.",
    ],
    levers: [
      "**العميل الأول:** عقود تجريبية سنوية بين الشركات الكبرى والناشئة.",
      "**تأشيرة المؤسس:** مسار سريع للباحثين المؤسسين في التقنية العميقة.",
      "**دعم البراءات:** تغطية تكاليف التسجيل الدولي للشركات الناشئة.",
    ],
  },
  {
    id: "university-standings",
    logo: "quillon",
    domain: "quillon.example",
    title: "University Standings 2042",
    organization: "Quillon Academic Review Council",
    categoryTag: "Human Capital",
    domainClass: "ACADEMIC_RANKING",
    badge: "Lindmere #71 Globally",
    timeframe: "2042",
    schedule: "Published annually in June",
    summary:
      "The standings compare 1,100 universities on teaching, academic and employer reputation, citations and international work.",
    executive:
      "يحتل معهد ليندمير للتقنية المرتبة #71 من 1,100 جامعة بنتيجة 74.6، وهو الجامعة الوحيدة من فيلمورا ضمن أفضل 100. وتضم القائمة تسع جامعات من فيلمورا بزيادة جامعتين عن الإصدار السابق.",
    focus: "Quillon Academic Review Council",
    approach:
      "يعتمد التصنيف على السمعة الأكاديمية وسمعة التوظيف من مسحين شملا 88,000 إجابة، إضافة إلى الاستشهادات لكل عضو هيئة تدريس والتعليم والعمل الدولي، مع تعديل القيم بحسب التخصصات.",
    baselines: [
      ["Top 100", "معهد ليندمير للتقنية", "Lindmere Institute", "74.6", 71, "score"],
      ["Top 200", "جامعة خليج كويل", "Quill Bay University", "58.9", 143, "score"],
      ["Top 300", "جامعة سوندهولت", "Sundholt University", "49.2", 218, "score"],
      [
        "Research Impact",
        "الاستشهادات لكل عضو هيئة تدريس",
        "Citations per Staff",
        "92.3",
        null,
        "score",
      ],
      ["Reputation", "السمعة الأكاديمية", "Academic Reputation", "52.7", null, "score"],
      ["Mobility", "الطلاب الدوليون", "International Students", "13%", null, "percent"],
    ],
    cross:
      "يتفوق معهد ليندمير في الاستشهادات (92.3) بفارق 39.6 نقطة عن سمعته الأكاديمية (52.7)، أي أن جودة البحث تسبق الصورة الذهنية عنه. وتحتاج الجامعة نحو خمس سنوات حتى يظهر تحسن البحث في نتائج المسوح.",
    gaps: [
      [
        "فجوة السمعة الأكاديمية (Reputation Gap)",
        "السمعة الأكاديمية 52.7 نقطة مقابل 92.3 للاستشهادات بسبب محدودية الحضور الدولي.",
        "يؤخر دخول جامعات إضافية من فيلمورا إلى قائمة أفضل 100.",
      ],
      [
        "تركز القوة البحثية (Research Concentration)",
        "ينتج معهد واحد نصف الأوراق عالية الاستشهاد في البلاد.",
        "يجعل ترتيب المنظومة الجامعية معتمداً على مؤسسة واحدة.",
      ],
    ],
    findings: [
      "معهد ليندمير للتقنية في المرتبة #71 بنتيجة 74.6 نقطة.",
      "تقدمت جامعتا خليج كويل وسوندهولت أكثر من 20 مركزاً لكل منهما.",
      "الطلاب الدوليون 13% مقابل متوسط 27% في أفضل 100 جامعة.",
    ],
    roadmap: [
      [
        "برنامج الدرجات المشتركة",
        [
          "إطلاق درجات علمية مشتركة مع جامعات ضمن أفضل 100.",
          "منح دراسية للطلاب الدوليين في برامج الماجستير البحثية.",
        ],
        "دخول جامعة خليج كويل ضمن أفضل 100 خلال ست سنوات.",
      ],
    ],
    overview: `يقارن التصنيف (University Standings) بين 1,100 جامعة في التعليم والسمعة والاستشهادات والعمل الدولي.

### أداء الجامعات المدرجة (Listed Universities):

| الجامعة | النتيجة العامة | الاستشهادات | سمعة التوظيف |
| --- | --- | --- | --- |
| **Lindmere Institute of Technology** | **74.6** | 92.3 | 71.8 |
| **Quill Bay University** | 58.9 | 64.0 | 66.5 |
| **Sundholt University** | 49.2 | 55.7 | 52.4 |
| **Marrel Valley University** | 38.4 | 41.9 | 40.6 |`,
    standing: `### 7.2 المسار والترتيب في تصنيف الجامعات:

| الجامعة | النقاط | الترتيب العالمي | التقييم |
| --- | --- | --- | --- |
| **معهد ليندمير للتقنية (Lindmere Institute)** | 74.6 | **#71** | ضمن أفضل 100 |
| **جامعة خليج كويل (Quill Bay University)** | 58.9 | **#143** | تقدم سريع |
| **جامعة سوندهولت (Sundholt University)** | 49.2 | **#218** | تقدم سريع |
| **الاستشهادات لكل عضو هيئة تدريس (Citations per Staff)** | 92.3 | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **السمعة الأكاديمية (Academic Reputation)** | 52.7 | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **الطلاب الدوليون (International Students)** | 13% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |`,
    chart: {
      title: "Listed Universities: Overall, Citations and Employer Reputation (Scores 0-100)",
      rows: [
        { category: "Lindmere", Overall: 74.6, Citations: 92.3, Employer: 71.8 },
        { category: "Quill Bay", Overall: 58.9, Citations: 64.0, Employer: 66.5 },
        { category: "Sundholt", Overall: 49.2, Citations: 55.7, Employer: 52.4 },
        { category: "Marrel Valley", Overall: 38.4, Citations: 41.9, Employer: 40.6 },
      ],
      series: ["Overall", "Citations", "Employer"],
    },
    regional: `### 7.3 التحليل المقارن مع اقتصادات الساحل الثلاثي:

تضم القائمة **9 جامعات** من فيلمورا بزيادة جامعتين عن الإصدار السابق. ومع ذلك تبلغ نسبة الطلاب الدوليين **13%** فقط، أي أقل من نصف متوسط أفضل 100 جامعة (**27%**).`,
    swot: [
      "**نقاط القوة:** استشهادات معهد ليندمير لكل عضو هيئة تدريس (92.3 نقطة).",
      "**نقاط الضعف:** السمعة الأكاديمية (52.7) ونسبة الطلاب الدوليين (13%).",
      "**الفرص:** الدرجات المشتركة مع الجامعات المتقدمة.",
      "**التهديدات:** تركز البحث المتميز في مؤسسة واحدة.",
    ],
    levers: [
      "**الحضور الدولي:** درجات مشتركة وبرامج تبادل للباحثين.",
      "**توزيع القوة البحثية:** تمويل مجموعات بحثية في خليج كويل وسوندهولت.",
      "**استقطاب الطلاب:** منح دولية في التخصصات ذات الاستشهادات العالية.",
    ],
  },
  {
    id: "research-output-tracker",
    logo: "lumen",
    domain: "lumen.example",
    title: "Research Output Tracker 2042",
    organization: "Lumen Observatory for Science Publishing",
    categoryTag: "Innovation Networks",
    domainClass: "ACADEMIC_RANKING",
    badge: "#1 Tri-Coast Share",
    timeframe: "2042",
    schedule: "Published annually in June",
    summary:
      "The tracker counts articles in 74 selected natural and health science journals and assigns fractional research shares.",
    executive:
      "تتصدر فيلمورا الساحل الثلاثي بحصة بحثية 118.40 وتحتل المرتبة #33 عالمياً بنمو سنوي 16.5%. وتأتي معظم الحصة من الكيمياء والعلوم الفيزيائية.",
    focus: "Lumen Observatory for Science Publishing",
    approach:
      "تختار لجنة مستقلة من الباحثين 74 مجلة في العلوم الطبيعية والصحية. تحصل كل دولة على جزء من المقال يساوي حصتها من قائمة المؤلفين، ويمنع هذا العد الكسري احتساب المقال كاملاً لكل شريك في المشاريع الكبيرة.",
    baselines: [
      ["Research Share", "الحصة البحثية الكلية", "Total Share", "118.40", 33, "share"],
      ["Research Share", "النمو السنوي للحصة", "Annual Growth", "16.5%", null, "growth"],
      ["Subjects", "الكيمياء", "Chemistry", "46.2", null, "share"],
      ["Subjects", "العلوم الفيزيائية", "Physical Sciences", "38.9", null, "share"],
      ["Subjects", "العلوم الصحية", "Health Sciences", "5.3", null, "share"],
      ["Networks", "المقالات بشراكة دولية", "Intl. Partners", "68%", null, "percent"],
      ["Networks", "المقالات بمؤلف من شركة", "Industry Authors", "6%", null, "percent"],
    ],
    cross:
      "تمثل الكيمياء والعلوم الفيزيائية نحو 72% من الحصة البحثية، بينما لا تبلغ العلوم الصحية واحداً من عشرين من الإجمالي. ومع أن 68% من المقالات بشراكة دولية، فإن 6% فقط لها مؤلف يعمل في شركة، مما يفسر ضعف انتقال المعرفة إلى السوق.",
    gaps: [
      [
        "ضعف الشراكة مع الصناعة (Industry Co-authorship)",
        "لا تتجاوز المقالات التي يشارك فيها مؤلف من شركة 6%.",
        "تبقى نتائج الأبحاث بعيدة عن احتياجات القطاع الخاص.",
      ],
      [
        "الاعتماد على معهد واحد (Single-institute Dependence)",
        "يسهم معهد ليندمير للتقنية بنسبة 54% من الحصة الوطنية.",
        "تتراجع فيلمورا إلى المرتبة #52 لو استُبعدت مساهمة المعهد.",
      ],
    ],
    findings: [
      "الحصة البحثية 118.40 هي الأعلى في الساحل الثلاثي.",
      "ارتفعت حصة الكيمياء من 39.6 إلى 46.2 خلال عام واحد.",
      "هالفوريا هي الشريك البحثي الأكثر تكراراً.",
    ],
    roadmap: [
      [
        "المختبرات المشتركة بين المدن",
        [
          "إنشاء مختبرين مشتركين في خليج كويل وسوندهولت.",
          "إتاحة الأجهزة للباحثين من الجامعات والشركات بنظام حجز واحد.",
        ],
        "خفض اعتماد الحصة الوطنية على معهد واحد إلى أقل من 40%.",
      ],
    ],
    overview: `يحصي التقرير (Research Output Tracker) مقالات 74 مجلة مختارة بطريقة العد الكسري (Fractional Counting).

### الحصة البحثية لفيلمورا بحسب التخصص (Share by Subject):

| التخصص | الحصة 2040 | الحصة 2041 |
| --- | --- | --- |
| **Chemistry (الكيمياء)** | 39.6 | **46.2** |
| **Physical Sciences (العلوم الفيزيائية)** | 34.1 | **38.9** |
| **Earth & Environment (الأرض والبيئة)** | 14.8 | **17.6** |
| **Biology (الأحياء)** | 8.9 | **10.4** |
| **Health Sciences (العلوم الصحية)** | 4.2 | **5.3** |`,
    standing: `### 8.2 المسار والترتيب في متتبع الإنتاج البحثي:

| المؤشر الرئيسي | القيمة | الترتيب | التقييم |
| --- | --- | --- | --- |
| **الترتيب الإقليمي** | 118.40 | **#1 في الساحل الثلاثي** | ريادة |
| **الحصة البحثية الكلية (Total Share)** | 118.40 | **#33** | ريادة إقليمية |
| **النمو السنوي للحصة (Annual Growth)** | 16.5% | لا يوجد ترتيب | نمو سريع |
| **الكيمياء (Chemistry)** | 46.2 | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **العلوم الفيزيائية (Physical Sciences)** | 38.9 | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **العلوم الصحية (Health Sciences)** | 5.3 | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **المقالات بشراكة دولية (Intl. Partners)** | 68% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **المقالات بمؤلف من شركة (Industry Authors)** | 6% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |`,
    chart: {
      title: "Research Share of Velmora by Subject (2040 vs 2041)",
      rows: [
        { category: "Chemistry", "Share 2040": 39.6, "Share 2041": 46.2 },
        { category: "Physical Sci.", "Share 2040": 34.1, "Share 2041": 38.9 },
        { category: "Earth & Env.", "Share 2040": 14.8, "Share 2041": 17.6 },
        { category: "Biology", "Share 2040": 8.9, "Share 2041": 10.4 },
        { category: "Health Sci.", "Share 2040": 4.2, "Share 2041": 5.3 },
      ],
      series: ["Share 2041", "Share 2040"],
    },
    regional: `### 8.3 التحليل المقارن مع اقتصادات الساحل الثلاثي:

تحقق فيلمورا **أعلى حصة بحثية في الساحل الثلاثي (118.40)**. وتمنح البيانات المفتوحة من المحطات الساحلية بحوث الأرض والبيئة ميزة لا تملكها إلا دول قليلة.`,
    swot: [
      "**نقاط القوة:** صدارة إقليمية ونمو 16.5% خلال عام.",
      "**نقاط الضعف:** العلوم الصحية (5.3) ومشاركة الصناعة (6%).",
      "**الفرص:** المختبرات المشتركة والبيانات الساحلية المفتوحة.",
      "**التهديدات:** اعتماد 54% من الحصة على معهد واحد.",
    ],
    levers: [
      "**شراكات الصناعة:** حوافز للنشر المشترك بين الجامعات والشركات.",
      "**المختبرات المشتركة:** توزيع القدرة البحثية على ثلاث مدن.",
      "**العلوم الصحية:** برنامج تمويل موجه للتخصصات الصحية الأقل حصة.",
    ],
  },
  {
    id: "ip-framework-index",
    logo: "harbour",
    domain: "harbourcentre.example",
    title: "IP Framework Index 2042: Ninth Edition",
    organization: "Harbour Centre for Intellectual Property",
    categoryTag: "Policy & Regulation",
    domainClass: "POLICY_AND_IP",
    badge: "Rank #21 (61.30%)",
    timeframe: "2042",
    schedule: "Published annually in February",
    summary:
      "The index reviews patents, trademarks, design rights, trade secrets, enforcement and commercial use in 50 economies.",
    executive:
      "تحتل فيلمورا المرتبة #21 من 50 اقتصاداً بنتيجة 61.30%. الإطار النظامي حديث وفعال (78.5%)، بينما يبقى الاستخدام التجاري للبراءات أضعف الفئات (41.7%).",
    focus: "Harbour Centre for Intellectual Property",
    approach:
      "يجيب خبراء قانونيون عن 48 سؤالاً لكل اقتصاد، وتحصل كل إجابة على صفر أو نصف نقطة أو نقطة كاملة، ثم يراجعها خبير ثانٍ. ينشر المركز أسباب كل نتيجة، ويغطي المؤشر 5 فئات رئيسية.",
    baselines: [
      [
        "Overall Standing",
        "الترتيب العام لإطار الملكية الفكرية",
        "Overall Score",
        "61.30%",
        21,
        "percent",
      ],
      ["Efficiency", "الكفاءة النظامية", "System Efficiency", "78.5%", null, "percent"],
      ["Patents", "حماية البراءات", "Patents", "66.0%", null, "percent"],
      ["Enforcement", "إنفاذ الحقوق", "Enforcement", "54.8%", null, "percent"],
      ["Commercialisation", "الاستخدام التجاري", "Commercial Use", "41.7%", null, "percent"],
      ["Commercialisation", "براءات جامعية مرخصة", "Licensed Patents", "11%", null, "percent"],
      ["Efficiency", "مدة طلب البراءة", "Time to Grant", "26", null, "months"],
    ],
    cross:
      "تقدم مكتب البراءات رقمياً يرفع الكفاءة النظامية إلى 78.5%، لكن الأثر التجاري محدود: ترخص الجامعات 11% فقط من براءاتها مقابل 34% في هالفوريا، ولا تتجاوز نتيجة الحوافز الضريبية لدخل البراءات 25% لأنها تشمل صناعتين فقط.",
    gaps: [
      [
        "ضعف الاستخدام التجاري للبراءات (Commercial Use Gap)",
        "ترخص الجامعات 11% من براءاتها فقط لغياب نموذج ترخيص موحد.",
        "تبقى أغلب البراءات الممولة من الجامعات دون عائد اقتصادي.",
      ],
      [
        "بطء التقاضي التقني (Patent Litigation)",
        "تستغرق قضية البراءة 31 شهراً لقلة القضاة ذوي التدريب التقني.",
        "تتجنب الشركات الصغيرة الدفاع عن حقوقها أمام المحاكم.",
      ],
    ],
    findings: [
      "المرتبة #21 من 50 اقتصاداً بنتيجة 61.30%.",
      "يستغرق طلب البراءة 26 شهراً مقابل وسيط 18 شهراً في الاقتصادات العشرة الأولى.",
      "الحوافز الضريبية لدخل البراءات عند 25% وتشمل صناعتين فقط.",
    ],
    roadmap: [
      [
        "نموذج ترخيص موحد للبراءات الجامعية",
        [
          "اعتماد عقد ترخيص قياسي لجميع الجامعات.",
          "توسيع الحوافز الضريبية لدخل البراءات لتشمل جميع الصناعات.",
        ],
        "رفع نتيجة الاستخدام التجاري بمقدار 12 نقطة.",
      ],
    ],
    overview: `يراجع المؤشر (IP Framework Index) أنظمة الملكية الفكرية وتطبيقها في 50 اقتصاداً.

### المتصدرون العالميون لكل فئة (Category Leaders #1):

| الفئة (Category) | المتصدر العالمي (#1 Leader) | نتيجة المتصدر | نتيجة فيلمورا |
| --- | --- | --- | --- |
| **System Efficiency (الكفاءة النظامية)** | **🟠 Aurelind** | 96.0% | 78.5% |
| **Patents (البراءات)** | **🔵 Halvoria** | 94.5% | 66.0% |
| **Trademarks (العلامات التجارية)** | **🔵 Halvoria** | 92.0% | 64.2% |
| **Enforcement (الإنفاذ)** | **🟠 Aurelind** | 90.5% | 54.8% |
| **Commercial Use (الاستخدام التجاري)** | **🔵 Halvoria** | 88.0% | 41.7% |`,
    standing: `### 9.2 المسار والترتيب في مؤشر إطار الملكية الفكرية:

| المؤشر الرئيسي | النتيجة | الترتيب العالمي | التقييم |
| --- | --- | --- | --- |
| **الترتيب العام لإطار الملكية الفكرية (Overall Score)** | 61.30% | **#21** | متقدم |
| **الكفاءة النظامية (System Efficiency)** | 78.5% | لا يوجد ترتيب | قوي |
| **حماية البراءات (Patents)** | 66.0% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **إنفاذ الحقوق (Enforcement)** | 54.8% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **الاستخدام التجاري (Commercial Use)** | 41.7% | لا يوجد ترتيب | فجوة رئيسية |
| **براءات جامعية مرخصة (Licensed Patents)** | 11% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **مدة طلب البراءة (Time to Grant)** | 26 شهراً | لا يوجد ترتيب | قيمة متابعة دون ترتيب |`,
    chart: {
      title: "Velmora vs Leading Economy: IP Categories (Score %)",
      rows: [
        { category: "System Efficiency", Velmora: 78.5, Leader: 96.0 },
        { category: "Patents", Velmora: 66.0, Leader: 94.5 },
        { category: "Trademarks", Velmora: 64.2, Leader: 92.0 },
        { category: "Enforcement", Velmora: 54.8, Leader: 90.5 },
        { category: "Commercial Use", Velmora: 41.7, Leader: 88.0 },
      ],
      series: ["Velmora", "Leader"],
    },
    regional: `### 9.3 التحليل المقارن مع اقتصادات الساحل الثلاثي:

تقدم فيلمورا جميع خدمات مكتب البراءات عبر الإنترنت، وهو ما رفع **الكفاءة النظامية إلى 78.5%**. أما الأسرار التجارية فتحميها أحكام العقود فقط، مما يعيق البحوث المشتركة مع الشركات الأجنبية مقارنة بالاقتصادات المتقدمة في المؤشر.`,
    swot: [
      "**نقاط القوة:** خدمات رقمية كاملة في مكتب البراءات (78.5%).",
      "**نقاط الضعف:** الاستخدام التجاري (41.7%) والحوافز الضريبية (25%).",
      "**الفرص:** عقد ترخيص قياسي وتوسيع الحوافز لكل الصناعات.",
      "**التهديدات:** بطء التقاضي وغياب حماية مستقلة للأسرار التجارية.",
    ],
    levers: [
      "**الترخيص الموحد:** اعتماد عقد واحد لترخيص البراءات الجامعية.",
      "**الحوافز الضريبية:** شمول جميع الصناعات بحوافز دخل البراءات.",
      "**القضاء المتخصص:** تدريب قضاة على النزاعات التقنية لتقليص مدة القضايا.",
    ],
  },
  {
    id: "cross-border-investment-report",
    logo: "tidewater",
    domain: "tidewater.example",
    title: "Cross-Border Investment Report 2042",
    organization: "Tidewater Council for Trade and Investment",
    categoryTag: "Funding",
    domainClass: "VENTURE_CAPITAL",
    badge: "14.8B FDI (Rank #16)",
    timeframe: "2042",
    schedule: "Published annually in June",
    summary:
      "The report follows foreign direct investment, new projects and technology flows across 140 economies.",
    executive:
      "بلغ الاستثمار الأجنبي المباشر في فيلمورا 14.8 مليار كراون في 2041 بنمو 31% والمرتبة #16 من 140 اقتصاداً. لكن 12.5% فقط من الإجمالي ذهب إلى البحث والتقنية.",
    focus: "Tidewater Council for Trade and Investment",
    approach:
      "يفصل التقرير بين المشاريع الجديدة وعمليات الاندماج والأرباح المعاد استثمارها في 140 اقتصاداً. تُحوّل الأرقام إلى الكراون بمتوسط سعر السنة، وتُحسب المشاريع الجديدة عند بدء الإنشاء وليس عند الإعلان.",
    baselines: [
      ["FDI", "الاستثمار الأجنبي المباشر", "FDI Inflows", "14.8", 16, "crowns"],
      ["FDI", "النمو السنوي للتدفقات", "Annual Growth", "31%", null, "growth"],
      ["FDI", "المشاريع الجديدة", "New Projects", "8.7", null, "crowns"],
      ["Technology", "حصة البحث والتقنية", "R&T Share", "12.5%", null, "percent"],
      ["Energy", "الطاقة النظيفة والبطاريات", "Clean Energy", "3.1", null, "crowns"],
      ["Offices", "المكاتب الإقليمية", "Regional Offices", "185", null, "count"],
      ["Offices", "مكاتب تشغل مختبراً", "Offices with Labs", "22", null, "count"],
    ],
    cross:
      "تنمو التدفقات منذ ثلاث سنوات متتالية وتقودها المشاريع الجديدة (8.7 مليار كراون)، غير أن 22 فقط من أصل 185 مكتباً إقليمياً تشغل مختبراً. يتركز الاستثمار في الإنتاج والمبيعات، ولا ينتقل منه إلا القليل إلى البحث المحلي.",
    gaps: [
      [
        "ضعف المكون البحثي في الاستثمار الأجنبي (R&D Share of FDI)",
        "يذهب 12.5% فقط من الاستثمار الأجنبي إلى البحث والتقنية لصعوبة إيجاد متخصصين محليين.",
        "تبقى المعرفة التقنية لدى الشركات الأم خارج فيلمورا.",
      ],
      [
        "تنافس الحوافز الإقليمية (Incentive Competition)",
        "تقدم ثلاثة اقتصادات مجاورة خصومات ضريبية متشابهة.",
        "تنخفض فائدة كل حافز وترتفع تكلفة جذب المستثمر.",
      ],
    ],
    findings: [
      "ارتفعت التدفقات من 7.9 مليار كراون في 2038 إلى 14.8 مليار في 2041.",
      "استحوذ مصنعان قرب سوندهولت على معظم استثمارات الطاقة النظيفة.",
      "185 شركة دولية لديها مكتب إقليمي، منها 22 تشغل مختبراً.",
    ],
    roadmap: [
      [
        "ربط اتفاقيات الاستثمار بالبحث المحلي",
        [
          "تضمين خطة تدريب وبحث محلي في كل اتفاقية استثمار كبرى.",
          "إنشاء مناطق ابتكار خاصة بمواقع اختبار مشتركة.",
        ],
        "خفض تكلفة إنشاء المختبر الجديد بنحو الثلث.",
      ],
    ],
    overview: `يتابع التقرير (Cross-Border Investment Report) تدفقات الاستثمار الأجنبي المباشر في 140 اقتصاداً.

### تطور التدفقات إلى فيلمورا (FDI by Year):

| السنة | التدفقات (مليار كراون) | المشاريع الجديدة |
| --- | --- | --- |
| **2038** | 7.9 | 4.1 |
| **2039** | 9.6 | 5.2 |
| **2040** | 11.3 | 6.4 |
| **2041** | **14.8** | **8.7** |`,
    standing: `### 10.2 المسار والترتيب في تقرير الاستثمار العابر للحدود:

| المؤشر الرئيسي | القيمة | الترتيب العالمي | التقييم |
| --- | --- | --- | --- |
| **الاستثمار الأجنبي المباشر (FDI Inflows)** | 14.8 مليار | **#16** | نمو 31% |
| **النمو السنوي للتدفقات (Annual Growth)** | 31% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **المشاريع الجديدة (New Projects)** | 8.7 مليار | لا يوجد ترتيب | قوي |
| **حصة البحث والتقنية (R&T Share)** | 12.5% | لا يوجد ترتيب | أولوية تحسين |
| **الطاقة النظيفة والبطاريات (Clean Energy)** | 3.1 مليار | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **المكاتب الإقليمية (Regional Offices)** | 185 | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **مكاتب تشغل مختبراً (Offices with Labs)** | 22 | لا يوجد ترتيب | قيمة متابعة دون ترتيب |`,
    chart: {
      title: "Foreign Direct Investment in Velmora (Billion Crowns)",
      rows: [
        { category: "2038", Inflows: 7.9, "New Projects": 4.1 },
        { category: "2039", Inflows: 9.6, "New Projects": 5.2 },
        { category: "2040", Inflows: 11.3, "New Projects": 6.4 },
        { category: "2041", Inflows: 14.8, "New Projects": 8.7 },
      ],
      series: ["Inflows", "New Projects"],
    },
    regional: `### 10.3 التحليل المقارن مع اقتصادات الساحل الثلاثي:

استقبلت فيلمورا وأوستراني معاً **71%** من الاستثمار الأجنبي المباشر في الساحل الثلاثي. وتقدم ثلاثة اقتصادات في المنطقة خصومات ضريبية متقاربة، لذلك أصبحت **المهارات ومواقع الاختبار** عامل التمييز بينها.`,
    swot: [
      "**نقاط القوة:** ثلاث سنوات متتالية من النمو والمرتبة #16 عالمياً.",
      "**نقاط الضعف:** حصة البحث والتقنية 12.5% فقط.",
      "**الفرص:** مناطق ابتكار بمواقع اختبار مشتركة تخفض التكلفة بنحو الثلث.",
      "**التهديدات:** تشابه الحوافز الضريبية بين اقتصادات المنطقة.",
    ],
    levers: [
      "**شرط البحث المحلي:** خطة تدريب وبحث في اتفاقيات الاستثمار الكبرى.",
      "**مناطق الابتكار:** مواقع اختبار مشتركة للشركات الدولية والمحلية.",
      "**تأهيل المتخصصين:** برامج تدريب موجهة لاحتياجات المختبرات الجديدة.",
    ],
  },
  {
    id: "entrepreneurship-survey",
    logo: "founderresearch",
    domain: "founder-research.example",
    title: "Entrepreneurship Conditions Survey 2041/2042",
    organization: "Global Association for Founder Research",
    categoryTag: "Private Sector Enablement",
    domainClass: "VENTURE_CAPITAL",
    badge: "Rank #5 Globally",
    timeframe: "2041/2042",
    schedule: "Published annually in February",
    summary:
      "The survey measures founder activity and the conditions for new businesses in 52 economies with adult and expert interviews.",
    executive:
      "تحتل فيلمورا المرتبة #5 من 52 اقتصاداً في الظروف المهيأة للأعمال الجديدة بنتيجة 6.4 من 10، وبلغ النشاط الريادي المبكر 17.8% من البالغين. وقليل من الأعمال الجديدة قائم على البحث أو التقنية الجديدة.",
    focus: "Global Association for Founder Research",
    approach:
      "يجيب 2,000 بالغ على الأقل عن استبيان في كل اقتصاد، ويقيّم 36 خبيراً اثني عشر شرطاً من 0 إلى 10. نُفذ العمل الميداني لهذا الإصدار في صيف 2041.",
    baselines: [
      ["Overall Standing", "ظروف الأعمال الجديدة", "Conditions Score", "6.4", 5, "ten"],
      ["Activity", "النشاط الريادي المبكر", "Early Activity", "17.8%", null, "percent"],
      ["Regulation", "سهولة بدء النشاط", "Ease of Starting", "72%", null, "percent"],
      ["Innovation", "منتجات جديدة على السوق", "New Products", "14%", null, "percent"],
      ["Transfer", "نقل نتائج البحث", "Research Transfer", "4.2", null, "ten"],
      ["Risk", "الخوف من الفشل", "Fear of Failure", "39%", null, "percent"],
      ["Exits", "إغلاق الأعمال", "Closures", "5.6%", null, "percent"],
    ],
    cross:
      "يرى 72% من البالغين أن بدء النشاط التجاري سهل، لكن 14% فقط من الأعمال الجديدة تقدم منتجاً جديداً على سوقها. الفارق بين الدعم الحكومي (7.3) ونقل نتائج البحث (4.2) يوضح أن البيئة تشجع التأسيس أكثر مما تشجع الابتكار.",
    gaps: [
      [
        "ضعف نقل نتائج البحث (Research Transfer)",
        "حصل نقل نتائج البحث على 4.2 من 10 وهو أضعف الشروط الاثني عشر.",
        "تتركز الأعمال الجديدة في المتاجر والمطاعم والنقل بدلاً من التقنية.",
      ],
      [
        "الإغلاق المبكر للأعمال (Early Closures)",
        "أغلق 5.6% من البالغين نشاطاً في 2041، وأرجع معظمهم السبب إلى انخفاض الربح.",
        "يرفع الخوف من الفشل الذي يمنع 39% من البالغين من البدء.",
      ],
    ],
    findings: [
      "المرتبة #5 من 52 اقتصاداً بنتيجة 6.4 من 10.",
      "91 امرأة مقابل كل 100 رجل بين المؤسسين الجدد، وهي من أصغر الفجوات في المسح.",
      "النشاط الريادي المبكر 17.8% من البالغين.",
    ],
    roadmap: [
      [
        "برنامج العلماء المؤسسين",
        [
          "منحة تفرغ لمدة عام للباحثين الراغبين في تأسيس شركة.",
          "قروض تقبل البراءات المسجلة كضمان.",
        ],
        "رفع حصة الأعمال ذات المنتجات الجديدة من 14% إلى 22%.",
      ],
    ],
    overview: `يسأل المسح (Entrepreneurship Conditions Survey) البالغين والخبراء في 52 اقتصاداً عن بدء الأعمال وإدارتها.

### تقييم الخبراء للشروط الرئيسية (Conditions, 0-10):

| الشرط (Condition) | فيلمورا | متوسط الاقتصادات |
| --- | --- | --- |
| **Government Support (الدعم الحكومي)** | **7.3** | 4.6 |
| **Ease of Entry (سهولة الدخول)** | **7.0** | 4.9 |
| **Finance (التمويل)** | **6.6** | 4.4 |
| **Education (تعليم ريادة الأعمال)** | **5.1** | 4.2 |
| **Research Transfer (نقل البحث)** | **4.2** | 3.8 |`,
    standing: `### 11.2 المسار والترتيب في مسح ظروف ريادة الأعمال:

| المؤشر الرئيسي | القيمة | الترتيب العالمي | التقييم |
| --- | --- | --- | --- |
| **ظروف الأعمال الجديدة (Conditions Score)** | 6.4 / 10 | **#5** | ريادة |
| **النشاط الريادي المبكر (Early Activity)** | 17.8% | لا يوجد ترتيب | قوي |
| **سهولة بدء النشاط (Ease of Starting)** | 72% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **منتجات جديدة على السوق (New Products)** | 14% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **نقل نتائج البحث (Research Transfer)** | 4.2 / 10 | لا يوجد ترتيب | أولوية تحسين |
| **الخوف من الفشل (Fear of Failure)** | 39% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |
| **إغلاق الأعمال (Closures)** | 5.6% | لا يوجد ترتيب | قيمة متابعة دون ترتيب |`,
    chart: {
      title: "Conditions for New Businesses: Velmora vs Average (0-10)",
      rows: [
        { category: "Gov. Support", Velmora: 7.3, Average: 4.6 },
        { category: "Ease of Entry", Velmora: 7.0, Average: 4.9 },
        { category: "Finance", Velmora: 6.6, Average: 4.4 },
        { category: "Education", Velmora: 5.1, Average: 4.2 },
        { category: "Transfer", Velmora: 4.2, Average: 3.8 },
      ],
      series: ["Velmora", "Average"],
    },
    regional: `### 11.3 التحليل المقارن مع اقتصادات الساحل الثلاثي:

تتجاوز فيلمورا متوسط الاقتصادات المشاركة في جميع الشروط المنشورة، وأكبر فارق هو **الدعم الحكومي (7.3 مقابل 4.6)**. أما أصغر فارق فهو **نقل نتائج البحث (4.2 مقابل 3.8)**، وهو المجال الذي يحتاج أكبر قدر من العمل.`,
    swot: [
      "**نقاط القوة:** الدعم الحكومي (7.3) وسهولة بدء النشاط.",
      "**نقاط الضعف:** نقل نتائج البحث (4.2) وقلة المنتجات الجديدة (14%).",
      "**الفرص:** برامج العلماء المؤسسين والقروض المضمونة بالبراءات.",
      "**التهديدات:** الخوف من الفشل (39%) والإغلاق المبكر بسبب انخفاض الربح.",
    ],
    levers: [
      "**العلماء المؤسسون:** منح تفرغ للباحثين لتأسيس شركات تقنية.",
      "**ضمان البراءات:** قبول البراءات المسجلة ضماناً للقروض.",
      "**الدعم بعد التأسيس:** إرشاد مالي في السنة الأولى لتقليل الإغلاق المبكر.",
    ],
  },
];

export const DEMO_REPORTS: DemoReport[] = SOURCES.map((source) => ({
  id: source.id,
  source_id: source.id,
  is_demo: true,
  url: `/api/reports/${source.id}/file`,
  domain: source.domain,
  title: source.title,
  organization: source.organization,
  content_type: "Benchmark Report",
  categoryTag: source.categoryTag,
  domain_class: source.domainClass,
  badgeText: source.badge,
  country: "Velmora",
  timeframe: source.timeframe,
  release_schedule: source.schedule,
  summary: source.summary,
  executive_summary: source.executive,
  provider_used: "Prepared demo brief",
  report_specific_insights: [
    {
      section_title: "1. Report Overview & Methodology",
      section_type: "text",
      content: source.overview,
    },
    {
      section_title: "2. National Ranking & Trajectory",
      section_type: "text",
      content: source.standing,
    },
    {
      section_title: "3. Visual Data: Performance vs Global Leaders",
      section_type: "chart",
      chart_config: {
        type: source.chart.type ?? "bar",
        title: source.chart.title,
        data: source.chart.rows,
        x_key: "category",
        series: source.chart.series.map((dataKey) => ({ dataKey })),
      },
    },
    {
      section_title: "4. Comparative Regional Analysis",
      section_type: "text",
      content: source.regional,
    },
    {
      section_title: "5. SWOT Analysis & Structural Gaps",
      section_type: "bullet_points",
      content: source.swot,
    },
  ],
  actionable_levers: source.levers,
}));

const SIX_PILLARS = new Map<string, SixPillarReport>(
  SOURCES.map((source) => [
    source.id,
    {
      document_intelligence: {
        report_title: source.title,
        publication_year: source.timeframe,
        primary_focus_area: source.focus,
      },
      "1_strategic_methodology": { approach: source.approach },
      "2_baselines_and_metrics": source.baselines.map(
        ([category, arabic, english, value, rank, unit]) => ({
          metric_category: category,
          indicator_name: `${arabic} (${english})`,
          national_value: value,
          global_rank: rank ? `#${rank} عالمياً` : "N/A",
          unit: UNITS[unit][0],
          metric_nature: UNITS[unit][1],
        }),
      ),
      "3_cross_dimensional_analysis": { analysis_text: source.cross },
      "4_structural_gaps": source.gaps.map(([title, cause, impact]) => ({
        gap_title: title,
        root_cause_analysis: cause,
        strategic_impact: impact,
      })),
      "5_key_findings": source.findings,
      "6_correction_roadmap": source.roadmap.map(([title, steps, result]) => ({
        initiative_title: title,
        implementation_steps: steps,
        expected_roi: result,
      })),
    },
  ]),
);

export function sixPillarReport(id: string | undefined): SixPillarReport | undefined {
  return id ? SIX_PILLARS.get(id) : undefined;
}

const LOGOS = new Map(SOURCES.map((source) => [source.id, `/logos/${source.logo}.svg`]));

export function reportLogo(id: string): string {
  return LOGOS.get(id) ?? "/logos/document.svg";
}
