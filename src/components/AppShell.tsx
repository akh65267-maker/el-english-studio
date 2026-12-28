"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookMarked,
  BrainCircuit,
  Compass,
  Flame,
  HelpCircle,
  LayoutDashboard,
  Mic,
  Settings,
  Sparkles,
} from "lucide-react";
import { useStore } from "@/lib/store";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/speaking", label: "AI Speaking", icon: Mic },
  { href: "/discover", label: "Discover Words", icon: Compass },
  { href: "/words", label: "Word Collection", icon: BookMarked },
  { href: "/quiz", label: "Quiz Challenge", icon: BrainCircuit },
  { href: "/settings", label: "Settings & JSON", icon: Settings },
  { href: "/help", label: "Help & Guide", icon: HelpCircle },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data } = useStore();
  const hasGeminiKey = Boolean(data.settings.geminiApiKey.trim());

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 lg:w-72 shrink-0 bg-white border-r border-slate-200/80 sticky top-0 h-screen">
        {/* Brand */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm shadow-indigo-500/25">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-slate-900 tracking-tight leading-tight">
              EL Studio
            </div>
            <div className="text-xs text-slate-500 font-medium">
              AI English Coach
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-indigo-50 text-indigo-700 shadow-xs"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                }`}
              >
                <Icon
                  className={`w-4.5 h-4.5 ${
                    active ? "text-indigo-600" : "text-slate-400"
                  }`}
                />
                <span>{item.label}</span>
                {item.href === "/words" && (
                  <span className="ml-auto text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {data.words.length}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Status Card */}
        <div className="p-4 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-amber-50/80 border border-amber-200/60">
            <div className="flex items-center gap-2 text-amber-800 text-xs font-semibold">
              <Flame className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span>Study Streak</span>
            </div>
            <span className="text-sm font-bold text-amber-900">
              {data.streakDays} {data.streakDays === 1 ? "day" : "days"}
            </span>
          </div>

          <Link
            href="/settings"
            className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
              hasGeminiKey
                ? "bg-emerald-50/80 border-emerald-200/70 text-emerald-800 hover:bg-emerald-100/70"
                : "bg-slate-50 border-slate-200/80 text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  hasGeminiKey ? "bg-emerald-500" : "bg-indigo-500"
                }`}
              />
              {hasGeminiKey ? "Gemini AI Live" : "Smart Demo Mode"}
            </span>
            <span className="text-[11px] opacity-75">Configure →</span>
          </Link>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="font-bold text-slate-900 tracking-tight">
            EL Studio
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-semibold border border-amber-200/60">
            <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            {data.streakDays}d
          </span>
          <Link
            href="/settings"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
              hasGeminiKey
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-slate-100 border-slate-200 text-slate-600"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                hasGeminiKey ? "bg-emerald-500" : "bg-indigo-500"
              }`}
            />
            {hasGeminiKey ? "Gemini" : "Demo"}
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-20 md:pb-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200/80 px-2 py-1.5 flex items-center justify-around">
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium ${
                active ? "text-indigo-600" : "text-slate-500"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
