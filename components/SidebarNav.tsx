"use client";

export type WorkspaceTab =
  | "content-planning"
  | "account-starter"
  | "material-library";

type SidebarNavProps = {
  activeTab: WorkspaceTab;
  onChange: (tab: WorkspaceTab) => void;
};

const navItems: Array<{ id: WorkspaceTab; label: string }> = [
  { id: "content-planning", label: "内容规划" },
  { id: "account-starter", label: "账号起号" },
  { id: "material-library", label: "素材库" },
];

export default function SidebarNav({ activeTab, onChange }: SidebarNavProps) {
  return (
    <aside className="w-full shrink-0 border-b border-[#E5EAF0] bg-white/90 px-4 py-4 md:sticky md:top-0 md:h-screen md:w-[232px] md:border-b-0 md:border-r md:px-5 md:py-7">
      <div>
        <p className="text-[16px] font-bold leading-6 text-[#1E2329]">
          民宿<span className="mx-1 text-[#D3A825]">冷启动</span>助手
        </p>
        <p className="mt-1.5 text-[12px] leading-5 text-[#8A94A6]">旅游 / 民宿内容工作台</p>
      </div>

      <div className="my-5 h-px w-24 bg-[#E8DFAF]" />

      <nav className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible">
        {navItems.map((item) => {
          const active = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              className={[
                "inline-flex h-11 shrink-0 items-center rounded-[14px] border px-4 text-[14px] font-medium transition focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15 md:w-full",
                active
                  ? "border-[#EAD37D] bg-[#FFF4CC] text-[#1E2329]"
                  : "border-transparent bg-transparent text-[#6B7280] hover:bg-[#F8FAFD] hover:text-[#1E2329]",
              ].join(" ")}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
