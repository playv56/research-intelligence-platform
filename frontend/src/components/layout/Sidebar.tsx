import React from "react";
import { useLanguage } from "../../contexts/LanguageContext";
import {
  LayoutDashboard,
  Files,
  BarChart3,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

export type TabType =
  "dashboard" | "synthesis" | "sources" | "analytics" | "documents" | "copilot" | "settings";

interface SidebarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const navItems: Array<{
  id: TabType;
  labelKey: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: "dashboard", labelKey: "nav_dashboard", icon: LayoutDashboard },
  { id: "synthesis", labelKey: "nav_synthesis", icon: BarChart3 },
  { id: "copilot", labelKey: "nav_copilot", icon: Sparkles },
  { id: "documents", labelKey: "nav_documents", icon: Files },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  isCollapsed = false,
  onToggleCollapse,
}) => {
  const { t } = useLanguage();
  return (
    <aside
      className={`group/sidebar relative ${
        isCollapsed ? "w-[76px]" : "w-64"
      } bg-white/95 backdrop-blur-md border-e border-slate-200/90 p-3.5 flex-col justify-between h-full shrink-0 select-none transition-all duration-300 ease-in-out hidden md:flex`}
    >
      <nav className="space-y-1.5">
        {/* Header with Hover Expand/Collapse Button */}
        <div className="flex items-center justify-between px-2 py-1.5 min-h-[36px]">
          {!isCollapsed && (
            <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase font-mono transition-opacity">
              {t("platform_directory")}
            </span>
          )}

          {/* Expand / Collapse Button */}
          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              className={`p-1.5 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-all cursor-pointer ${
                isCollapsed
                  ? "mx-auto bg-slate-100/80 text-blue-600"
                  : "opacity-0 group-hover/sidebar:opacity-100"
              }`}
              title={
                isCollapsed ? "توسيع القائمة الجانبية (Expand)" : "طي القائمة الجانبية (Collapse)"
              }
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4 text-blue-600" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Navigation Items */}
        <div className="space-y-1 pt-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                title={isCollapsed ? t(item.labelKey) : undefined}
                className={`w-full flex items-center ${
                  isCollapsed ? "justify-center px-0 py-3" : "space-x-3 px-3.5 py-2.5"
                } rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer group ${
                  isActive
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${isActive ? "text-white" : "text-slate-500 group-hover:text-slate-900"}`}
                />
                {!isCollapsed && (
                  <span className="tracking-tight truncate">{t(item.labelKey)}</span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <div
        className={`mt-auto pt-4 pb-2 flex ${isCollapsed ? "justify-center" : "justify-start px-2"}`}
      >
        <div
          className="flex items-center gap-2 opacity-50 hover:opacity-100 transition-opacity cursor-default group"
          title="Engineered by Faisal Qanaq"
        >
          <div className="w-6 h-6 rounded-md bg-slate-200/80 text-slate-700 border border-slate-300/50 flex items-center justify-center font-bold text-[9px] tracking-wider shrink-0">
            FQ
          </div>
          {!isCollapsed && (
            <span className="text-[9px] font-medium text-slate-600 whitespace-nowrap" dir="ltr">
              © 2026 Faisal Qanaq. Demo data.
            </span>
          )}
        </div>
      </div>
    </aside>
  );
};
