"use client";

import { Check, ChevronDown, Copy } from "lucide-react";
import { useState } from "react";

type ResultCardProps = {
  title: string;
  copyText?: string;
  stepHint?: string;
  summary?: string;
  open?: boolean;
  onToggle?: () => void;
  children: React.ReactNode;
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

export default function ResultCard({
  title,
  copyText,
  stepHint,
  summary,
  open = true,
  onToggle,
  children,
}: ResultCardProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    if (!copyText) return;
    await safeCopy(copyText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1300);
  }

  function handleToggle() {
    onToggle?.();
  }

  return (
    <section className="border-t border-[#EEF0F4] py-8 first:border-t-0 first:pt-0">
      <div
        role={onToggle ? "button" : undefined}
        tabIndex={onToggle ? 0 : undefined}
        onClick={handleToggle}
        onKeyDown={(event) => {
          if (!onToggle) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            handleToggle();
          }
        }}
        className={[
          "mb-4 flex items-start justify-between gap-3 rounded-2xl transition",
          onToggle ? "cursor-pointer hover:bg-[#F8FAFD]" : "",
        ].join(" ")}
      >
        <div className="min-w-0 py-1">
          <h3 className="text-[17px] font-semibold leading-tight text-[#1E2329]">{title}</h3>
          {stepHint ? (
            <p className="mt-2 text-[13px] font-medium leading-5 text-[#6B7280]">{stepHint}</p>
          ) : null}
          {summary ? (
            <p className="mt-1 text-[13px] leading-5 text-[#A0A7B2]">说明：{summary}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2 py-0.5">
          {copyText ? (
            <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#6B7280] transition hover:bg-white hover:text-[#1E2329]"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "已复制" : "复制"}
            </button>
          ) : null}
          {onToggle ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                handleToggle();
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] transition hover:bg-white hover:text-[#1E2329] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/20"
              aria-label={open ? "收起模块" : "展开模块"}
            >
              <ChevronDown
                className={[
                  "h-4 w-4 transition-transform duration-200",
                  open ? "rotate-180" : "rotate-0",
                ].join(" ")}
              />
            </button>
          ) : null}
        </div>
      </div>
      {open ? <div className="transition duration-200">{children}</div> : null}
    </section>
  );
}
