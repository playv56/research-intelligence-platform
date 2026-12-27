/** Requests to the server. All addresses are relative, so the page talks to one host only. */

import type {
  ChatMessage,
  ChatSession,
  DocumentItem,
  IntelligenceReport,
  ModelSettings,
  ModelSettingsChange,
  Suggestions,
} from "../types";

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("The server does not answer. Check that it is running.");
  }
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    const detail = error?.detail;
    throw new Error(
      typeof detail === "string"
        ? detail
        : (detail?.[0]?.msg ?? `The server answered with status ${response.status}.`),
    );
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

interface Card {
  id: string;
  is_demo: boolean;
  url: string | null;
  file_url: string;
  domain: string;
  title: string;
  organization: string;
  country: string;
  timeframe: string;
  content_type: string;
  summary: string;
  provider_used: string;
  sections: Array<{
    title: string;
    subtitle: string;
    section_type: "text" | "bullet_points" | "metrics_grid";
    content: string | string[] | Array<{ label: string; value: string; context: string }>;
  }>;
  created_at: string;
}

export async function fetchReports(): Promise<IntelligenceReport[]> {
  const { reports } = await request<{ reports: Card[] }>("/library");
  return reports.map((card) => ({
    ...card,
    source_id: card.id,
    url: card.url ?? card.file_url,
    document_download_url: `${card.file_url}?download=true`,
    executive_summary: card.summary,
    report_specific_insights: card.sections.map((section) => ({
      section_title: section.title,
      subtitle: section.subtitle,
      section_type: section.section_type,
      content: section.content,
    })),
  }));
}

interface Job {
  id: string;
  status: string;
  error: string | null;
  report_ids: string[];
}

/** Download and read the PDF at an address, and return the new report. */
export async function ingestURL(url: string): Promise<IntelligenceReport> {
  let job = await request<Job>("/reports/from-url", "POST", { url });
  while (job.status === "queued" || job.status === "running") {
    await new Promise((resolve) => setTimeout(resolve, 500));
    job = await request<Job>(`/jobs/${job.id}`);
  }
  const report = (await fetchReports()).find((item) => job.report_ids.includes(item.id));
  if (!report) throw new Error(job.error ?? "No report was found at this address.");
  return report;
}

export const deleteReport = (id: string) => request<void>(`/reports/${id}`, "DELETE");

export const checkReportUpdates = (id: string) =>
  request<{ message: string }>(`/reports/${id}/check-updates`, "POST");

export const fetchDocuments = () =>
  request<{ documents: DocumentItem[]; total: number }>("/documents");

export const fetchSettings = () => request<ModelSettings>("/settings");

export const updateSettings = (settings: ModelSettingsChange) =>
  request<ModelSettings>("/settings", "POST", settings);

export type AnswerMode = "pro" | "flash";

export const sendChatMessage = (message: string, sessionId: string, mode: AnswerMode) =>
  request<{ response: string }>("/chat", "POST", { message, session_id: sessionId, mode });

export const createChatSession = () => request<ChatSession>("/chat/sessions", "POST");

export const getChatSessions = () => request<ChatSession[]>("/chat/sessions");

export const deleteChatSession = (id: string) => request<void>(`/chat/sessions/${id}`, "DELETE");

export const getSessionMessages = (id: string) =>
  request<ChatMessage[]>(`/chat/sessions/${id}/messages`);

export const patchChatSession = (id: string, change: { title?: string; is_pinned?: boolean }) =>
  request<ChatSession>(`/chat/sessions/${id}`, "PATCH", change);

export function fetchChatSuggestions(category: string, useAi: boolean) {
  const query = new URLSearchParams({ category, use_ai: String(useAi) });
  return request<Suggestions>(`/chat/suggestions?${query}`);
}
