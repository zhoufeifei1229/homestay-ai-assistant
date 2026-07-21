"use client";

import { Sparkles } from "lucide-react";
import type { AccountStarterReport } from "@/lib/types";
import AccountInspirationSection from "./AccountInspirationSection";

type ResultPanelProps = {
  report: AccountStarterReport | null;
  onRefreshCards?: () => void | Promise<void>;
  isGenerating?: boolean;
};

export default function ResultPanel({ report, onRefreshCards, isGenerating = false }: ResultPanelProps) {
  console.log(
    "🔥 ResultPanel report cards",
    JSON.stringify(
      report?.homepage.accountCards,
      null,
      2,
    ),
  );

  if (!report) {
    return (
      <section className="flex min-h-[150px] items-center justify-center px-5 py-6 text-center md:px-6">
        <div className="max-w-lg">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF4CC] text-[#1E2329] shadow-[0_12px_28px_rgba(246,205,99,0.22)]">
            <Sparkles className="h-5 w-5" />
          </div>
          <p className="mt-4 max-w-md text-[14px] leading-6 text-[#6B7280]">
            生成后将在这里展示 4 组账号人格方案
          </p>
        </div>
      </section>
    );
  }

  const accountCards = report.homepage.accountCards;
  const isPanelRegenerating = isGenerating;
  console.log("生成卡片数量:", accountCards.length);
  console.log("卡片内容:", accountCards);
  console.log(
    "🔥 render accountCards",
    JSON.stringify(accountCards, null, 2),
  );

  return (
    <section className="px-5 py-5 md:px-6 md:py-6">
      <div
        aria-live="polite"
        className={[
          "mb-1 h-5 text-[12px] leading-5 text-[#8A94A6] transition-opacity duration-150",
          isPanelRegenerating ? "opacity-100" : "opacity-0",
        ].join(" ")}
      >
        正在调整方案…
      </div>

      <div className="relative">
        <div
          aria-hidden="true"
          className={[
            "pointer-events-none absolute inset-0 z-10 rounded-2xl bg-white/25 backdrop-blur-[1px] transition-all duration-[180ms] ease-out",
            isPanelRegenerating ? "opacity-100" : "opacity-0",
          ].join(" ")}
        />
        <div
          className={[
            "transition-all duration-[180ms] ease-out",
            isPanelRegenerating ? "opacity-[0.86]" : "opacity-100",
          ].join(" ")}
        >
          <AccountInspirationSection
            accountCards={accountCards}
            onRefreshCards={onRefreshCards}
            isGenerating={isGenerating}
          />
        </div>
      </div>
    </section>
  );
}
