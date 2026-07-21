"use client";

import type { AccountStarterInput, AccountStarterReport } from "@/lib/types";

export type AccountHistoryRecord = {
  id: string;
  createdAt: number;
  input: string;
  tags: string[];
  cards: AccountStarterReport["homepage"]["accountCards"];
  title: string;
  version: number;
  report: AccountStarterReport;
  formInput: AccountStarterInput;
  params?: {
    style?: string;
    tone?: string;
    _refreshKey?: number;
  };
  personaContext?: string;
  personaState?: unknown;
  personaSemanticState?: unknown;
  userFeedback?: string;
};

type HistoryDrawerProps = {
  open: boolean;
  records: AccountHistoryRecord[];
  currentRecordId: string | null;
  onSelectRecord: (record: AccountHistoryRecord) => void;
  onClose: () => void;
};

function formatHistoryTime(createdAt: number) {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const dayLabel = day === today ? "今天" : day === today - 24 * 60 * 60 * 1000 ? "昨天" : `${date.getMonth() + 1}/${date.getDate()}`;
  const time = date.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return `${dayLabel} ${time}`;
}

export default function HistoryDrawer({
  open,
  records,
  currentRecordId,
  onSelectRecord,
  onClose,
}: HistoryDrawerProps) {
  return (
    <aside
      aria-hidden={!open}
      className={[
        "fixed bottom-0 right-0 top-0 z-40 flex w-[340px] max-w-[88vw] flex-col border-l border-[#E5EAF1] bg-white shadow-[0_24px_80px_rgba(30,35,41,0.16)] transition-transform duration-200 ease-out",
        open ? "translate-x-0" : "translate-x-full",
      ].join(" ")}
    >
      <div className="border-b border-[#EEF0F4] px-5 py-5">
        <h2 className="text-[20px] font-semibold leading-tight text-[#1E2329]">历史方案</h2>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {records.length === 0 ? (
          <div className="rounded-2xl bg-[#F8FAFD] px-4 py-5 text-center">
            <p className="text-[14px] font-semibold leading-6 text-[#1E2329]">暂无历史方案</p>
            <p className="mt-1 text-[13px] leading-5 text-[#8A94A6]">
              生成账号方案后，会自动保存在这里。
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {records.map((record) => {
              const active = record.id === currentRecordId;

              return (
                <button
                  key={record.id}
                  type="button"
                  onClick={() => onSelectRecord(record)}
                  className={[
                    "w-full rounded-2xl border px-4 py-3 text-left transition focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/20",
                    active
                      ? "border-[#F6CD63] bg-[#FFFDF7] shadow-[0_10px_24px_rgba(246,205,99,0.14)]"
                      : "border-[#E5EAF1] bg-white hover:border-[#D9E0EA] hover:bg-[#F8FAFD]",
                  ].join(" ")}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold leading-5 text-[#1E2329]">
                        {record.title} v{record.version}
                      </p>
                      <p className="mt-1 text-[12px] leading-5 text-[#8A94A6]">
                        {formatHistoryTime(record.createdAt)}
                      </p>
                    </div>
                    {active ? (
                      <span className="shrink-0 rounded-full bg-[#FFF4CC] px-2 py-1 text-[12px] font-medium leading-none text-[#1E2329]">
                        当前查看
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="border-t border-[#EEF0F4] p-4">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-11 w-full items-center justify-center rounded-2xl border border-[#D9E0EA] bg-white text-[14px] font-semibold text-[#1E2329] transition hover:border-[#BFC9D8] hover:bg-[#F8FAFD] focus:outline-none focus:ring-4 focus:ring-[#EEF3FA]"
        >
          收起历史方案
        </button>
      </div>
    </aside>
  );
}
