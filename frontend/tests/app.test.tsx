import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App";
import { LanguageProvider } from "../src/contexts/LanguageContext";
import { DEMO_REPORTS } from "../src/data/reports";
import { serve } from "./server";

const user = userEvent.setup();

function open(page = "") {
  window.location.hash = page;
  return render(
    <LanguageProvider>
      <App />
    </LanguageProvider>,
  );
}

beforeEach(() => {
  vi.stubGlobal("alert", vi.fn());
  vi.stubGlobal(
    "confirm",
    vi.fn(() => true),
  );
});

describe("dashboard", () => {
  it("shows the eleven demo cards and the added report", async () => {
    serve();
    open();
    expect(await screen.findByRole("heading", { name: "Harbour Traffic" })).toBeTruthy();
    for (const report of DEMO_REPORTS)
      expect(screen.getByRole("heading", { name: report.title })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^All/ }).textContent).toBe("All12");
  });

  it("filters by pillar and by text", async () => {
    serve();
    open();
    await screen.findByRole("heading", { name: "Harbour Traffic" });
    await user.click(screen.getByRole("button", { name: /^Funding/ }));
    expect(screen.queryByRole("heading", { name: "World Innovation Atlas 2041/2042" })).toBeNull();
    expect(screen.getAllByText("Analyze Brief")).toHaveLength(2);
    await user.type(screen.getByPlaceholderText(/Search reports/), "nothing like this");
    expect(screen.getByText("No reports matched your search criteria")).toBeTruthy();
  });

  it("keeps the demo cards when the server does not answer", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
    open();
    expect(await screen.findAllByText("Analyze Brief")).toHaveLength(11);
  });

  it("deletes an added report", async () => {
    const requests = serve();
    open();
    await user.click(await screen.findByTitle("Remove Report"));
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Harbour Traffic" })).toBeNull(),
    );
    expect(requests.map((request) => request.key)).toContain("DELETE /api/reports/added");
  });

  it("explains why an address cannot be read", async () => {
    serve({
      "POST /api/reports/from-url": () =>
        Response.json({ detail: "The host is not on the public internet." }, { status: 422 }),
    });
    open();
    await user.type(screen.getByPlaceholderText(/Paste direct PDF/), "http://localhost/a.pdf");
    await user.click(screen.getByRole("button", { name: /Analyze$/ }));
    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        "Ingestion Error: The host is not on the public internet.",
      ),
    );
  });
});

describe("report brief", () => {
  it("opens the brief, switches to the six pillars and closes with Escape", async () => {
    serve();
    open();
    await user.click(
      await screen.findByRole("heading", { name: "World Innovation Atlas 2041/2042" }),
    );
    expect(screen.getAllByText("Overview & Methodology").length).toBeGreaterThan(0);
    await user.click(screen.getByText("6 Pillars"));
    expect(await screen.findByText("Strategic Methodology")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /4\. الفجوات الهيكلية/ }));
    await waitFor(() => expect(screen.queryByText("Strategic Methodology")).toBeNull());
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByText("6 Pillars")).toBeNull());
  });

  it("shows the sections of an added report without the six pillars", async () => {
    serve();
    open();
    await user.click(await screen.findByRole("heading", { name: "Harbour Traffic" }));
    expect(await screen.findByText("Ferry traffic increased by 12 percent. (page 1)")).toBeTruthy();
    expect(screen.queryByText("6 Pillars")).toBeNull();
    const source = screen.getByTitle("Download original ground-truth source document");
    expect(source.getAttribute("href")).toBe("/api/reports/added/file?download=true");
  });
});

describe("copilot", () => {
  it("sends a suggested question and links the answer to its page", async () => {
    const requests = serve();
    open("copilot");
    await user.click(await screen.findByText("How fast does ferry traffic grow?"));
    const link = await screen.findByRole("link", { name: "Harbour Traffic, page 1" });
    expect(link.getAttribute("href")).toBe("/api/reports/added/file#page=1");
    const sent = requests.find((request) => request.key === "POST /api/chat");
    expect(sent?.body).toEqual({
      message: "How fast does ferry traffic grow?",
      session_id: "c1",
      mode: "pro",
    });
  });

  it("turns off generated questions without a language model", async () => {
    serve();
    open("copilot");
    await screen.findByText("How fast does ferry traffic grow?");
    const button = screen.getByRole("button", { name: "Generate with AI" });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(button.title).toContain("Settings");
  });
});

describe("other pages", () => {
  it("lists documents, and only added ones can be deleted", async () => {
    serve();
    open("documents");
    expect(await screen.findByText("added.pdf")).toBeTruthy();
    expect(screen.getAllByText("4.2 KB")).toHaveLength(2);
    expect(screen.getAllByTitle("Delete Document")).toHaveLength(1);
    await user.click(screen.getByTitle("Delete Document"));
    await waitFor(() => expect(screen.queryByTitle("Delete Document")).toBeNull());
  });

  it("shows the synthesis with its gap matrix and roadmap", () => {
    serve();
    open("synthesis");
    expect(screen.getByText("National Performance Gap Matrix")).toBeTruthy();
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(11);
    expect(screen.getByText(/PHASE 3/i)).toBeTruthy();
  });

  it("changes the language and the reading direction", async () => {
    serve();
    open("settings");
    await user.click(await screen.findByRole("button", { name: "العربية" }));
    expect(document.documentElement.dir).toBe("rtl");
    expect(screen.getAllByText("لوحة القيادة").length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "English" }));
    expect(document.documentElement.dir).toBe("ltr");
  });
});
