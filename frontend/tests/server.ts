import { vi } from "vitest";
import { DEMO_REPORTS } from "../src/data/reports";

const card = (id: string, title: string, isDemo: boolean) => ({
  id,
  is_demo: isDemo,
  url: null,
  file_url: `/api/reports/${id}/file`,
  domain: "Uploaded file",
  title,
  organization: "Ellery Transport Institute",
  country: "Port Ellery",
  timeframe: "May 2041",
  content_type: "PDF Report",
  summary: "Ferry traffic increased by 12 percent.",
  provider_used: "local",
  sections: [
    {
      title: "النتائج الرئيسية",
      subtitle: "Key Findings",
      section_type: "bullet_points",
      content: ["Ferry traffic increased by 12 percent. (page 1)"],
    },
  ],
  created_at: "2041-05-01T00:00:00+00:00",
});

export const added = card("added", "Harbour Traffic", false);

export const documentItem = (id: string, title: string, isProtected: boolean) => ({
  id,
  filename: `${id}.pdf`,
  title,
  organization: "Ellery Transport Institute",
  file_size_bytes: 4300,
  page_count: 2,
  is_protected: isProtected,
  text_snippet: "Ferry traffic increased.",
  view_url: `/api/reports/${id}/file`,
  download_url: `/api/reports/${id}/file?download=true`,
});

const settings = {
  provider: "",
  model: "",
  has_key: { gemini: false, openai: false, anthropic: false },
  follow_links: true,
  database: "sqlite: data/library.db",
};

const session = {
  id: "c1",
  title: "New strategic chat",
  is_pinned: false,
  created_at: "2041-05-01",
};

type Reply = unknown | ((body: unknown) => unknown);

/** Replace the network with fixed replies. A key is a method and a path. Returns the requests. */
export function serve(overrides: Record<string, Reply> = {}) {
  const replies: Record<string, Reply> = {
    "GET /api/library": {
      reports: [added, ...DEMO_REPORTS.map((report) => card(report.id, report.title, true))],
    },
    "GET /api/documents": {
      documents: [
        documentItem("added", "Harbour Traffic", false),
        documentItem("a", "Atlas", true),
      ],
      total: 2,
    },
    "DELETE /api/reports/added": null,
    "GET /api/settings": settings,
    "POST /api/settings": settings,
    "GET /api/chat/sessions": [],
    "POST /api/chat/sessions": session,
    "PATCH /api/chat/sessions/c1": session,
    "GET /api/chat/suggestions": {
      suggestions: [
        { text: "How fast does ferry traffic grow?", category: "Ports", tag: "Growth" },
      ],
      categories: ["All", "Ports"],
      ai_available: false,
      ai_used: false,
    },
    "POST /api/chat": {
      response:
        "### Evidence from the reports\n\n- It grew by 12 percent. **(1)**\n\n" +
        "1. [Harbour Traffic, page 1](/api/reports/added/file#page=1)",
    },
    ...overrides,
  };
  const requests: Array<{ key: string; body: unknown }> = [];
  vi.stubGlobal("fetch", async (address: string, init?: RequestInit) => {
    const url = new URL(address, "http://localhost");
    const key = `${init?.method ?? "GET"} ${url.pathname}`;
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    requests.push({ key, body });
    if (!(key in replies)) return Response.json({ detail: "Not found" }, { status: 404 });
    const reply = replies[key];
    const result = typeof reply === "function" ? reply(body) : reply;
    if (result instanceof Response) return result;
    return result === null ? new Response(null, { status: 204 }) : Response.json(result);
  });
  return requests;
}
