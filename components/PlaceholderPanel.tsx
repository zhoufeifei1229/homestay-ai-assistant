"use client";

type PlaceholderPanelProps = {
  title: string;
  subtitle: string;
};

export default function PlaceholderPanel({ title, subtitle }: PlaceholderPanelProps) {
  return (
    <section className="w-full max-w-[1120px]">
      <div className="mb-5">
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.01em] text-[#1E2329] md:text-[34px]">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-[14px] leading-6 text-[#6B7280] md:text-[15px]">
          {subtitle}
        </p>
      </div>

      <div className="rounded-[28px] bg-white p-5 shadow-[0_20px_60px_rgba(30,35,41,0.08)] md:p-6">
        <div className="rounded-[24px] border border-[#E5EAF1] bg-[#F8FAFD] px-5 py-8 text-center">
          <p className="text-[14px] font-semibold leading-6 text-[#1E2329]">该功能将在下一阶段开放。</p>
        </div>
      </div>
    </section>
  );
}
