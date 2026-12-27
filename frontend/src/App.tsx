import React, { useEffect, useState } from "react";
import { useLanguage } from "./contexts/LanguageContext";
import { Navbar } from "./components/layout/Navbar";
import { Sidebar, TabType, navItems } from "./components/layout/Sidebar";

import { DashboardPage } from "./pages/DashboardPage";
import { NationalSynthesisPage } from "./pages/NationalSynthesisPage";
import { AICopilotPage } from "./pages/AICopilotPage";
import { SourcesPage } from "./pages/SourcesPage";
import { DocumentsPage } from "./pages/DocumentsPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { SettingsPage } from "./pages/SettingsPage";

const TABS: TabType[] = [
  "dashboard",
  "synthesis",
  "copilot",
  "documents",
  "settings",
  "sources",
  "analytics",
];

/** The open page is part of the address, for example `#documents`. */
function tabFromAddress(): TabType {
  const name = window.location.hash.slice(1);
  return TABS.find((tab) => tab === name) ?? "dashboard";
}

export const App: React.FC = () => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabType>(tabFromAddress);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const update = () => setActiveTab(tabFromAddress());
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  const openTab = (tab: TabType) => {
    window.location.hash = tab;
  };

  return (
    <div className="h-screen flex flex-col bg-[#F5F7FA] text-[#1F2937] overflow-hidden">
      {/* 1. PERMANENTLY FIXED TOP NAVBAR */}
      <Navbar />

      {/* 2. MAIN APP VIEWPORT */}
      <div className="flex flex-1 w-full pt-20 h-[calc(100vh)] overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          onTabChange={openTab}
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
        <main
          className={`flex-1 ${activeTab === "copilot" ? "p-2 sm:p-4 md:p-6 overflow-hidden" : "p-3 sm:p-4 md:p-8 lg:p-10 overflow-y-auto"} pb-24 md:pb-8 w-full min-w-0 min-h-0 h-full custom-scrollbar transition-all duration-300`}
        >
          {activeTab === "dashboard" && <DashboardPage />}
          {activeTab === "synthesis" && <NationalSynthesisPage />}
          {activeTab === "copilot" && <AICopilotPage onOpenSettings={() => openTab("settings")} />}
          {activeTab === "sources" && <SourcesPage />}
          {activeTab === "analytics" && <AnalyticsPage />}
          {activeTab === "documents" && <DocumentsPage />}
          {activeTab === "settings" && <SettingsPage />}
          {/* The sidebar holds this line on larger screens. */}
          {activeTab !== "copilot" && (
            <p className="md:hidden text-center text-[10px] font-medium text-slate-400" dir="ltr">
              © 2026 Faisal Qanaq. Demo data.
            </p>
          )}
        </main>
      </div>

      {/* 3. MOBILE BOTTOM NAVIGATION */}
      <div className="md:hidden fixed bottom-0 start-0 end-0 bg-white border-t border-slate-200 px-2 py-2 flex justify-between items-center z-50 pb-safe">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => openTab(item.id)}
              className={`flex flex-col items-center justify-center w-full py-1.5 rounded-xl transition-all ${
                isActive ? "text-blue-600" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <div className={`p-1.5 rounded-full ${isActive ? "bg-blue-50" : "bg-transparent"}`}>
                <Icon className="w-5 h-5" />
              </div>
              <span
                className={`text-[9px] font-semibold mt-1 truncate w-full text-center ${isActive ? "text-blue-600" : ""}`}
              >
                {t(item.labelKey)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default App;
