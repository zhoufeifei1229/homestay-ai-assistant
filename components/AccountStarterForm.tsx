import {
  accountIdentities,
  appearanceModes,
  contentStyles,
  mainDirections,
  targetUserOptions,
} from "@/lib/accountStarterRules";
import type {
  AccountIdentity,
  AccountStarterInput,
  AppearanceMode,
  ContentStyle,
  MainDirection,
} from "@/lib/types";
import { RotateCcw, Send, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";

type ConversationMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  planId?: string;
};

type PlanLink = {
  id: string;
  version: number;
  title: string;
};

type AccountStarterFormProps = {
  input: AccountStarterInput;
  mode: "initial" | "chat";
  hasGenerated?: boolean;
  conversation?: ConversationMessage[];
  plans?: PlanLink[];
  activePlan?: PlanLink | null;
  onChange: (input: AccountStarterInput) => void;
  onReset: () => void;
  onGenerate: (text?: string) => void | Promise<void>;
  onSendMessage?: (text: string) => void;
  onSelectPlan?: (plan: PlanLink) => void;
  isGenerating?: boolean;
};

type TagOption = {
  label: string;
  apply: (input: AccountStarterInput) => AccountStarterInput;
};

const maxLength = 500;

const coreTags: TagOption[] = [
  {
    label: "本地生活号",
    apply: (input) => ({ ...input, identity: "本地生活号" }),
  },
  {
    label: "真人出镜",
    apply: (input) => ({ ...input, appearanceMode: "真人体验" }),
  },
  {
    label: "攻略干货",
    apply: (input) => ({ ...input, contentStyle: "攻略干货" }),
  },
  {
    label: "情绪种草",
    apply: (input) => ({ ...input, contentStyle: "情绪种草" }),
  },
  {
    label: "简约文艺",
    apply: (input) => ({ ...input, contentStyle: "情绪种草" }),
  },
];

function buildComboText(input: AccountStarterInput) {
  return [
    input.identity,
    input.appearanceMode === "真人体验" ? "真人出镜" : input.appearanceMode,
    input.destination.trim(),
    input.mainDirection,
    ...input.targetUsers,
    input.contentStyle,
  ]
    .filter(Boolean)
    .join(" / ");
}

