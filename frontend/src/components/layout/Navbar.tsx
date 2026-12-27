import React from "react";

export const Navbar: React.FC = () => {
  return (
    <header className="fixed top-0 start-0 end-0 z-50 h-20 bg-white border-b border-slate-200/90 px-6 flex items-center justify-between shadow-xs">
      <div className="flex items-center gap-4">
        <img
          src="/sa.svg"
          alt="Flag of Saudi Arabia"
          className="h-12 w-16 rounded-md border border-slate-200 flex-shrink-0"
        />
        <div className="h-8 w-px bg-slate-200 shrink-0 hidden sm:block" />
        <div>
          <h1 className="text-base font-bold text-slate-900 tracking-tight">
            Research Intelligence Platform
          </h1>
          <p className="text-[11px] text-slate-500 font-medium">
            Strategic Intelligence & Monitoring
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200/80 text-xs text-slate-600 font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-semibold text-slate-800">بيانات تجريبية</span>
        </div>
      </div>
    </header>
  );
};
