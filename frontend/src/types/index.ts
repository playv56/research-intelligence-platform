export type DomainClassType =
  "ACADEMIC_RANKING" | "VENTURE_CAPITAL" | "POLICY_AND_IP" | "MACRO_COMPETITIVENESS";

export interface MetricGridItem {
  label: string;
  value: string;
  context?: string;
  change?: string;
}

export interface ReportSpecificInsight {
  section_title: string;
  subtitle?: string;
  section_type: "text" | "bullet_points" | "metrics_grid" | "chart";
  content?: string | string[] | MetricGridItem[];
  chart_config?: {
    type: "bar" | "line";
    title?: string;
    data: Array<Record<string, string | number>>;
    x_key: string;
    series: Array<{ dataKey: string; color?: string }>;
  };
}

export interface IntelligenceReport {
  id: string;
  source_id: string;
  is_demo: boolean;
  url: string;
  domain: string;
  title: string;
  content_type: string;
  summary: string;
  executive_summary: string;
  organization: string;
  country: string;
  timeframe: string;
  provider_used: string;
  report_specific_insights: ReportSpecificInsight[];
  release_schedule?: string;
  domain_class?: DomainClassType;
  categoryTag?: string;
  badgeText?: string;
  actionable_levers?: string[];
  document_download_url?: string;
  created_at?: string;
}

export interface DocumentItem {
  id: string;
  filename: string;
  title: string;
  organization: string | null;
  file_size_bytes: number;
  page_count: number;
  is_protected: boolean;
  text_snippet: string;
  view_url: string;
  download_url: string;
}

export interface BaselineMetricItem {
  metric_category: string;
  indicator_name: string;
  national_value: string;
  global_rank: string;
  unit: string;
  metric_nature: string;
}

export interface SixPillarReport {
  document_intelligence: {
    report_title: string;
    publication_year: string;
    primary_focus_area: string;
  };
  "1_strategic_methodology": { approach: string };
  "2_baselines_and_metrics": BaselineMetricItem[];
  "3_cross_dimensional_analysis": { analysis_text: string };
  "4_structural_gaps": Array<{
    gap_title: string;
    root_cause_analysis: string;
    strategic_impact: string;
  }>;
  "5_key_findings": string[];
  "6_correction_roadmap": Array<{
    initiative_title: string;
    implementation_steps: string[];
    expected_roi: string;
  }>;
}

export interface ChatSession {
  id: string;
  title: string;
  is_pinned: boolean;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface Suggestions {
  suggestions: Array<{ text: string; category: string; tag: string }>;
  categories: string[];
  ai_available: boolean;
  ai_used: boolean;
}

export type Provider = "gemini" | "openai" | "anthropic";

export interface ModelSettings {
  provider: Provider | "";
  model: string;
  has_key: Record<Provider, boolean>;
  follow_links: boolean;
  database: string;
}

export interface ModelSettingsChange {
  provider: Provider | "";
  model: string;
  keys: Partial<Record<Provider, string>>;
  follow_links: boolean;
}