function tokenize(text: string) {
  return text
    .split(/[\n,，、/|#]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseComboText(text: string, currentInput: AccountStarterInput): AccountStarterInput {
  const tokens = tokenize(text);
  const nextInput: AccountStarterInput = { ...currentInput, targetUsers: [] };
  const destinationTokens: string[] = [];

  tokens.forEach((token) => {
    const normalizedToken = token === "真人出镜" ? "真人体验" : token;

    if (accountIdentities.includes(normalizedToken as AccountIdentity)) {
      nextInput.identity = normalizedToken as AccountIdentity;
      return;
    }

    if (appearanceModes.includes(normalizedToken as AppearanceMode)) {
      nextInput.appearanceMode = normalizedToken as AppearanceMode;
      return;
    }

    if (mainDirections.includes(normalizedToken as MainDirection)) {
      nextInput.mainDirection = normalizedToken as MainDirection;
      return;
    }

    if (contentStyles.includes(normalizedToken as ContentStyle)) {
      nextInput.contentStyle = normalizedToken as ContentStyle;
      return;
    }

    if (token === "简约文艺") {
      nextInput.contentStyle = "情绪种草";
      return;
    }

    if (targetUserOptions.includes(token)) {
      if (!nextInput.targetUsers.includes(token)) {
        nextInput.targetUsers.push(token);
      }
      return;
    }

    destinationTokens.push(token);
  });

  nextInput.destination = destinationTokens.join("、");
  return nextInput;
}

export default function AccountStarterForm({
  input,
  mode,
  hasGenerated = false,
  conversation = [],
  plans = [],
  activePlan,
  onChange,
  onReset,
  onGenerate,
  onSendMessage,
  onSelectPlan,
  isGenerating = false,
}: AccountStarterFormProps) {
  const [draftText, setDraftText] = useState(() =>
    mode === "initial" ? "" : buildComboText(input),
  );
  const [chatText, setChatText] = useState("");

  const selectedLabels = useMemo(() => tokenize(draftText), [draftText]);
  const planById = useMemo(() => {
    const nextPlanById = new Map<string, PlanLink>();
    plans.forEach((plan) => {
      nextPlanById.set(plan.id, plan);
    });
    return nextPlanById;
  }, [plans]);

  function syncDraft(text: string) {
    setDraftText(text);
    onChange(parseComboText(text, input));
  }

  function appendTag(tag: TagOption) {
    const selected = selectedLabels.includes(tag.label);
    const nextLabels = selected
      ? selectedLabels.filter((label) => label !== tag.label)
      : [...selectedLabels, tag.label];

    setDraftText(nextLabels.join(" / "));
    onChange(tag.apply(parseComboText(nextLabels.join(" / "), input)));
  }

  function clearInitial() {
    setDraftText("");
    onReset();
  }

  function sendChatMessage() {
    const text = chatText.trim();
    if (!text || !onSendMessage || isGenerating) return;

    onChange(parseComboText(text, input));
    onSendMessage(text);
    setChatText("");
  }

  async function submitDraft() {
    if (!canGenerate || isGenerating) return;

    await onGenerate(draftText);
    setDraftText("");
  }

  const canGenerate = draftText.trim().length > 0;
  const textareaPlaceholder = hasGenerated
    ? "继续输入调整要求，比如：昵称更真实一点 / 简介短一点 / 不要太文艺"
    : "选择标签或输入你的想法，快速生成账号方案";

  if (mode === "chat") {
    return (
      <section className="flex min-h-full flex-col bg-[#F8FAFD] p-4 md:p-5">
        <div className="flex min-h-0 flex-1 flex-col rounded-[24px] border border-[#E5EAF1] bg-white p-3.5 shadow-[0_18px_42px_rgba(30,35,41,0.08)]">
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
            {conversation.map((message) => (
              <div
                key={message.id}
                className={[
                  "max-w-[92%] rounded-2xl px-3.5 py-3 text-[14px] leading-6 shadow-[inset_0_0_0_1px_rgba(238,240,244,0.95)]",
                  message.role === "user"
                    ? "ml-auto bg-[#FFF4CC] text-[#1E2329]"
                    : "mr-auto bg-[#F8FAFD] text-[#1E2329]",
                ].join(" ")}
              >
                <div className="mb-1 text-[12px] font-medium text-[#8A94A6]">
                  {message.role === "user" ? "你" : "系统"}
                </div>
                <p>{message.content}</p>
                {message.planId ? (
                  <button
                    type="button"
                    onClick={() => {
                      const plan = planById.get(message.planId!);
                      if (plan) onSelectPlan?.(plan);
                    }}
                    disabled={isGenerating}
                    className={[
                      "mt-3 flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-[13px] font-semibold transition",
                      activePlan?.id === message.planId
                        ? "border-[#F6CD63] bg-[#FFF4CC] text-[#1E2329]"
                        : "border-[#E5EAF1] bg-white text-[#1E2329] hover:border-[#F0E7D0] hover:bg-[#FFFDF7]",
                    ].join(" ")}
                  >
                    <span>
                      👉 {planById.get(message.planId)?.title ?? "查看方案"}
                    </span>
                    <span className="text-[12px] text-[#6B7280]">
                      v{planById.get(message.planId)?.version ?? "-"}
                    </span>
                  </button>
                ) : null}
              </div>
            ))}
          </div>

          <div className="mt-4 border-t border-[#EEF0F4] pt-3">
            <textarea
              value={chatText}
              onChange={(event) => setChatText(event.target.value)}
              placeholder="继续输入新的定位、标签或想法"
              rows={3}
              className="min-h-[92px] w-full resize-none rounded-2xl border-0 bg-[#F8FAFD] px-3.5 py-3 text-[14px] leading-6 text-[#1E2329] outline-none transition placeholder:text-[#A0A7B2] focus:bg-white focus:shadow-[inset_0_0_0_1px_rgba(246,205,99,0.95),0_0_0_3px_rgba(246,205,99,0.18)]"
            />
            <div className="mt-3 grid grid-cols-[5.5rem_1fr] gap-3">
              <button
                type="button"
                onClick={onReset}
                disabled={isGenerating}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-[#D9E0EA] bg-white text-[13px] font-medium text-[#6B7280] transition hover:border-[#BFC9D8] hover:bg-[#F8FAFD] hover:text-[#1E2329] focus:outline-none focus:ring-4 focus:ring-[#EEF3FA]"
              >
                <RotateCcw className="h-4 w-4" />
                重置
              </button>
              <button
                type="button"
                disabled={isGenerating || !chatText.trim()}
                onClick={sendChatMessage}
                className={[
                  "inline-flex h-11 items-center justify-center gap-2 rounded-2xl px-4 text-[14px] font-semibold transition focus:outline-none",
                  isGenerating || !chatText.trim()
                    ? "cursor-not-allowed bg-[#D9E0EA] text-[#8A94A6] shadow-none"
                    : "bg-[#F6CD63] text-[#1E2329] shadow-[0_14px_30px_rgba(246,205,99,0.24)] hover:bg-[#F8D77C] focus:ring-4 focus:ring-[#F6CD63]/30",
                ].join(" ")}
              >
                <Send className="h-4 w-4" />
                {isGenerating ? "正在生成" : "发送"}
              </button>
            </div>
            {isGenerating ? (
              <p className="mt-2 text-center text-[12px] leading-5 text-[#8A94A6]">
                正在生成，请稍等
              </p>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="flex min-h-full flex-col p-5 md:p-6">
      {/* 修改：入口对话框上方不再显示黄色已选标签，只保留可编辑大文本框。 */}
      <div className="rounded-[26px] border border-[#E5EAF1] bg-white/95 p-3.5 shadow-[0_22px_54px_rgba(30,35,41,0.10),inset_0_1px_0_rgba(255,255,255,0.85)] transition duration-200 focus-within:border-[#F6CD63] focus-within:shadow-[0_24px_60px_rgba(30,35,41,0.11),0_0_0_4px_rgba(246,205,99,0.18),inset_0_1px_0_rgba(255,255,255,0.9)]">
        <textarea
          value={draftText}
          onChange={(event) => syncDraft(event.target.value)}
          placeholder={textareaPlaceholder}
          maxLength={maxLength}
          rows={4}
          className="h-32 w-full resize-none rounded-[22px] border-0 bg-[#F8FAFD] px-4 py-3.5 text-[15px] leading-7 text-[#1E2329] outline-none shadow-[inset_0_0_0_1px_rgba(238,240,244,0.95),inset_0_8px_20px_rgba(30,35,41,0.025)] transition duration-200 placeholder:text-[#A0A7B2] focus:bg-white"
        />
        <div className="mt-2 text-right text-[12px] leading-none text-[#A0A7B2]">
          {draftText.length}/{maxLength}
        </div>
      </div>

      {/* 修改：入口标签池只保留五个核心标签。 */}
      <div className="mt-4 flex flex-wrap gap-2.5">
        {coreTags.map((tag) => {
          const selected = selectedLabels.includes(tag.label);

          return (
            <button
              key={tag.label}
              type="button"
              disabled={isGenerating}
              onClick={() => appendTag(tag)}
              className={[
                "rounded-full border px-3.5 py-2 text-[13px] font-medium leading-5 transition duration-200 active:scale-[0.97]",
                "focus:outline-none focus:ring-2 focus:ring-[#F6CD63]/35",
                selected
                  ? "scale-[1.02] border-[#F6CD63] bg-[#FFF4CC] text-[#1E2329] shadow-[0_9px_20px_rgba(246,205,99,0.18)]"
                  : "border-[#E5EAF1] bg-[#EEF3FA]/85 text-[#6B7280] hover:border-[#C8D3E2] hover:bg-white hover:text-[#1E2329]",
              ].join(" ")}
            >
              {tag.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid grid-cols-[6.5rem_1fr] gap-3">
        <button
          type="button"
          onClick={clearInitial}
          disabled={isGenerating}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#D9E0EA] bg-white text-[13px] font-medium text-[#6B7280] transition duration-200 hover:border-[#BFC9D8] hover:bg-[#F8FAFD] hover:text-[#1E2329] active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-[#EEF3FA]"
        >
          <RotateCcw className="h-4 w-4" />
          清空
        </button>
        <button
          type="button"
          disabled={!canGenerate || isGenerating}
          onClick={() => {
            void submitDraft();
          }}
          className={[
            "group relative inline-flex h-12 items-center justify-center gap-2 overflow-hidden rounded-2xl px-5 text-[14px] font-semibold transition duration-200 focus:outline-none",
            canGenerate && !isGenerating
              ? "bg-gradient-to-r from-[#F6CD63] to-[#F8D77C] text-[#1E2329] shadow-[0_16px_34px_rgba(246,205,99,0.32)] hover:shadow-[0_18px_38px_rgba(246,205,99,0.38)] active:scale-[0.99] focus:ring-4 focus:ring-[#F6CD63]/30"
              : "cursor-not-allowed bg-[#D9E0EA] text-[#8A94A6] shadow-none",
          ].join(" ")}
        >
          <span
            className={[
              "absolute inset-0 -translate-x-full bg-white/25 transition-transform duration-500",
              canGenerate && !isGenerating ? "group-hover:translate-x-full" : "",
            ].join(" ")}
          />
          <Sparkles className="relative h-4 w-4" />
          <span className="relative">{isGenerating ? "正在生成" : "生成账号方案"}</span>
        </button>
      </div>
      {isGenerating ? (
        <p className="mt-3 text-center text-[13px] leading-5 text-[#8A94A6]">
          正在生成账号方案，请不要重复点击
        </p>
      ) : null}
    </section>
  );
}
