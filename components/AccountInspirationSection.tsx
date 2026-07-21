"use client";

import { Check, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { AccountStarterReport } from "@/lib/types";

type AccountCard = AccountStarterReport["homepage"]["accountCards"][number];

type AccountInspirationSectionProps = {
  accountCards: AccountCard[];
  onRefreshCards?: () => void | Promise<void>;
  isGenerating?: boolean;
};

async function safeCopy(text: string) {
  try {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

const introIcons = ["📝", "🏡", "🌟", "✨"];

function formatAccountCardClipboard(card: AccountCard, cardIndex: number) {
  return [
    card.nickname,
    "",
    ...card.description.map(
      (line, lineIndex) => `${introIcons[(cardIndex + lineIndex) % introIcons.length]}${line}`,
    ),
  ].join("\n");
}

export default function AccountInspirationSection({
  accountCards,
  onRefreshCards,
  isGenerating = false,
}: AccountInspirationSectionProps) {
  const [isRefreshingCards, setIsRefreshingCards] = useState(false);
  const [selectedAccountCardIndex, setSelectedAccountCardIndex] = useState<number | null>(null);
  const [copiedAccountCardIndex, setCopiedAccountCardIndex] = useState<number | null>(null);
  const reminderTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (reminderTimerRef.current) {
      window.clearTimeout(reminderTimerRef.current);
      reminderTimerRef.current = null;
    }
    setSelectedAccountCardIndex(null);
    setCopiedAccountCardIndex(null);
  }, [accountCards]);

  useEffect(() => () => {
    if (reminderTimerRef.current) {
      window.clearTimeout(reminderTimerRef.current);
    }
  }, []);

  async function handleUseAccountCard(index: number) {
    const accountCard = accountCards[index];
    if (!accountCard) return;

    setSelectedAccountCardIndex(index);

    if (reminderTimerRef.current) {
      window.clearTimeout(reminderTimerRef.current);
    }

    const copied = await safeCopy(formatAccountCardClipboard(accountCard, index));
    if (copied) {
      setCopiedAccountCardIndex(index);
    }

    reminderTimerRef.current = window.setTimeout(() => {
      reminderTimerRef.current = null;
    }, 380);
  }

  async function handleRefreshAccountCards(event?: React.MouseEvent<HTMLButtonElement>) {
    event?.stopPropagation();
    if (isGenerating || isRefreshingCards) return;
    console.log("🔥 点击换一批按钮");
    setIsRefreshingCards(true);
    try {
      await onRefreshCards?.();
    } finally {
      setIsRefreshingCards(false);
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 border-b border-[#EEF0F4] pb-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 className="text-[24px] font-semibold leading-tight tracking-[-0.01em] text-[#1E2329]">
            账号人格方案
          </h2>
          <p className="mt-2 text-[14px] leading-6 text-[#6B7280]">
            根据你的输入生成 4 组昵称和简介方向。
          </p>
        </div>
          {/* 换一批按钮位置：只保留在卡片组右上角，同时刷新当前卡片组。 */}
          <button
            type="button"
            disabled={isGenerating || isRefreshingCards}
            onClick={handleRefreshAccountCards}
            className={[
              "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--color-line)] px-3 text-[13px] font-medium transition focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/25",
              isGenerating || isRefreshingCards
                ? "cursor-not-allowed bg-[#D9E0EA] text-[#8A94A6] shadow-none"
                : "bg-[#FFF4CC] text-[#1E2329] shadow-[0_8px_18px_rgba(246,205,99,0.16)] hover:bg-[#F8D77C] hover:shadow-[0_12px_24px_rgba(246,205,99,0.22)]",
            ].join(" ")}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {isRefreshingCards ? "正在换一组..." : "换一批"}
          </button>
        </div>
        {/* 卡片部分：四张账号方案形成稳定 2x2 布局，强化选择引导。 */}
        <div className="relative">
          <div
            aria-hidden="true"
            className={[
              "pointer-events-none absolute inset-0 z-10 rounded-2xl bg-white/30 backdrop-blur-[1px] transition-all duration-[180ms] ease-out",
              isRefreshingCards ? "opacity-100" : "opacity-0",
            ].join(" ")}
          />
          <div
            className={[
              "grid gap-6 transition-all duration-[180ms] ease-out md:grid-cols-2",
              isRefreshingCards ? "opacity-[0.78]" : "opacity-100",
            ].join(" ")}
          >
            {accountCards.map((card, index) => {
              const isCopiedAccountCard = copiedAccountCardIndex === index;
              const isActiveAccountCard = selectedAccountCardIndex === index;

              return (
                <article
                  key={card.id}
                  className={[
                    "group flex flex-col rounded-2xl border px-4 py-3.5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition duration-200 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-[0_8px_18px_rgba(30,35,41,0.07)]",
                    isActiveAccountCard
                      ? "border-[#E8D9AC] bg-[#FFFDF8] shadow-[0_7px_18px_rgba(30,35,41,0.06)]"
                      : "border-[#E5E5E5] bg-white",
                  ].join(" ")}
                >
                  {/* 头像：无文字圆形示意图，仅保留轻微灰色描边。 */}
                  <div className="flex flex-1 flex-col items-center">
                    <div
                      aria-hidden="true"
                      className="h-12 w-12 rounded-full border border-[#E0E0E0] bg-[#F2F2F2] transition group-hover:scale-[1.03]"
                    />

                    {/* 昵称：纯文字标题，作为卡片第一信息层级。 */}
                    <h5 className="mt-3 text-center text-[17px] font-semibold leading-6 text-[#222222]">
                      {card.nickname}
                    </h5>

                    {/* 简介：固定三条信息点，单行省略，提升扫读效率。 */}
                    <div className="mt-2.5 w-full space-y-2 rounded-xl border border-[#F0F0F0] bg-[#FAFAFA] px-3 py-2.5 text-left">
                      {card.description.map((line, lineIndex) => (
                        <p
                          key={`${card.nickname}-${line}`}
                          className="flex min-w-0 items-center gap-2 text-[12px] leading-[1.3] text-[#6B7280]"
                        >
                          <span className="shrink-0 text-[12px]">
                            {introIcons[(index + lineIndex) % introIcons.length]}
                          </span>
                          <span className="min-w-0 truncate whitespace-nowrap">{line}</span>
                        </p>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleUseAccountCard(index)}
                    className={[
                      "mt-3 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border px-3 text-[13px] font-semibold shadow-[0_4px_10px_rgba(30,35,41,0.04)] transition focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/20",
                      isActiveAccountCard
                        ? "border-[#E8D9AC] bg-[#FFF9EA] text-[#1E2329]"
                        : "border-transparent bg-[#FFF7E6] text-[#333333] hover:border-[#F0E7D0] hover:bg-[#FFF0CC]",
                    ].join(" ")}
                  >
                    {isCopiedAccountCard ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : null}
                    {isCopiedAccountCard ? "已复制到剪贴板" : "使用这套方案"}
                  </button>
                </article>
              );
            })}
          </div>
      </div>
    </div>
  );
}
