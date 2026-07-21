"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import AccountStarterForm from "@/components/AccountStarterForm";
import ContentPlanningPanel from "@/components/ContentPlanningPanel";
import HistoryDrawer, { type AccountHistoryRecord } from "@/components/HistoryDrawer";
import ResultPanel from "@/components/ResultPanel";
import SidebarNav, { type WorkspaceTab } from "@/components/SidebarNav";
import { generateAccountStarterReport } from "@/lib/generateAccountStarterReport";
import type { AccountStarterInput, AccountStarterReport } from "@/lib/types";
import {
  formatPersonaStateForContext,
  normalizePersonaState,
  type PersonaState,
} from "@/lib/personaState";
import {
  buildInitialPersonaSemanticState,
  normalizePersonaSemanticState,
  type PersonaSemanticState,
} from "@/lib/personaSemanticState";

type ConversationMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  planId?: string;
};

type PlanVersion = {
  id: string;
  version: number;
  title: string;
  content: AccountStarterReport;
  input: AccountStarterInput;
  params: StructuredParams;
  personaContext: string;
  personaState: PersonaState;
  personaSemanticState: PersonaSemanticState;
  createdAt: number;
  userFeedback: string;
};

type StructuredParams = {
  style: "测评" | "避坑" | "推荐" | "记录";
  tone: "真实" | "网感" | "文艺" | "理性";
  _refreshKey?: number;
};

type GeneratedAccountCopy = {
  style: StructuredParams["style"];
  nickname: string;
  description: string[];
  personaState?: PersonaState;
  personaSemanticState?: PersonaSemanticState;
};

type MaterialLibraryItem = {
  id: string;
  createdAt: string;
  signalTitle: string;
  signalLabel: string;
  signalMode: "auto" | "manual";
  directionTitle: string;
  directionType?: string;
  propertyInput: string;
  selectedTags: string[];
  extraNote: string;
  postTitle: string;
  postBody: string;
  postLocation: string;
  postTags: string[];
  source?: string;
};

const MATERIALS_PER_PAGE = 12;

type HistoryItem = {
  style: StructuredParams["style"];
  nickname: string;
  description: string[];
};

type LifeContext = {
  identity: string;
  lifestyle: string;
  concern: string;
  habit: string;
};

type PersonArchetype = {
  id: string;
  vibe: string;
  speaking: string;
  naming: string;
  emotionalState: string;
};

type AccountArchetype = {
  id: string;
  name: string;
  identity: string;
  lifestyle: string;
  concern: string;
  habit: string;
  purpose: string;
  seedHint: string;
};

type NicknameGroup = {
  name: string;
  guide: string;
  examples: string[];
  fallbacks: string[];
};

type PersonaWorldId =
  | "student"
  | "officeWorker"
  | "straightMale"
  | "countyYouth"
  | "lazyHomebody"
  | "foodie"
  | "citywalker"
  | "abstractInternet"
  | "sociallyTired";

type PersonaWorld = {
  id: PersonaWorldId;
  label: string;
  scenes: string[];
  behaviors: string[];
  concerns: string[];
  language: string[];
  fragments: string[];
  archetypeIds: string[];
};

type PersonaExpressionProfileId =
  | "aesthetic"
  | "straightMale"
  | "abstractInternet"
  | "student"
  | "officeWorker"
  | "countyLife"
  | "lazyHomebody"
  | "sharp"
  | "default";

type PersonaExpressionProfile = {
  id: PersonaExpressionProfileId;
  sentenceFeeling: string[];
  nicknameFeeling: string[];
  focusPreference: string[];
  worldIds: PersonaWorldId[];
  archetypeIds: string[];
};

type LanguageStyleProfile = {
  sentenceLength: "short" | "medium" | "broken";
  emotion?: "direct" | "restrained" | "quiet" | "low";
  internetFeeling?: "low" | "medium" | "high" | "very-high";
  evaluationFeeling?: "low" | "medium" | "high";
  functionalFeeling?: "medium" | "high";
  metaphor?: "very-low" | "low" | "medium";
  observationFeeling?: "medium" | "high";
  rhythm?: "normal" | "slow";
  randomness?: "medium" | "high";
  memeFeeling?: "low" | "medium";
  talkativeness?: "low" | "medium" | "high";
};

type TopicBiasProfile = {
  prefers: string[];
};

type CardPersonaOffset = {
  label: string;
  expression: string[];
};

type SpeakingModeId =
  | "coldHumor"
  | "lowBattery"
  | "internetNative"
  | "brokenThought"
  | "softObserver"
  | "deadpan";

type SpeakingMode = {
  nicknameTraits: string[];
  descriptionTraits: string[];
};

type ExpressionEnergy = "low" | "medium" | "high";

type AccountCard = {
  id: string;
  styleLabel: string;
  nickname: string;
  hook: string;
  description: string[];
};

type AccountCopyRequestMode = "generate" | "refine" | "refresh";

type ParsedIntent = {
  intent: "generate" | "refine" | "refresh";
  params: Partial<StructuredParams>;
};

const initialInput: AccountStarterInput = {
  identity: "本地生活号",
  appearanceMode: "现场实拍",
  destination: "",
  mainDirection: "民宿推荐",
  targetUsers: [],
  contentStyle: "攻略干货",
};

export default function Home() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("content-planning");
  const [input, setInput] = useState<AccountStarterInput>(initialInput);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [conversation, setConversation] = useState<ConversationMessage[]>([]);
  const [plans, setPlans] = useState<PlanVersion[]>([]);
  const [activePlan, setActivePlan] = useState<PlanVersion | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [historyRecords, setHistoryRecords] = useState<AccountHistoryRecord[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [currentHistoryRecordId, setCurrentHistoryRecordId] = useState<string | null>(null);
  const [pendingRewriteMaterial, setPendingRewriteMaterial] = useState<MaterialLibraryItem | null>(null);
  const isGeneratingRef = useRef(false);
  const generationHistoryRef = useRef<HistoryItem[]>([]);

  console.log("🔥 当前渲染plan:", activePlan?.id ?? null);

  useEffect(() => {
    console.log(
      "🔥 activePlan changed",
      JSON.stringify(
        activePlan?.content.homepage.accountCards,
        null,
        2,
      ),
    );
  }, [activePlan]);

  useEffect(() => {
    setHistoryRecords(readHistoryRecords());
  }, []);

  function handleInputChange(nextInput: AccountStarterInput) {
    setInput(nextInput);
  }

  function handleReset() {
    setInput(initialInput);
    setConversation([]);
    setPlans([]);
    setActivePlan(null);
    setHasGenerated(false);
    setIsGenerating(false);
    setGenerationError(null);
    setCurrentHistoryRecordId(null);
    isGeneratingRef.current = false;
    generationHistoryRef.current = [];
  }

  async function handleGenerate(text?: string) {
    const messageText = text?.trim();
    if (hasGenerated) {
      if (!messageText) return;
      await handleUserInput(messageText);
      return;
    }

    await handleUserInput(messageText || "生成一版账号起号方案", { initial: true });
  }

  async function handleSendMessage(text: string) {
    const messageText = text.trim();
    if (!messageText) return;
    await handleUserInput(messageText);
  }

  async function handleRefreshCards() {
    console.log("🔥 handleRefreshCards");
    await handleUserInput("换一批", { intent: "refresh", source: "system" });
  }

  function handleSelectPlan(planLink: { id: string }) {
    for (const plan of plans) {
      if (plan.id === planLink.id) {
        setActivePlan(plan);
        setCurrentHistoryRecordId(null);
        return;
      }
    }
  }

  function saveHistoryRecord(record: AccountHistoryRecord) {
    setCurrentHistoryRecordId(record.id);
    setHistoryRecords((currentRecords) => {
      const nextRecord = {
        ...record,
        version: currentRecords.length + 1,
      };
      const nextRecords = [
        nextRecord,
        ...currentRecords.filter((item) => item.id !== nextRecord.id),
      ].slice(0, 10);

      writeHistoryRecords(nextRecords);
      return nextRecords;
    });
  }

  function handleSelectHistoryRecord(record: AccountHistoryRecord) {
    const historyPlan = createPlanFromHistoryRecord(record);

    setActivePlan(historyPlan);
    setInput(historyPlan.input);
    setHasGenerated(true);
    setCurrentHistoryRecordId(record.id);
  }

  async function handleUserInput(
    messageText: string,
    options: {
      initial?: boolean;
      intent?: ParsedIntent["intent"];
      source?: "user" | "system";
    } = {},
  ) {
    if (isGeneratingRef.current) return;

    isGeneratingRef.current = true;
    setIsGenerating(true);
    setGenerationError(null);

    try {
      const previousPlan = activePlan;
      const previousInput = previousPlan?.input ?? input;
      const previousParams = previousPlan?.params ?? defaultParams;
      const previousPersonaState = previousPlan?.personaState;
      const previousPersonaSemanticState = previousPlan?.personaSemanticState;
      console.log("INPUT:", messageText);
      const parsed = options.intent
        ? { intent: options.intent, params: {} }
        : await parseUserIntent(messageText);
      console.log("PARSED:", parsed);

      const mergedParams =
        parsed.intent === "generate"
          ? mergeParams(defaultParams, parsed.params)
        : parsed.intent === "refresh"
            ? { ...previousParams, _refreshKey: Date.now() }
            : mergeParams(previousParams, parsed.params);
      const nextParams = mergedParams;
      console.log("MERGED:", nextParams);

      const requestMode: AccountCopyRequestMode = options.initial
        ? "generate"
        : parsed.intent === "refresh"
          ? "refresh"
          : parsed.intent === "generate"
            ? "generate"
            : "refine";
      const inheritedPersonaState = previousPersonaState;
      const inheritedPersonaSemanticState = previousPersonaSemanticState
        ?? buildInitialPersonaSemanticState(nextParams.tone);
      const requestPersonaContext = buildPersonaContext({
        previousContext: previousPlan?.personaContext,
        messageText,
        mode: requestMode,
        input: previousInput,
        personaState: inheritedPersonaState,
      });
      const previousCards = previousPlan?.content.homepage.accountCards ?? [];
      const generatedCards = await generateAccountCardSet(nextParams, {
        mode: requestMode,
        personaContext: requestPersonaContext,
        input: previousInput,
        personaState: inheritedPersonaState,
        personaSemanticState: inheritedPersonaSemanticState,
        userRequirement: requestMode === "refine" ? messageText : undefined,
        currentCards: requestMode === "refine" ? previousCards : undefined,
        generationHistory: generationHistoryRef.current,
      });
      const accountCards = generatedCards.accountCards;
      const personaState = generatedCards.personaState;
      const personaSemanticState = generatedCards.personaSemanticState;
      const personaContext = buildPersonaContext({
        previousContext: previousPlan?.personaContext,
        messageText,
        mode: requestMode,
        input: previousInput,
        personaState,
      });
      generationHistoryRef.current = updateGenerationHistory(generationHistoryRef.current, accountCards);
      const generatedPlan = generatePlan(nextParams, previousInput, messageText, accountCards, personaContext);
      const nextVersion = options.initial ? 1 : plans.length + 1;
      const nextPlan = createPlanVersion({
        version: nextVersion,
        input: generatedPlan.input,
        params: nextParams,
        content: generatedPlan.content,
        personaContext,
        personaState,
        personaSemanticState,
        userFeedback: messageText,
      });
      const shouldReplaceCurrentPlan = requestMode === "refresh" && options.source === "system" && Boolean(previousPlan);
      const displayPlan = shouldReplaceCurrentPlan && previousPlan
        ? {
            ...nextPlan,
            id: previousPlan.id,
            version: previousPlan.version,
            title: previousPlan.title,
            createdAt: previousPlan.createdAt,
            userFeedback: previousPlan.userFeedback,
          }
        : nextPlan;
      console.log("PLAN:", nextPlan);

      setHasGenerated(true);
      setInput(generatedPlan.input);
      setPlans((currentPlans) => {
        if (options.initial) return [displayPlan];
        if (shouldReplaceCurrentPlan && previousPlan) {
          return currentPlans.map((plan) => (plan.id === previousPlan.id ? displayPlan : plan));
        }
        return [...currentPlans, displayPlan];
      });
      console.log(
        "🔥 nextPlan cards",
        JSON.stringify(
          displayPlan.content.homepage.accountCards,
          null,
          2,
        ),
      );
      setActivePlan(displayPlan);
      if (options.source !== "system" && messageText.trim()) {
        saveHistoryRecord(createHistoryRecord(displayPlan, messageText));
      }

      if (options.source !== "system") {
        setConversation((messages) => [
          ...(options.initial ? [] : messages),
          {
            id: createId("msg_user"),
            role: "user",
            content: messageText,
          },
          {
            id: createId("msg_assistant"),
            role: "assistant",
            content: createAssistantReply(parsed.intent),
            planId: displayPlan.id,
          },
        ]);
      }
    } catch (error) {
      const errorMessage = "模型调用失败，请检查 Doubao 订阅状态或 API 配置";
      console.error("生成失败:", error);
      setGenerationError(errorMessage);

      if (options.source !== "system") {
        setConversation((messages) => [
          ...(options.initial ? [] : messages),
          {
            id: createId("msg_user"),
            role: "user",
            content: messageText,
          },
          {
            id: createId("msg_assistant"),
            role: "assistant",
            content: errorMessage,
          },
        ]);
      }
    } finally {
      isGeneratingRef.current = false;
      setIsGenerating(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#EEF3FA] text-[#1E2329]">
      <div className="flex min-h-screen flex-col md:flex-row">
        <SidebarNav activeTab={activeTab} onChange={setActiveTab} />

        <div className="flex min-w-0 flex-1 flex-col items-center px-5 py-8 sm:px-8 lg:px-12 xl:px-14">
          {activeTab === "content-planning" ? (
            <ContentPlanningPanel
              rewriteMaterial={pendingRewriteMaterial}
              onRewriteMaterialConsumed={() => setPendingRewriteMaterial(null)}
            />
          ) : null}

          {activeTab === "account-starter" ? (
            <>
              <section className="relative flex w-full shrink-0 items-start justify-center overflow-hidden pb-4">
                <div className="pointer-events-none absolute left-[9%] top-[9%] h-24 w-24 rounded-full bg-[#FFF4CC]/45 blur-3xl" />
                <div className="pointer-events-none absolute right-[10%] top-[15%] h-20 w-32 -rotate-12 rounded-full bg-white/70 blur-2xl" />
                <div className="pointer-events-none absolute left-[18%] top-[26%] h-px w-36 rotate-[-10deg] bg-[#E5EAF1]/80" />

                <div className="relative w-full max-w-[1120px]">
                  <div className="mb-5">
                    <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.01em] text-[#1E2329] md:text-[34px]">
                      账号起号
                    </h1>
                    <p className="mt-2 max-w-2xl text-[14px] leading-6 text-[#6B7280] md:text-[15px]">
                      生成昵称、简介和账号人格方向，快速搭建新账号基础包装。
                    </p>
                  </div>

                  <div className="w-full overflow-hidden rounded-[28px] bg-white shadow-[0_20px_60px_rgba(30,35,41,0.08)]">
                    <div className="flex justify-end px-5 pt-5 md:px-6 md:pt-6">
                      <button
                        type="button"
                        onClick={() => setIsHistoryOpen(true)}
                        className="inline-flex h-9 items-center justify-center rounded-xl border border-[#D9E0EA] bg-white px-3.5 text-[13px] font-medium text-[#6B7280] transition hover:border-[#BFC9D8] hover:bg-[#F8FAFD] hover:text-[#1E2329] focus:outline-none focus:ring-4 focus:ring-[#EEF3FA]"
                      >
                        历史方案
                      </button>
                    </div>

                    <AccountStarterForm
                      input={input}
                      mode="initial"
                      hasGenerated={hasGenerated}
                      onChange={handleInputChange}
                      onReset={handleReset}
                      onGenerate={handleGenerate}
                      isGenerating={isGenerating}
                    />

                    <div className="mx-5 border-t border-[#EEF0F4] md:mx-6" />

                    <ResultPanel
                      report={activePlan?.content ?? null}
                      onRefreshCards={handleRefreshCards}
                      isGenerating={isGenerating}
                    />
                  </div>
                </div>
              </section>

              {generationError ? (
                <div className="mb-3 w-full max-w-[1120px] rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {generationError}
                </div>
              ) : null}
            </>
          ) : null}

          {activeTab === "material-library" ? (
            <MaterialLibraryPanel
              onGoContentPlanning={() => setActiveTab("content-planning")}
              onRewriteMaterial={(item) => {
                setPendingRewriteMaterial(item);
                setActiveTab("content-planning");
              }}
            />
          ) : null}
        </div>
      </div>
      <HistoryDrawer
        open={isHistoryOpen}
        records={historyRecords}
        currentRecordId={currentHistoryRecordId}
        onSelectRecord={handleSelectHistoryRecord}
        onClose={() => setIsHistoryOpen(false)}
      />
    </main>
  );
}

function MaterialLibraryPanel({
  onGoContentPlanning,
  onRewriteMaterial,
}: {
  onGoContentPlanning: () => void;
  onRewriteMaterial: (item: MaterialLibraryItem) => void;
}) {
  const [materials, setMaterials] = useState<MaterialLibraryItem[]>([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [signalFilter, setSignalFilter] = useState("全部");
  const [currentPage, setCurrentPage] = useState(1);
  const selectedMaterial = materials.find((item) => item.id === selectedMaterialId) ?? null;
  const signalOptions = useMemo(() => {
    const labels = materials
      .map((item) => getMaterialSignalLabel(item))
      .filter((item, index, list) => item && list.indexOf(item) === index);

    return ["全部", ...labels];
  }, [materials]);
  const filteredMaterials = useMemo(() => {
    const keyword = searchKeyword.trim().toLowerCase();

    return materials.filter((item) => {
      const signalLabel = getMaterialSignalLabel(item);
      const matchesSignal = signalFilter === "全部" || signalLabel === signalFilter;
      const searchableText = [
        signalLabel,
        item.propertyInput,
        item.directionTitle,
        item.postTitle,
        item.postBody,
        ...item.selectedTags,
      ].join(" ").toLowerCase();

      return matchesSignal && (!keyword || searchableText.includes(keyword));
    });
  }, [materials, searchKeyword, signalFilter]);
  const totalPages = Math.max(1, Math.ceil(filteredMaterials.length / MATERIALS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const pagedMaterials = filteredMaterials.slice(
    (safeCurrentPage - 1) * MATERIALS_PER_PAGE,
    safeCurrentPage * MATERIALS_PER_PAGE,
  );

  useEffect(() => {
    setMaterials(readMaterialLibraryItems());
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchKeyword, signalFilter]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(Math.max(page, 1), totalPages));
  }, [totalPages]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 3000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function handleCopyMaterial(item: MaterialLibraryItem) {
    try {
      await navigator.clipboard.writeText(formatMaterialForCopy(item));
      setFeedback("已复制");
    } catch {
      setFeedback("复制失败，请手动选中内容复制。");
    }
  }

  function handleDeleteMaterial(itemId: string) {
    if (typeof window !== "undefined" && !window.confirm("确定删除这条素材吗？")) return;

    setMaterials((currentItems) => {
      const nextItems = currentItems.filter((item) => item.id !== itemId);
      writeMaterialLibraryItems(nextItems);
      return nextItems;
    });
    if (selectedMaterialId === itemId) {
      setSelectedMaterialId(null);
    }
    setFeedback("已删除");
  }

  function handleRewriteMaterial(item: MaterialLibraryItem) {
    onRewriteMaterial(item);
    setSelectedMaterialId(null);
    setFeedback("已带入内容规划");
  }

  return (
    <section className="w-full max-w-[1120px]">
      <div className="mb-5">
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.01em] text-[#1E2329] md:text-[34px]">
          素材库
        </h1>
        <p className="mt-2 max-w-2xl text-[14px] leading-6 text-[#6B7280] md:text-[15px]">
          保存你觉得好用的房源文案方案，后续遇到类似房源时可以参考和改写。
        </p>
      </div>

      <div className="rounded-[28px] bg-white p-5 shadow-[0_20px_60px_rgba(30,35,41,0.08)] md:p-6">
        {feedback ? (
          <p className="mb-4 inline-flex rounded-full bg-[#FFF4CC] px-3 py-1 text-[12px] font-medium text-[#8A6A16]">
            {feedback}
          </p>
        ) : null}

        {materials.length ? (
          <div>
            <div className="mb-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-semibold leading-5 text-[#6B7280]">
                  搜索素材
                </span>
                <input
                  value={searchKeyword}
                  onChange={(event) => setSearchKeyword(event.target.value)}
                  placeholder="搜索城市 / 标签 / 方向 / 视角"
                  className="h-11 w-full rounded-[14px] border border-[#DDE4EE] bg-[#FBFDFF] px-3 text-[14px] text-[#1E2329] outline-none transition placeholder:text-[#A0A7B2] focus:border-[#EAD37D] focus:ring-4 focus:ring-[#F6CD63]/15"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-semibold leading-5 text-[#6B7280]">
                  视角筛选
                </span>
                <select
                  value={signalFilter}
                  onChange={(event) => setSignalFilter(event.target.value)}
                  className="h-11 w-full rounded-[14px] border border-[#DDE4EE] bg-[#FBFDFF] px-3 text-[14px] text-[#1E2329] outline-none transition focus:border-[#EAD37D] focus:ring-4 focus:ring-[#F6CD63]/15"
                >
                  {signalOptions.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </label>
            </div>

            {filteredMaterials.length ? (
              <>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {pagedMaterials.map((item) => {
                    const signalLabel = formatMaterialSignalLabel(item);
                    const titleParts = getMaterialCardTitleParts(item);
                    const { previewTags, restTagCount } = getMaterialPreviewTags(item.selectedTags);

                    return (
                      <article
                        key={item.id}
                        className="flex min-h-[210px] flex-col rounded-[18px] border border-[#E5EAF1] bg-[#FBFDFF] p-4 shadow-[0_10px_24px_rgba(30,35,41,0.05)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_36px_rgba(30,35,41,0.08)]"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedMaterialId(item.id)}
                          className="flex flex-1 flex-col text-left focus:outline-none"
                        >
                          <p className="truncate text-[12px] font-semibold leading-5 text-[#A77C12]">
                            {signalLabel}
                          </p>
                          <h2 className="mt-1 line-clamp-2 text-[17px] font-semibold leading-6 text-[#1E2329]">
                            {titleParts.title}
                          </h2>
                          {titleParts.location ? (
                            <p className="mt-1 truncate text-[12px] leading-5 text-[#8A94A6]">
                              {titleParts.location}
                            </p>
                          ) : null}
                          <p className="mt-3 truncate text-[13px] leading-5 text-[#8A94A6]">
                            {previewTags.length ? previewTags.join(" · ") : "暂无标签"}
                            {restTagCount > 0 ? ` +${restTagCount}` : ""}
                          </p>
                          {item.postTitle ? (
                            <p className="mt-3 truncate text-[12px] leading-5 text-[#8A94A6]">
                              原文标题：{item.postTitle}
                            </p>
                          ) : null}
                        </button>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF0F4] pt-3">
                          <p className="text-[12px] leading-5 text-[#A0A7B2]">
                            {formatMaterialTime(item.createdAt)}
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedMaterialId(item.id)}
                              className="inline-flex h-8 items-center justify-center rounded-[10px] border border-[#EAD37D] bg-white px-3 text-[12px] font-semibold text-[#A77C12] transition hover:bg-[#FFF8E0] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
                            >
                              查看
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRewriteMaterial(item)}
                              className="inline-flex h-8 items-center justify-center rounded-[10px] border border-[#EAD37D] bg-[#FFF4CC] px-3 text-[12px] font-semibold text-[#7A5600] transition hover:bg-[#FFE8A3] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
                            >
                              改写
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMaterial(item.id)}
                              className="inline-flex h-8 items-center justify-center rounded-[10px] border border-[#DDE4EE] bg-white px-3 text-[12px] font-semibold text-[#8A94A6] transition hover:bg-[#F8FAFD] hover:text-[#6B7280] focus:outline-none focus:ring-4 focus:ring-[#DDE4EE]/40"
                            >
                              删除
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
                {filteredMaterials.length > MATERIALS_PER_PAGE ? (
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF0F4] pt-4">
                    <p className="text-[12px] leading-5 text-[#8A94A6]">
                      共 {filteredMaterials.length} 条素材 · 第 {safeCurrentPage} / {totalPages} 页
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={safeCurrentPage <= 1}
                        onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                        className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[#DDE4EE] bg-white px-3 text-[12px] font-semibold text-[#6B7280] transition hover:bg-[#F8FAFD] disabled:cursor-not-allowed disabled:border-[#EEF0F4] disabled:text-[#C1C7D0] disabled:hover:bg-white focus:outline-none focus:ring-4 focus:ring-[#DDE4EE]/40"
                      >
                        上一页
                      </button>
                      <button
                        type="button"
                        disabled={safeCurrentPage >= totalPages}
                        onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                        className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[#EAD37D] bg-[#FFF4CC] px-3 text-[12px] font-semibold text-[#7A5600] transition hover:bg-[#FFE8A3] disabled:cursor-not-allowed disabled:border-[#EEF0F4] disabled:bg-white disabled:text-[#C1C7D0] disabled:hover:bg-white focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
                      >
                        下一页
                      </button>
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="rounded-[22px] border border-dashed border-[#DDE4EE] bg-[#FBFDFF] px-6 py-12 text-center">
                <p className="text-[17px] font-semibold leading-6 text-[#1E2329]">没有找到匹配素材</p>
                <p className="mt-2 text-[14px] leading-6 text-[#6B7280]">
                  换个关键词或切回“全部”再看看。
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-[22px] border border-dashed border-[#DDE4EE] bg-[#FBFDFF] px-6 py-14 text-center">
            <p className="text-[18px] font-semibold leading-6 text-[#1E2329]">还没有保存素材</p>
            <p className="mt-2 text-[14px] leading-6 text-[#6B7280]">
              在内容规划页生成满意的文案后，点击“加入素材库”，这里会保存下来。
            </p>
            <button
              type="button"
              onClick={onGoContentPlanning}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-[12px] bg-[#1E2329] px-4 text-[13px] font-semibold text-white transition hover:bg-[#343A43] focus:outline-none focus:ring-4 focus:ring-[#1E2329]/10"
            >
              去内容规划
            </button>
          </div>
        )}
      </div>

      {selectedMaterial ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E2329]/45 px-4 py-6">
          <div className="max-h-[88vh] w-full max-w-[820px] overflow-hidden rounded-[26px] bg-white shadow-[0_28px_80px_rgba(30,35,41,0.25)]">
            <div className="flex items-start justify-between gap-4 border-b border-[#EEF0F4] px-5 py-4 md:px-6">
              <div>
                <p className="text-[12px] font-semibold leading-5 text-[#A77C12]">
                  {getMaterialSignalLabel(selectedMaterial)}
                </p>
                <h2 className="mt-1 text-[22px] font-semibold leading-8 text-[#1E2329]">
                  {getMaterialPropertyLabel(selectedMaterial)} · {selectedMaterial.directionTitle || "未记录方向"}
                </h2>
                <p className="mt-1 text-[12px] leading-5 text-[#8A94A6]">
                  保存时间：{formatMaterialTime(selectedMaterial.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMaterialId(null)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DDE4EE] bg-white text-[18px] leading-none text-[#6B7280] transition hover:bg-[#F8FAFD] hover:text-[#1E2329] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
                aria-label="关闭素材详情"
              >
                ×
              </button>
            </div>

            <div className="max-h-[calc(88vh-150px)] overflow-y-auto px-5 py-5 md:px-6">
              <div className="grid gap-4 md:grid-cols-2">
                <MaterialDetailBlock title="城市 / 房源信息" content={selectedMaterial.propertyInput || "未填写"} />
                <MaterialDetailBlock title="内容方向" content={selectedMaterial.directionTitle || "未记录方向"} />
                <MaterialDetailBlock title="当前视角" content={getMaterialSignalLabel(selectedMaterial)} />
                <MaterialDetailBlock title="补充说明" content={selectedMaterial.extraNote || "无"} />
              </div>
              <div className="mt-4">
                <MaterialDetailBlock title="房源标签" content={selectedMaterial.selectedTags.join(" / ") || "暂无标签"} />
              </div>

              <div className="mt-5 rounded-[20px] border border-[#E5EAF1] bg-[#FBFDFF] p-4">
                <p className="text-[14px] font-semibold leading-6 text-[#1E2329]">生成内容</p>
                <div className="mt-3 space-y-3 text-[13px] leading-6 text-[#6B7280]">
                  <MaterialDetailBlock title="标题" content={selectedMaterial.postTitle || "暂无标题"} />
                  <MaterialDetailBlock title="正文" content={selectedMaterial.postBody || "暂无正文"} preLine />
                  <MaterialDetailBlock title="地点" content={selectedMaterial.postLocation || "暂无地点"} />
                  <MaterialDetailBlock
                    title="话题标签"
                    content={selectedMaterial.postTags.length ? selectedMaterial.postTags.map((tag) => `#${tag}`).join(" ") : "暂无标签"}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-[#EEF0F4] px-5 py-4 md:px-6">
              <button
                type="button"
                onClick={() => void handleCopyMaterial(selectedMaterial)}
                className="inline-flex h-10 items-center justify-center rounded-[12px] border border-[#EAD37D] bg-white px-4 text-[13px] font-semibold text-[#A77C12] transition hover:bg-[#FFF4CC] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
              >
                复制全文
              </button>
              <button
                type="button"
                onClick={() => handleRewriteMaterial(selectedMaterial)}
                className="inline-flex h-10 items-center justify-center rounded-[12px] bg-[#1E2329] px-4 text-[13px] font-semibold text-white transition hover:bg-[#343A43] focus:outline-none focus:ring-4 focus:ring-[#1E2329]/10"
              >
                一键改写
              </button>
              <button
                type="button"
                onClick={() => handleDeleteMaterial(selectedMaterial.id)}
                className="inline-flex h-10 items-center justify-center rounded-[12px] border border-[#DDE4EE] bg-white px-4 text-[13px] font-semibold text-[#6B7280] transition hover:bg-[#FFF4F4] hover:text-[#B05B2B] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
              >
                删除
              </button>
              <button
                type="button"
                onClick={() => setSelectedMaterialId(null)}
                className="inline-flex h-10 items-center justify-center rounded-[12px] border border-[#DDE4EE] bg-white px-4 text-[13px] font-semibold text-[#6B7280] transition hover:bg-[#F8FAFD] hover:text-[#1E2329] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function MaterialDetailBlock({
  title,
  content,
  preLine = false,
}: {
  title: string;
  content: string;
  preLine?: boolean;
}) {
  return (
    <div>
      <p className="text-[12px] font-semibold leading-5 text-[#1E2329]">{title}</p>
      <p className={["mt-1 rounded-[12px] bg-white px-3 py-2", preLine ? "whitespace-pre-wrap" : ""].join(" ")}>
        {content}
      </p>
    </div>
  );
}

function getMaterialSignalLabel(item: MaterialLibraryItem) {
  return item.signalTitle || item.signalLabel || "未记录视角";
}

function getMaterialPropertyLabel(item: MaterialLibraryItem) {
  return item.propertyInput || "未填写房源";
}

function formatMaterialSignalLabel(item: MaterialLibraryItem) {
  const originalLabel = getMaterialSignalLabel(item);
  const text = [
    item.signalTitle,
    item.signalLabel,
    item.directionTitle,
    item.directionType,
    item.extraNote,
    ...item.selectedTags,
  ].join(" ");
  const hasAny = (keywords: string[]) => keywords.some((keyword) => text.includes(keyword));

  if (hasAny(["高考", "考后", "毕业"])) {
    return hasAny(["同学", "朋友", "双床", "多人", "夜聊"]) ? "毕业旅行｜同学出行" : "毕业旅行｜放松出行";
  }

  if (hasAny(["亲子", "家庭", "带娃", "孩子", "父母", "老人"])) {
    if (hasAny(["端午"])) return "端午亲子｜家庭出游";
    if (hasAny(["暑假", "暑期", "夏天"])) return "暑假亲子｜提前种草";
    return "家庭出游｜省心入住";
  }

  if (hasAny(["情侣", "纪念日", "约会", "两个人"])) return "情侣出行｜氛围体验";
  if (hasAny(["周末", "短途"])) return "周末短途｜决策窗口";
  if (hasAny(["端午", "五一", "国庆", "假期", "节假日"])) return "小长假｜提前种草";
  if (hasAny(["暑假", "暑期", "夏天"])) return "暑假出行｜提前种草";
  if (hasAny(["商务", "出差"])) return "商务出行｜效率入住";

  return originalLabel;
}

function getMaterialCardTitleParts(item: MaterialLibraryItem) {
  const propertyLabel = getMaterialPropertyLabel(item);
  const directionTitle = item.directionTitle.trim();
  const splitDirection = splitMaterialTitle(directionTitle);

  if (splitDirection) {
    return {
      title: splitDirection.title,
      location: splitDirection.location || propertyLabel,
    };
  }

  if (directionTitle) {
    return {
      title: directionTitle,
      location: propertyLabel,
    };
  }

  const splitProperty = splitMaterialTitle(propertyLabel);
  if (splitProperty) return splitProperty;

  return {
    title: propertyLabel,
    location: "",
  };
}

function splitMaterialTitle(value: string) {
  const parts = value
    .split(/\s*[·｜|]\s*/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length < 2) return null;

  return {
    location: parts[0],
    title: parts.slice(1).join(" · "),
  };
}

function getMaterialPreviewTags(tags: string[]) {
  const uniqueTags = tags.filter((tag, index, list) => tag && list.indexOf(tag) === index);
  const peopleTags = pickTagsByKeywords(uniqueTags, ["同学", "朋友", "亲子", "情侣", "商务", "宠物", "家庭", "多人", "带娃", "父母", "老人", "闺蜜"]);
  const experienceTags = pickTagsByKeywords(uniqueTags, ["投影", "浴缸", "泳池", "院子", "烧烤", "麻将", "私汤", "温泉", "天台", "落地窗"]);
  const locationTags = pickTagsByKeywords(uniqueTags, ["步行可达", "离景点近", "商圈", "近地铁", "停车方便"]).slice(0, 1);
  const prioritizedTags = [...peopleTags, ...experienceTags, ...locationTags];
  const previewTags = [...prioritizedTags, ...uniqueTags]
    .filter((tag, index, list) => list.indexOf(tag) === index)
    .slice(0, 3);

  return {
    previewTags,
    restTagCount: Math.max(uniqueTags.length - previewTags.length, 0),
  };
}

function pickTagsByKeywords(tags: string[], keywords: string[]) {
  return tags.filter((tag) => keywords.some((keyword) => tag.includes(keyword)));
}

function createId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const HISTORY_STORAGE_KEY = "account-starter-generation-history";
const MATERIAL_LIBRARY_STORAGE_KEY = "content-planning-material-library";

function readMaterialLibraryItems(): MaterialLibraryItem[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(MATERIAL_LIBRARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map(normalizeMaterialLibraryItem)
      .filter((item): item is MaterialLibraryItem => Boolean(item))
      .slice(0, 50);
  } catch {
    return [];
  }
}

function normalizeMaterialLibraryItem(value: unknown): MaterialLibraryItem | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Partial<MaterialLibraryItem> & {
    property?: {
      city?: unknown;
      area?: unknown;
      features?: unknown;
      extraNote?: unknown;
    };
    tags?: unknown;
    features?: unknown;
  };
  const id = typeof item.id === "string" && item.id ? item.id : createId("material");
  const createdAt = typeof item.createdAt === "string" ? item.createdAt : "";
  const propertyInput = typeof item.propertyInput === "string" && item.propertyInput
    ? item.propertyInput
    : [cleanMaterialText(item.property?.city), cleanMaterialText(item.property?.area)].filter(Boolean).join(" ");
  const selectedTags = cleanMaterialList(item.selectedTags).length
    ? cleanMaterialList(item.selectedTags)
    : cleanMaterialList(item.property?.features).length
      ? cleanMaterialList(item.property?.features)
      : cleanMaterialList(item.features).length
        ? cleanMaterialList(item.features)
        : cleanMaterialList(item.tags);

  return {
    id,
    createdAt,
    signalTitle: typeof item.signalTitle === "string" ? item.signalTitle : "未记录视角",
    signalLabel: typeof item.signalLabel === "string" ? item.signalLabel : "未记录视角",
    signalMode: item.signalMode === "manual" ? "manual" : "auto",
    directionTitle: typeof item.directionTitle === "string" ? item.directionTitle : "未记录方向",
    directionType: typeof item.directionType === "string" ? item.directionType : undefined,
    propertyInput,
    selectedTags,
    extraNote: typeof item.extraNote === "string" ? item.extraNote : cleanMaterialText(item.property?.extraNote),
    postTitle: typeof item.postTitle === "string" ? item.postTitle : "",
    postBody: typeof item.postBody === "string" ? item.postBody : "",
    postLocation: typeof item.postLocation === "string" ? item.postLocation : propertyInput,
    postTags: cleanMaterialList(item.postTags),
    source: typeof item.source === "string" ? item.source : undefined,
  };
}

function cleanMaterialText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function cleanMaterialList(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && Boolean(item.trim())).map((item) => item.trim())
    : [];
}

function writeMaterialLibraryItems(items: MaterialLibraryItem[]) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(MATERIAL_LIBRARY_STORAGE_KEY, JSON.stringify(items.slice(0, 50)));
  } catch {
    // Local material storage is optional; the page should stay usable if storage is unavailable.
  }
}

function formatMaterialForCopy(item: MaterialLibraryItem) {
  return [
    "标题：",
    item.postTitle || "暂无标题",
    "",
    "正文：",
    item.postBody || "暂无正文",
    "",
    "地点：",
    item.postLocation || "暂无地点",
    "",
    "标签：",
    item.postTags.map((tag) => `#${tag.replace(/^#/, "")}`).join(" "),
  ].join("\n");
}

function formatMaterialTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "未知时间";

  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  const time = new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

  if (sameDay) return `今天 ${time}`;

  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function readHistoryRecords(): AccountHistoryRecord[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map(normalizeHistoryRecord)
      .filter((record): record is AccountHistoryRecord => Boolean(record))
      .slice(0, 10);
  } catch {
    return [];
  }
}

function writeHistoryRecords(records: AccountHistoryRecord[]) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Local history is optional; generation should never fail because storage is unavailable.
  }
}

function normalizeHistoryRecord(value: unknown): AccountHistoryRecord | null {
  if (!value || typeof value !== "object") return null;

  const record = value as Partial<AccountHistoryRecord>;
  const report = record.report;
  const cards = Array.isArray(record.cards)
    ? record.cards
    : report?.homepage?.accountCards;

  if (!record.id || typeof record.id !== "string") return null;
  if (!report || !Array.isArray(report.homepage?.accountCards)) return null;
  if (!Array.isArray(cards) || cards.length === 0) return null;

  return {
    id: record.id,
    createdAt: typeof record.createdAt === "number" ? record.createdAt : Date.now(),
    input: typeof record.input === "string" ? record.input : "",
    tags: Array.isArray(record.tags) ? record.tags.filter((tag): tag is string => typeof tag === "string") : [],
    cards,
    title: typeof record.title === "string" && record.title.trim() ? record.title.trim() : "账号方案",
    version: typeof record.version === "number" ? record.version : 1,
    report,
    formInput: record.formInput ?? initialInput,
    params: record.params,
    personaContext: record.personaContext,
    personaState: record.personaState,
    personaSemanticState: record.personaSemanticState,
    userFeedback: record.userFeedback,
  };
}

function createHistoryRecord(plan: PlanVersion, messageText: string): AccountHistoryRecord {
  const tags = buildHistoryTags(plan.input, plan.params);

  return {
    id: createId("history"),
    createdAt: Date.now(),
    input: messageText,
    tags,
    cards: plan.content.homepage.accountCards,
    title: createHistoryTitle(messageText, tags),
    version: 1,
    report: plan.content,
    formInput: plan.input,
    params: plan.params,
    personaContext: plan.personaContext,
    personaState: plan.personaState,
    personaSemanticState: plan.personaSemanticState,
    userFeedback: plan.userFeedback,
  };
}

function createPlanFromHistoryRecord(record: AccountHistoryRecord): PlanVersion {
  const params = normalizeHistoryParams(record.params);

  return {
    id: record.id,
    version: record.version,
    title: record.title,
    content: record.report,
    input: record.formInput,
    params,
    personaContext: record.personaContext ?? "",
    personaState: normalizePersonaState(record.personaState),
    personaSemanticState: normalizePersonaSemanticState(record.personaSemanticState),
    createdAt: record.createdAt,
    userFeedback: record.userFeedback ?? record.input,
  };
}

function normalizeHistoryParams(params: AccountHistoryRecord["params"]): StructuredParams {
  const style = params?.style;
  const tone = params?.tone;

  return {
    style: isStructuredStyle(style) ? style : defaultParams.style,
    tone: isStructuredTone(tone) ? tone : defaultParams.tone,
    _refreshKey: typeof params?._refreshKey === "number" ? params._refreshKey : undefined,
  };
}

function isStructuredStyle(value: unknown): value is StructuredParams["style"] {
  return value === "避坑" || value === "测评" || value === "推荐" || value === "记录";
}

function isStructuredTone(value: unknown): value is StructuredParams["tone"] {
  return value === "真实" || value === "网感" || value === "文艺" || value === "理性";
}

function buildHistoryTags(input: AccountStarterInput, params: StructuredParams) {
  return Array.from(new Set([
    input.contentStyle,
    input.mainDirection,
    params.style,
    params.tone,
    ...input.targetUsers.slice(0, 2),
  ].filter((tag): tag is string => Boolean(tag))));
}

function createHistoryTitle(messageText: string, tags: string[]) {
  const text = messageText.trim();
  const source = text && text !== "换一批" ? text : tags.join(" / ");
  const normalized = source || "账号方案";

  return normalized.length > 20 ? `${normalized.slice(0, 20)}...` : normalized;
}

function createPlanVersion({
  version,
  input,
  params,
  content,
  personaContext,
  personaState,
  personaSemanticState,
  userFeedback,
}: {
  version: number;
  input: AccountStarterInput;
  params: StructuredParams;
  content: AccountStarterReport;
  personaContext: string;
  personaState: PersonaState;
  personaSemanticState: PersonaSemanticState;
  userFeedback: string;
}): PlanVersion {
  return {
    id: `${createId("plan")}_${Date.now()}`,
    version,
    title: "账号方向推荐",
    content,
    input,
    params,
    personaContext,
    personaState,
    personaSemanticState,
    createdAt: Date.now(),
    userFeedback,
  };
}

const defaultParams: StructuredParams = {
  style: "测评",
  tone: "真实",
};

const CARD_TYPES: StructuredParams["style"][] = ["避坑", "测评", "推荐", "记录"];

const PERSON_ARCHETYPES: PersonArchetype[] = [
  {
    id: "low-energy",
    vibe: "低能量",
    speaking: "短句，懒得解释太多",
    naming: "像微信名",
    emotionalState: "有点累，但还算平静",
  },
  {
    id: "abstract",
    vibe: "有点抽象",
    speaking: "像网友随口说话，偶尔跳一下",
    naming: "奇怪但像真人",
    emotionalState: "脑子里在同时想三件事",
  },
  {
    id: "loose",
    vibe: "松弛感",
    speaking: "轻轻的，不急着说完整",
    naming: "像随手改的名字",
    emotionalState: "今天不太想用力",
  },
  {
    id: "socially-tired",
    vibe: "轻社恐",
    speaking: "不爱解释，留一点空白",
    naming: "像朋友圈用户",
    emotionalState: "想躲一会儿",
  },
  {
    id: "boyish",
    vibe: "像男生",
    speaking: "短句，直接，但不是栏目口吻",
    naming: "像游戏名和微信名之间",
    emotionalState: "没太大情绪",
  },
  {
    id: "night-owl",
    vibe: "晚睡的人",
    speaking: "碎碎念，有一点停顿",
    naming: "像半夜随手起的名字",
    emotionalState: "困，但还不想睡",
  },
  {
    id: "soft-random",
    vibe: "柔软但随机",
    speaking: "轻声说话，偶尔跑题",
    naming: "像饮料、天气或小东西",
    emotionalState: "被小事哄好了",
  },
  {
    id: "friend-circle",
    vibe: "朋友圈用户",
    speaking: "像发动态，不像介绍自己",
    naming: "像用了很久的昵称",
    emotionalState: "普通的一天",
  },
];

const NICKNAME_GROUPS: NicknameGroup[] = [
  {
    name: "食物感",
    guide: "像真实用户会长期使用的食物系 ID，不要像一句话",
    examples: ["凤梨味的菠萝", "桃桃乌龙冰", "半熟芝士卷"],
    fallbacks: ["凤梨味的菠萝", "桃桃乌龙冰", "半熟芝士卷", "冰镇杨梅汁"],
  },
  {
    name: "真人名字感",
    guide: "带一点真人名字或小名，像小红书活人账号",
    examples: ["小羊睡不醒", "阿圆乱跑中", "阿桃不想动"],
    fallbacks: ["小羊睡不醒", "阿圆乱跑中", "阿桃不想动", "阿北还没醒"],
  },
  {
    name: "轻抽象",
    guide: "有点怪但能记住，像真人随手起的抽象 ID",
    examples: ["不会翻面的鱼", "蓝莓汽水瓶", "正在缓冲中"],
    fallbacks: ["不会翻面的鱼", "蓝莓汽水瓶", "正在缓冲中", "风在加载中"],
  },
  {
    name: "互联网ID",
    guide: "短、顺口、有网感，像平台昵称不是文案句",
    examples: ["七喜不加冰", "小狗不营业", "冰镇杨梅汁"],
    fallbacks: ["七喜不加冰", "小狗不营业", "冰镇杨梅汁", "橘子不剥皮"],
  },
  {
    name: "城市生活感",
    guide: "有城市角落和生活画面，但不要出现旅行账号感",
    examples: ["白桃没熟透", "小许不着急", "北窗有一点风"],
    fallbacks: ["白桃没熟透", "小许不着急", "北窗有一点风", "阿树今天在"],
  },
  {
    name: "轻可爱",
    guide: "轻一点、可爱一点，但不要幼稚口号",
    examples: ["奶油小圆", "小熊续杯中", "棉花糖困困"],
    fallbacks: ["奶油小圆", "小熊续杯中", "棉花糖困困", "草莓在打盹"],
  },
  {
    name: "冷淡感",
    guide: "克制、短一点，像不太爱解释的人",
    examples: ["雾岛周末", "冷掉的茶", "灰蓝色"],
    fallbacks: ["雾岛周末", "冷掉的茶", "灰蓝色", "北窗无事"],
  },
  {
    name: "男生感",
    guide: "像男生会用的 ID，轻松、短、不精致过头",
    examples: ["阿川不赶路", "老林没睡醒", "北方小陈"],
    fallbacks: ["阿川不赶路", "老林没睡醒", "北方小陈", "小许在路上"],
  },
];

const PERSONA_WORLDS: Record<PersonaWorldId, PersonaWorld> = {
  student: {
    id: "student",
    label: "大学生",
    scenes: ["早八", "食堂", "宿舍", "拼车", "期末周", "熬夜"],
    behaviors: ["下课就想跑", "预算卡得很死", "周五临时出门", "和朋友拼房"],
    concerns: ["便宜", "离地铁近", "能不能睡好", "别太像网图"],
    language: ["随口", "有点冲动", "不装老练"],
    fragments: ["早八以后只想躺平", "食堂吃腻了就想出去住一天", "期末周也会突然想跑路"],
    archetypeIds: ["boyish", "abstract", "friend-circle", "night-owl"],
  },
  officeWorker: {
    id: "officeWorker",
    label: "打工人",
    scenes: ["地铁", "工位", "调休", "外卖", "周一", "下班"],
    behaviors: ["下班后才有空看房", "周末只想补觉", "调休会突然出门"],
    concerns: ["通勤", "隔音", "热水", "别折腾"],
    language: ["疲惫", "直接", "有点社畜"],
    fragments: ["周一真的不想研究太多", "下班后只想找个省心的地方", "外卖能送到会加分"],
    archetypeIds: ["low-energy", "friend-circle", "night-owl", "boyish"],
  },
  straightMale: {
    id: "straightMale",
    label: "普通男生",
    scenes: ["烧烤", "冰可乐", "球鞋", "网吧", "深夜便利店"],
    behaviors: ["看着差不多就下单", "不爱写太满", "觉得麻烦会直接退"],
    concerns: ["别太贵", "别太吵", "停车或交通", "房间别太香"],
    language: ["短句", "不精致", "少形容词"],
    fragments: ["冰可乐比欢迎水果实用", "烧烤店近一点挺重要", "房间香得离谱我真受不了"],
    archetypeIds: ["boyish", "low-energy", "night-owl", "friend-circle"],
  },
  countyYouth: {
    id: "countyYouth",
    label: "县城青年",
    scenes: ["老广场", "电动车", "小超市", "河边", "夜宵摊"],
    behaviors: ["晚上出去兜一圈", "顺路买点吃的", "认熟路不认网红点"],
    concerns: ["方便", "热闹不吵", "价格别虚", "附近有没有吃的"],
    language: ["接地气", "普通", "带一点县城味"],
    fragments: ["小超市开着就很安心", "老广场附近比网红街实在", "夜宵摊近一点就很加分"],
    archetypeIds: ["friend-circle", "boyish", "low-energy", "abstract"],
  },
  lazyHomebody: {
    id: "lazyHomebody",
    label: "懒人宅感",
    scenes: ["沙发", "外卖", "被窝", "投影", "便利店"],
    behaviors: ["能不出门就不出门", "到店先躺一会儿", "喜欢省事的安排"],
    concerns: ["舒服", "安静", "外卖方便", "不用绕路"],
    language: ["懒一点", "低能量", "不想解释太多"],
    fragments: ["到房间第一件事是躺下", "外卖能送上来真的很重要", "能少走两步就少走两步"],
    archetypeIds: ["low-energy", "night-owl", "friend-circle", "boyish"],
  },
  foodie: {
    id: "foodie",
    label: "爱吃的人",
    scenes: ["小饭馆", "早餐摊", "夜市", "烧烤", "便利店"],
    behaviors: ["先搜附近吃的", "为了夜宵换住处", "记得住老板推荐"],
    concerns: ["楼下吃饭", "早餐", "夜宵", "别离太远"],
    language: ["生活流", "嘴馋", "具体"],
    fragments: ["楼下有早餐摊会安心很多", "夜市近一点我真的会多住一天", "小饭馆比大堂香氛有用"],
    archetypeIds: ["friend-circle", "abstract", "boyish", "low-energy"],
  },
  citywalker: {
    id: "citywalker",
    label: "城市闲逛",
    scenes: ["地铁口", "老街", "便利店", "咖啡店", "公交站"],
    behaviors: ["住下后会出去走走", "喜欢看附近生活", "会记路线和小店"],
    concerns: ["街区", "交通", "晚上回去方不方便", "附近有没有真实生活"],
    language: ["松弛但普通", "有生活观察", "不抒情"],
    fragments: ["地铁口近一点比装修重要", "老街晚上热闹但别太吵", "便利店和早餐店会决定心情"],
    archetypeIds: ["friend-circle", "low-energy", "night-owl", "abstract"],
  },
  abstractInternet: {
    id: "abstractInternet",
    label: "抽象网友",
    scenes: ["收藏夹", "半夜下单", "奇怪口头禅", "弹幕感", "便利店"],
    behaviors: ["收藏很多但不一定去", "半夜突然冲动下单", "说话会跳一下"],
    concerns: ["别装", "别骗图", "别太会包装", "能不能让我少后悔"],
    language: ["抽象", "嘴碎", "互联网"],
    fragments: ["收藏夹又开始吃灰", "半夜下单真的容易上头", "有些首页图看完我会沉默"],
    archetypeIds: ["abstract", "night-owl", "boyish", "friend-circle"],
  },
  sociallyTired: {
    id: "sociallyTired",
    label: "轻社恐",
    scenes: ["电梯", "门锁", "角落房间", "自助入住", "便利店"],
    behaviors: ["能自助就自助", "不想被过度打扰", "会反复看安全感细节"],
    concerns: ["安全", "安静", "门锁", "前台别太尬"],
    language: ["少解释", "轻微疲惫", "普通但敏感"],
    fragments: ["自助入住真的能救人", "门锁看着靠谱会安心一点", "前台别太热情也挺好"],
    archetypeIds: ["socially-tired", "low-energy", "night-owl", "friend-circle"],
  },
};

const PERSONA_EXPRESSION_PROFILES: Record<PersonaExpressionProfileId, PersonaExpressionProfile> = {
  aesthetic: {
    id: "aesthetic",
    sentenceFeeling: ["观察感", "留白", "轻情绪", "慢一点"],
    nicknameFeeling: ["像真实账号", "不要职业感"],
    focusPreference: ["空间", "天气", "路上的细节", "安静感"],
    worldIds: ["citywalker", "sociallyTired"],
    archetypeIds: ["loose", "socially-tired", "soft-random", "friend-circle"],
  },
  straightMale: {
    id: "straightMale",
    sentenceFeeling: ["短句", "像聊天", "少修辞"],
    nicknameFeeling: ["像微信名", "不精致"],
    focusPreference: ["吃", "价格", "位置", "方不方便"],
    worldIds: ["straightMale", "officeWorker"],
    archetypeIds: ["boyish", "friend-circle", "abstract", "loose"],
  },
  abstractInternet: {
    id: "abstractInternet",
    sentenceFeeling: ["碎碎念", "轻发疯", "像网友"],
    nicknameFeeling: ["有点怪", "像随手改的"],
    focusPreference: ["情绪", "吐槽", "奇怪细节"],
    worldIds: ["abstractInternet"],
    archetypeIds: ["abstract", "friend-circle", "boyish", "soft-random"],
  },
  student: {
    id: "student",
    sentenceFeeling: ["随口", "学生气", "不老练"],
    nicknameFeeling: ["像同学昵称", "可以普通"],
    focusPreference: ["预算", "宿舍", "朋友", "周末"],
    worldIds: ["student"],
    archetypeIds: ["boyish", "abstract", "friend-circle", "soft-random"],
  },
  officeWorker: {
    id: "officeWorker",
    sentenceFeeling: ["疲惫", "直接", "少包装"],
    nicknameFeeling: ["像微信名", "有点社畜"],
    focusPreference: ["通勤", "下班", "外卖", "省事"],
    worldIds: ["officeWorker", "lazyHomebody"],
    archetypeIds: ["low-energy", "friend-circle", "night-owl", "boyish"],
  },
  countyLife: {
    id: "countyLife",
    sentenceFeeling: ["接地气", "普通", "有县城味"],
    nicknameFeeling: ["像本地人", "不精致"],
    focusPreference: ["小超市", "夜宵", "电动车", "老广场"],
    worldIds: ["countyYouth", "foodie"],
    archetypeIds: ["friend-circle", "boyish", "low-energy", "abstract"],
  },
  lazyHomebody: {
    id: "lazyHomebody",
    sentenceFeeling: ["低能量", "懒一点", "不解释太多"],
    nicknameFeeling: ["像随手起的", "有点困"],
    focusPreference: ["外卖", "被窝", "少走路", "安静"],
    worldIds: ["lazyHomebody", "officeWorker"],
    archetypeIds: ["low-energy", "night-owl", "friend-circle", "boyish"],
  },
  sharp: {
    id: "sharp",
    sentenceFeeling: ["锐一点", "不惯着", "吐槽感"],
    nicknameFeeling: ["短", "别太温柔"],
    focusPreference: ["踩坑", "价格", "包装", "不合理"],
    worldIds: ["abstractInternet", "straightMale"],
    archetypeIds: ["abstract", "boyish", "friend-circle", "loose"],
  },
  default: {
    id: "default",
    sentenceFeeling: ["自然", "普通", "生活流"],
    nicknameFeeling: ["像真实账号", "长期使用"],
    focusPreference: ["吃", "位置", "方便", "真实体验"],
    worldIds: ["officeWorker", "foodie", "student", "abstractInternet"],
    archetypeIds: ["friend-circle", "low-energy", "abstract", "boyish"],
  },
};

const LANGUAGE_STYLE_PROFILE: Record<PersonaExpressionProfileId, LanguageStyleProfile> = {
  aesthetic: {
    sentenceLength: "medium",
    emotion: "quiet",
    observationFeeling: "high",
    metaphor: "medium",
    rhythm: "slow",
    internetFeeling: "low",
  },
  straightMale: {
    sentenceLength: "short",
    emotion: "restrained",
    internetFeeling: "medium",
    functionalFeeling: "high",
    metaphor: "very-low",
  },
  abstractInternet: {
    sentenceLength: "broken",
    emotion: "direct",
    internetFeeling: "very-high",
    randomness: "high",
    memeFeeling: "medium",
    talkativeness: "high",
  },
  student: {
    sentenceLength: "short",
    emotion: "direct",
    internetFeeling: "medium",
    randomness: "medium",
    metaphor: "low",
    talkativeness: "medium",
  },
  officeWorker: {
    sentenceLength: "short",
    emotion: "restrained",
    internetFeeling: "medium",
    functionalFeeling: "high",
    metaphor: "very-low",
    talkativeness: "low",
  },
  countyLife: {
    sentenceLength: "short",
    emotion: "restrained",
    observationFeeling: "medium",
    functionalFeeling: "high",
    metaphor: "low",
  },
  lazyHomebody: {
    sentenceLength: "short",
    emotion: "low",
    internetFeeling: "medium",
    metaphor: "low",
    talkativeness: "low",
  },
  sharp: {
    sentenceLength: "short",
    emotion: "direct",
    internetFeeling: "high",
    evaluationFeeling: "high",
    metaphor: "low",
  },
  default: {
    sentenceLength: "medium",
    emotion: "restrained",
    internetFeeling: "medium",
    observationFeeling: "medium",
    metaphor: "low",
  },
};

const TOPIC_BIAS_PROFILE: Record<PersonaExpressionProfileId, TopicBiasProfile> = {
  sharp: {
    prefers: ["不客气", "阴阳怪气", "嘴硬", "吐槽", "互联网感"],
  },
  straightMale: {
    prefers: ["低电量", "懒", "怕麻烦", "随意", "不解释"],
  },
  aesthetic: {
    prefers: ["冷淡", "观察", "安静", "克制", "慢"],
  },
  abstractInternet: {
    prefers: ["互联网感", "抽象", "随机", "碎嘴", "低电量"],
  },
  student: {
    prefers: ["碎嘴", "低电量", "懒", "临时", "互联网感"],
  },
  officeWorker: {
    prefers: ["低电量", "懒", "不想营业", "克制", "随意"],
  },
  default: {
    prefers: [],
  },
  countyLife: {
    prefers: [],
  },
  lazyHomebody: {
    prefers: [],
  },
};

const CARD_PERSONA_OFFSET: Record<PersonaExpressionProfileId, CardPersonaOffset[]> = {
  sharp: [
    { label: "嘴硬一点", expression: ["嘴硬", "少解释", "评价欲强"] },
    { label: "冷淡一点", expression: ["冷淡", "短句", "不热情"] },
    { label: "碎嘴一点", expression: ["碎嘴", "吐槽欲强", "反应快"] },
    { label: "低气压一点", expression: ["低气压", "不想哄人", "有点烦"] },
  ],
  straightMale: [
    { label: "省字一点", expression: ["省字", "直接", "不铺垫"] },
    { label: "懒一点", expression: ["懒", "怕麻烦", "不想折腾"] },
    { label: "嘴硬一点", expression: ["嘴硬", "不文艺", "少修辞"] },
    { label: "松一点", expression: ["随意", "低表达欲", "不装"] },
  ],
  aesthetic: [
    { label: "观察一点", expression: ["观察感", "轻表达", "不急着说满"] },
    { label: "安静一点", expression: ["安静", "情绪淡", "慢一点"] },
    { label: "疏离一点", expression: ["疏离", "少解释", "不外放"] },
    { label: "轻一点", expression: ["轻", "状态感", "不强表达"] },
  ],
  abstractInternet: [
    { label: "抽象一点", expression: ["抽象", "没逻辑", "轻随机"] },
    { label: "低电量一点", expression: ["低电量", "断续", "懒得解释"] },
    { label: "碎嘴一点", expression: ["碎嘴", "弹幕感", "跳一下"] },
    { label: "冷笑话一点", expression: ["冷幽默", "怪一点", "不认真"] },
  ],
  student: [
    { label: "随口一点", expression: ["随口", "不老练", "反应快"] },
    { label: "松散一点", expression: ["松散", "有点冲动", "不规划"] },
    { label: "困一点", expression: ["困", "低电量", "不想解释"] },
    { label: "朋友感一点", expression: ["朋友感", "自然", "不正式"] },
  ],
  officeWorker: [
    { label: "疲惫一点", expression: ["疲惫", "省话", "不想营业"] },
    { label: "直接一点", expression: ["直接", "少包装", "不绕弯"] },
    { label: "冷一点", expression: ["冷静", "情绪收着", "有边界"] },
    { label: "低电量一点", expression: ["低电量", "懒得解释", "怕麻烦"] },
  ],
  countyLife: [
    { label: "普通一点", expression: ["普通", "接地气", "不端着"] },
    { label: "熟人感一点", expression: ["熟人感", "自然", "少修饰"] },
    { label: "直接一点", expression: ["直接", "实在", "不绕"] },
    { label: "松一点", expression: ["松", "不精致", "随手"] },
  ],
  lazyHomebody: [
    { label: "懒一点", expression: ["懒", "省话", "低能量"] },
    { label: "困一点", expression: ["困", "慢半拍", "不想动"] },
    { label: "躲一点", expression: ["躲着点", "少社交", "不外放"] },
    { label: "软一点", expression: ["软", "松", "没攻击性"] },
  ],
  default: [
    { label: "自然一点", expression: ["自然", "普通", "不端着"] },
    { label: "随意一点", expression: ["随意", "轻松", "不解释太多"] },
    { label: "安静一点", expression: ["安静", "情绪淡", "少表达"] },
    { label: "碎念一点", expression: ["碎念", "生活感", "不正式"] },
  ],
};

const SPEAKING_MODE_SPACE: Record<SpeakingModeId, SpeakingMode> = {
  coldHumor: {
    nicknameTraits: ["说话不太客气", "容易阴阳怪气", "轻嘴硬", "懒得解释", "像半夜乱发动态的人"],
    descriptionTraits: ["说话不太客气", "容易阴阳怪气", "吐槽欲更强", "不太装礼貌"],
  },
  lowBattery: {
    nicknameTraits: ["低电量", "能少说就少说", "有点摆烂", "情绪淡", "像凌晨两点还在线的人"],
    descriptionTraits: ["低电量", "有点摆烂", "情绪淡", "更像随手表达状态"],
  },
  internetNative: {
    nicknameTraits: ["互联网感更重", "像老QQ名", "像贴吧ID", "有轻微抽象感", "像旧账号ID"],
    descriptionTraits: ["互联网感更重", "像网友随口说话", "有一点梗感", "不太工整", "有一点废话感"],
  },
  brokenThought: {
    nicknameTraits: ["轻碎碎念", "像想到什么说什么", "有一点生活废话", "不工整", "有点随意"],
    descriptionTraits: ["轻碎碎念", "有一点废话感", "想到什么说什么", "不写成完整人设说明"],
  },
  softObserver: {
    nicknameTraits: ["观察感强", "情绪不外放", "像安静记录的人", "有一点留白", "不像营销号"],
    descriptionTraits: ["观察感强", "情绪不外放", "有一点留白", "像安静记录状态"],
  },
  deadpan: {
    nicknameTraits: ["平静但不太客气", "不用力", "有一点无所谓", "懒得解释", "不太装礼貌"],
    descriptionTraits: ["平静但不太客气", "不用力", "有一点无所谓", "懒得解释", "不急着表达自己"],
  },
};

const PROFILE_SPEAKING_MODE_POOL: Record<PersonaExpressionProfileId, SpeakingModeId[]> = {
  sharp: ["coldHumor", "deadpan", "internetNative", "brokenThought"],
  straightMale: ["lowBattery", "brokenThought", "coldHumor", "deadpan"],
  aesthetic: ["softObserver", "deadpan", "lowBattery", "brokenThought"],
  abstractInternet: ["internetNative", "brokenThought", "coldHumor", "lowBattery"],
  student: ["brokenThought", "internetNative", "lowBattery", "coldHumor"],
  officeWorker: ["lowBattery", "deadpan", "brokenThought", "coldHumor"],
  countyLife: ["deadpan", "brokenThought", "lowBattery", "coldHumor"],
  lazyHomebody: ["lowBattery", "deadpan", "brokenThought", "softObserver"],
  default: ["deadpan", "brokenThought", "lowBattery", "internetNative"],
};

const ambientFragments = [
  "民宿拖鞋",
  "空调声",
  "洗衣液味道",
  "前台养的猫",
  "高铁站热玉米",
  "床边插座",
  "半夜便利店微波炉",
  "雨天鞋湿",
];

const microDetails = [
  "门口地垫有点卷边",
  "电梯里有外卖味",
  "热水来得很慢",
  "窗帘有一点透光",
  "楼下早餐摊收得早",
  "房卡老是消磁",
];

const accidentalObservations = [
  "老板说话很急但人还行",
  "隔壁小孩九点准时开始跑",
  "便利店阿姨记得我买冰可乐",
  "雨伞放门口差点忘了拿",
  "床头灯开关藏得很深",
  "退房时才发现楼下有粉店",
];

const lifeBehaviorFragments = [
  "半夜翻评论",
  "收藏夹囤民宿",
  "下单前狂看差评",
  "到地方先看便利店",
  "喜欢老城区",
  "夜市结束才回住处",
  "路过烧烤摊会停",
  "经常临时改住处",
  "睡前刷民宿",
  "看攻略看到凌晨",
  "今天也不想回消息",
  "又熬夜了",
  "困死了但不睡",
  "情绪缓冲中",
  "最近懒得营业",
  "发呆比出门多",
  "手机电量和精神状态一起低",
  "经常突然失踪",
  "容易对陌生城市上头",
  "凌晨容易胡思乱想",
];

const ACCOUNT_ARCHETYPES: AccountArchetype[] = [
  {
    id: "healing-atmosphere",
    name: "治愈氛围型",
    identity: "经常周末乱跑换地方待两天的人",
    lifestyle: "会注意房间待着舒不舒服，也会因为楼下热豆浆多待一晚",
    concern: "下雨天出门方不方便，晚上走回去路灯亮不亮",
    habit: "会记住老板养的猫、巷口小餐馆、早上有没有人开门卖包子",
    purpose: "让人看到住进去以后那几天是怎么过的",
    seedHint: "像一个真的会周末换地方待两天的人。可以写热豆浆、高铁站、下雨、路灯、老板养的猫、小餐馆、楼下早餐。",
  },
  {
    id: "real-guide",
    name: "真实攻略型",
    identity: "订房前会把评论区照片翻到很后面的人",
    lifestyle: "看到修图太狠的民宿首页会直接退出，便宜得离谱也会先冷静一下",
    concern: "照片和现场差多少，晚上会不会吵，位置是不是靠想象在方便",
    habit: "会把自己差点下单又退出的原因讲出来",
    purpose: "帮人少被漂亮首页骗一次",
    seedHint: "像一个真的会认真筛房的人。可以写评论区照片、首页修图、位置虚标、晚上太吵、价格离谱、差点下单又退出。",
  },
  {
    id: "aesthetic-space",
    name: "审美空间型",
    identity: "会留意房间细节和住起来顺不顺手的人",
    lifestyle: "住店时会看插座、灯、桌子和洗澡动线，也在意房间味道",
    concern: "墙面、布料、灯、气味和房间用起来方不方便",
    habit: "会拍一张房间角落，也会记下浴室灯是不是刺眼",
    purpose: "让人知道这个地方住起来是不是舒服、顺手、耐看",
    seedHint: "像一个会认真看房间细节的人。可以写木地板、墙面、台灯、浴室灯、房间气味、桌子、插座。",
  },
  {
    id: "personal-ip",
    name: "个人IP型",
    identity: "经常周末出门换个地方待两天的人",
    lifestyle: "会在高铁站吃很烫的玉米，也会为了夜市把住处换到另一边",
    concern: "这一段路有没有过舒服，吃了什么，睡醒以后还想不想出门",
    habit: "会记自己怎么计划、怎么临时改、怎么把一天过完",
    purpose: "让人记住账号背后这个会把日子过得有点具体的人",
    seedHint: "像一个真的在经营自己生活的人。可以写高铁站、热玉米、夜市、临时改计划、下雨天赶路、路上的吃喝住行。",
  },
  {
    id: "light-roast",
    name: "轻网感吐槽型",
    identity: "看到太会包装的地方会先皱眉的人",
    lifestyle: "首页图好看到不真实会直接警觉，进门闻到浓香薰会想退半步",
    concern: "滤镜有没有太狠，话术是不是太满，住进去会不会和想象差很多",
    habit: "会把不对劲的点直接说出来，但不是为了吵架",
    purpose: "用主观看法拆掉过度包装",
    seedHint: "像一个嘴上不太客气但真的会看的用户。可以写滤镜太狠、香薰太冲、话术太满、网红感太重、进门就想退半步。",
  },
];

const DESCRIPTION_TEMPLATES = [
  {
    id: "long-term-state",
    label: "状态碎片",
    template: "可以写一句状态、生活碎片、偏好或情绪，不要求固定结构。",
  },
  {
    id: "stable-preference",
    label: "生活画面",
    template: "可以带一点路上的生活信息，比如热豆浆、高铁站、夜市、下雨、路灯、小餐馆。",
  },
  {
    id: "booking-habit",
    label: "随手表达",
    template: "像主页上随手留下的三句话，不要都写成观点句。",
  },
  {
    id: "light-subjective",
    label: "轻主观",
    template: "保留一点个人口味、情绪或吐槽，不要统一成住宿偏好罗列。",
  },
];

const lifeFragments = [
  "高铁站的热玉米有时候比景点更救命",
  "下雨天拖箱子真的会让人脾气变差",
  "夜市太近的话我会忍不住晚点回去",
  "老板养的猫比前台更像接待",
  "小餐馆开着灯就会安心一点",
];

const emotionFragments = [
  "有时候只是想换个地方把一天过完",
  "雨停以后路灯亮起来会好很多",
  "房间里有一点旧味道反而会放松",
  "晚上能听见楼下收摊也挺真实",
  "不赶行程的时候人会正常一点",
];

const complaintFragments = [
  "香薰味太冲我会先退半步",
  "话术写太满的地方我会警觉",
  "首页图太完美反而有点吓人",
  "位置说得太轻松我一般不信",
  "进门第一眼不对劲就很难哄回来",
];

const spokenFragments = [
  "我一般会先看楼下有没有小吃店",
  "进门第一件事可能是把箱子踢到墙边",
  "我会记得浴室灯是不是刺眼",
  "我真的很容易被一扇窗户收买",
  "附近有夜市的话会多一点耐心",
];

const studentFragments = [
  "周五根本不想回宿舍",
  "下课就想跑路",
  "考试周更想换地方待着",
  "想找个能安静待一天的地方",
  "预算不多但也不想将就",
];

const weekendFragments = [
  "周末只想找地方发呆",
  "最近总想出去住一天",
  "有时候真的只想换个地方睡觉",
  "周末不想待在出租屋",
  "周五晚上很适合突然跑路",
];

const LANGUAGE_VARIATION_LAYERS = [
  {
    domainTerms: ["热豆浆", "高铁站", "下雨"],
    sentenceStructure: "三句话可以分别像状态、碎片、偏好或情绪，不要求统一。",
    expressionMode: "保留一点随手写的感觉，不要自动整理成三段式。",
  },
  {
    domainTerms: ["夜市", "路灯", "小餐馆"],
    sentenceStructure: "可以有生活画面，也可以有主观看法，不必每句都是结论。",
    expressionMode: "像真人主页简介，不像被系统归纳过的人格标签。",
  },
  {
    domainTerms: ["老板养的猫", "拖箱子", "凌晨到店"],
    sentenceStructure: "允许有一点不完整、跳跃和生活细节。",
    expressionMode: "不要把所有话都落到订房习惯或住宿判断。",
  },
  {
    domainTerms: ["香薰", "台灯", "窗边"],
    sentenceStructure: "可以有吐槽，也可以有画面和情绪。",
    expressionMode: "保留输入风格，不要统一成淡淡的普通人感。",
  },
];

const LIFE_CONTEXTS: Array<LifeContext & { id: string }> = [
  {
    id: "student-weekender",
    identity: "周末短住的大学生",
    lifestyle: "预算有限但想住舒服一点",
    concern: "价格、交通、和朋友一起住方不方便",
    habit: "经常和朋友周末短逃离",
  },
  {
    id: "business-traveler",
    identity: "经常出差的打工人",
    lifestyle: "重视效率和休息质量",
    concern: "通勤距离、隔音、睡眠",
    habit: "晚上到店时间很晚",
  },
  {
    id: "city-walker",
    identity: "喜欢城市漫游的人",
    lifestyle: "会在不同城市短住",
    concern: "氛围、周边生活感、街区节奏",
    habit: "喜欢步行探索附近街区",
  },
  {
    id: "photo-person",
    identity: "爱拍照的短途旅行者",
    lifestyle: "在意空间好不好看，也在意住起来舒不舒服",
    concern: "采光、窗景、空间感",
    habit: "到房间后会先看窗边和光线",
  },
  {
    id: "quiet-person",
    identity: "有点社恐的独处党",
    lifestyle: "更喜欢安静、安全、不被打扰的住处",
    concern: "隔音、安全感、独处舒适度",
    habit: "订房前会反复看门锁、电梯和周边环境",
  },
  {
    id: "weekend-couple",
    identity: "周末出门的小情侣",
    lifestyle: "想用一晚短住换一点约会感",
    concern: "氛围、夜景、床品和周边吃饭",
    habit: "常常临时决定周末去住一晚",
  },
  {
    id: "budget-traveler",
    identity: "精打细算的穷游党",
    lifestyle: "钱不多，但很会在预算里挑舒服住处",
    concern: "价格落差、隐藏费用、真实位置",
    habit: "订房前会把评论和地图来回对照",
  },
  {
    id: "local-neighbor",
    identity: "熟悉本地街区的邻居型玩家",
    lifestyle: "比起网红点，更信楼下真实生活",
    concern: "早餐店、便利店、晚上吵不吵",
    habit: "会用散步路线判断一个住处值不值得",
  },
];

function generateLifeContext(
  params: StructuredParams,
  index: number,
  input?: AccountStarterInput,
  personaContext = "",
  personaWorld?: PersonaWorld,
  accountArchetype?: AccountArchetype,
  _expressionProfile?: PersonaExpressionProfile,
): LifeContext {
  if (personaWorld) {
    const fragment = rotateList(personaWorld.fragments, index).slice(0, 1).join("。");

    return {
      identity: "真实中文互联网用户",
      lifestyle: fragment,
      concern: "主页里不经意留下来的东西",
      habit: "像以前长期挂着、一直没删掉的话",
    };
  }

  if (accountArchetype) {
    const { identity, lifestyle, concern, habit, purpose } = accountArchetype;
    return {
      identity,
      lifestyle,
      concern,
      habit: `${habit}。账号目的：${purpose}`,
    };
  }

  const sourceText = [
    personaContext,
    input?.identity,
    input?.appearanceMode,
    input?.mainDirection,
    input?.contentStyle,
    input?.destination,
    ...(input?.targetUsers ?? []),
    params.style,
    params.tone,
  ].filter(Boolean).join(" ");
  const preferredIds: string[] = [];

  if (/性价比|预算|便宜|省钱|价格/.test(sourceText)) {
    preferredIds.push("budget-traveler", "student-weekender");
  }
  if (/攻略|干货|交通|路线|效率|通勤|出差/.test(sourceText)) {
    preferredIds.push("business-traveler", "local-neighbor");
  }
  if (/文艺|氛围|拍照|实拍|出片|窗景|高级/.test(sourceText)) {
    preferredIds.push("photo-person", "city-walker");
  }
  if (/朋友|聊天|生活化|有趣|周末|短住/.test(sourceText)) {
    preferredIds.push("student-weekender", "weekend-couple", "city-walker");
  }
  if (/安静|社恐|独处|睡眠|隔音|安全/.test(sourceText)) {
    preferredIds.push("quiet-person", "business-traveler");
  }
  if (/本地|城市|周边|街区|生活/.test(sourceText)) {
    preferredIds.push("city-walker", "local-neighbor");
  }

  const ordered = [
    ...preferredIds
      .map((id) => LIFE_CONTEXTS.find((context) => context.id === id))
      .filter((context): context is LifeContext & { id: string } => Boolean(context)),
    ...LIFE_CONTEXTS,
  ].filter((context, currentIndex, list) => (
    list.findIndex((item) => item.id === context.id) === currentIndex
  ));
  const selected = ordered[index % ordered.length] ?? LIFE_CONTEXTS[index % LIFE_CONTEXTS.length];
  const { id: _id, ...lifeContext } = selected;
  return lifeContext;
}

function pickLifeFragment(pool: string[], seed: number) {
  return pool[Math.abs(seed) % pool.length];
}

function seededUnit(seed: number) {
  const value = Math.sin(seed) * 10000;
  return value - Math.floor(value);
}

function getFragmentWeight(
  fragment: string,
  prefers: string[],
  recentText: string,
  canBias = true,
) {
  const topicWeight = canBias && prefers.some((keyword) => fragment.includes(keyword)) ? 1.4 : 1;
  const recentWeight = recentText.includes(fragment) ? 0.35 : 1;

  return topicWeight * recentWeight;
}

function pickWeightedFragments(
  pool: string[],
  count: number,
  seed: number,
  prefers: string[] = [],
  recentText = "",
  canBiasFragment: (fragment: string) => boolean = () => true,
) {
  const available = Array.from(new Set(pool));
  const picked: string[] = [];

  for (let pickIndex = 0; pickIndex < count && available.length; pickIndex += 1) {
    const weighted = available.map((fragment) => ({
      fragment,
      weight: getFragmentWeight(fragment, prefers, recentText, canBiasFragment(fragment)),
    }));
    const totalWeight = weighted.reduce((sum, item) => sum + item.weight, 0);
    let cursor = seededUnit(seed + pickIndex * 997) * totalWeight;
    const selected = weighted.find((item) => {
      cursor -= item.weight;
      return cursor <= 0;
    }) ?? weighted[weighted.length - 1];

    picked.push(selected.fragment);
    available.splice(available.indexOf(selected.fragment), 1);
  }

  return picked;
}

function getRecentFragmentsQueue(history: HistoryItem[]) {
  return history
    .slice(-8)
    .flatMap((item) => item.description)
    .join(" ");
}

function getLowFrequencyAmbientFragments(
  params: StructuredParams,
  index: number,
  history: HistoryItem[],
  topicBias?: TopicBiasProfile,
) {
  const seedBase = typeof params._refreshKey === "number" ? params._refreshKey : Date.now();
  const recentText = getRecentFragmentsQueue(history);
  const pool = rotateList([
    ...ambientFragments,
    ...microDetails,
    ...accidentalObservations,
  ], Math.abs(seedBase + index * 19));
  const count = (seedBase + index) % 3 === 0 ? 2 : 1;

  return pickWeightedFragments(pool, count, seedBase + index * 19, topicBias?.prefers, recentText);
}

function getLifeBehaviorFragments(
  params: StructuredParams,
  index: number,
  personaWorld?: PersonaWorld,
  history: HistoryItem[] = [],
  topicBias?: TopicBiasProfile,
) {
  const seedBase = typeof params._refreshKey === "number" ? params._refreshKey : Date.now();
  const recentText = getRecentFragmentsQueue(history);
  const pool = rotateList([
    ...lifeBehaviorFragments,
    ...(personaWorld?.behaviors ?? []),
  ], Math.abs(seedBase + index * 13));
  const biasableBehaviors = new Set(lifeBehaviorFragments);

  return pickWeightedFragments(
    pool,
    1,
    seedBase + index * 13,
    topicBias?.prefers,
    recentText,
    (fragment) => biasableBehaviors.has(fragment),
  );
}

function getRealLifeExpressionFragments(
  params: StructuredParams,
  index: number,
  lifeContext: LifeContext,
  personArchetype: PersonArchetype,
  personaWorld?: PersonaWorld,
  history: HistoryItem[] = [],
  topicBias?: TopicBiasProfile,
) {
  const seedBase = typeof params._refreshKey === "number" ? params._refreshKey : Date.now();
  const ambient = (seedBase + index) % 3 === 0
    ? getLowFrequencyAmbientFragments(params, index, history, topicBias)
    : [];
  const behaviors = (seedBase + index) % 2 === 0
    ? getLifeBehaviorFragments(params, index, personaWorld, history, topicBias)
    : [];

  return [...behaviors, ...ambient].slice(0, 1);
}

function getBaseExpressionEnergy(
  params: StructuredParams,
  lifeContext: LifeContext,
  personArchetype: PersonArchetype,
): ExpressionEnergy {
  const profileText = `${lifeContext.identity} ${lifeContext.lifestyle} ${lifeContext.concern} ${lifeContext.habit}`;
  const archetypeText = `${personArchetype.vibe} ${personArchetype.speaking}`;

  if (
    params.tone === "文艺"
    || /低能量|松弛|轻社恐|柔软|晚睡/.test(archetypeText)
    || /安静|独处|社恐|治愈|放松|氛围|窗景|漫游|情侣/.test(profileText)
  ) {
    return "low";
  }

  if (
    params.tone === "网感"
    || /抽象|嘴替|男生/.test(archetypeText)
  ) {
    return "high";
  }

  return "medium";
}

function getExpressionEnergies(
  params: StructuredParams,
  lifeContexts: LifeContext[],
  personArchetypes: PersonArchetype[],
) {
  let hasHigh = false;

  return lifeContexts.map((lifeContext, index): ExpressionEnergy => {
    const baseEnergy = getBaseExpressionEnergy(params, lifeContext, personArchetypes[index]);

    if (baseEnergy !== "high") return baseEnergy;
    if (hasHigh) return "medium";

    hasHigh = true;
    return "high";
  });
}

function appendRealLifeExpressionContext(personaContext: string, fragments: string[]) {
  if (!fragments.length) return personaContext;

  return `${personaContext}
低权重参考，只像主页里不经意留下来的东西，不用于概括人设或命名：
${fragments.map((fragment) => `“${fragment}”`).join("\n")}
不要定义这个人，也不要让生活场景主导生成。`;
}

function appendPersonaExpressionContext(
  personaContext: string,
  _speakingMode: SpeakingMode,
  _offset?: CardPersonaOffset,
) {
  return `${personaContext}
主页简介像以前长期挂着、一直没删掉的话。
不要介绍、总结或定义这个账号。`;
}

function getCardTypesForParams(_params: StructuredParams): StructuredParams["style"][] {
  return CARD_TYPES;
}

function getPersonaExpressionProfile(
  params: StructuredParams,
  personaContext: string,
  input?: AccountStarterInput,
) {
  const sourceText = [
    personaContext,
    input?.identity,
    input?.appearanceMode,
    input?.mainDirection,
    input?.contentStyle,
    input?.destination,
    ...(input?.targetUsers ?? []),
    params.style,
    params.tone,
  ].filter(Boolean).join(" ");

  if (/犀利|尖锐|嘴毒|毒一点|敢说|吐槽|锐评|不惯着|踩坑|避坑/.test(sourceText)) {
    return PERSONA_EXPRESSION_PROFILES.sharp;
  }
  if (/男生|直男|普通男生|男生感|不精致|随意/.test(sourceText)) {
    return PERSONA_EXPRESSION_PROFILES.straightMale;
  }
  if (/抽象|互联网|网感|发疯|嘴碎|奇怪|收藏夹/.test(sourceText)) {
    return PERSONA_EXPRESSION_PROFILES.abstractInternet;
  }
  if (/大学生|学生|宿舍|下课|考试周|早八|食堂|周末特种兵/.test(sourceText)) {
    return PERSONA_EXPRESSION_PROFILES.student;
  }
  if (/社畜|打工人|上班|下班|工位|地铁|调休|周一|外卖/.test(sourceText)) {
    return PERSONA_EXPRESSION_PROFILES.officeWorker;
  }
  if (/本地|县城|小城|老广场|电动车|小超市|河边|夜宵摊/.test(sourceText)) {
    return PERSONA_EXPRESSION_PROFILES.countyLife;
  }
  if (/懒|低能量|宅|躺|不想动|睡不醒/.test(sourceText)) {
    return PERSONA_EXPRESSION_PROFILES.lazyHomebody;
  }
  if (/文艺|审美|氛围|安静|留白|治愈|城市观察|慢一点|出片|空间|建筑|设计感|慢生活|旅行博主/.test(sourceText)) {
    return PERSONA_EXPRESSION_PROFILES.aesthetic;
  }

  return PERSONA_EXPRESSION_PROFILES.default;
}

function getActivatedPersonaWorlds(
  params: StructuredParams,
  personaContext: string,
  input?: AccountStarterInput,
  _expressionProfile = getPersonaExpressionProfile(params, personaContext, input),
) {
  const sourceText = [
    personaContext,
    input?.identity,
    input?.mainDirection,
    input?.contentStyle,
    params.style,
    params.tone,
  ].filter(Boolean).join(" ");
  const residueSources: PersonaWorld[] = [
    {
      id: "officeWorker",
      label: "old-qq",
      scenes: [],
      behaviors: [],
      concerns: ["旧账号"],
      language: ["像以前随手填的"],
      fragments: ["像很多年没改的QQ名", "像以前随手填上去的字", "像一直留着没删的签名"],
      archetypeIds: [],
    },
    {
      id: "student",
      label: "used-note",
      scenes: [],
      behaviors: [],
      concerns: ["旧备忘录"],
      language: ["像旧备忘录里的一行"],
      fragments: ["像旧备忘录里留着的一行", "像复制过很多次也没删的话", "像临时记下后来一直留着"],
      archetypeIds: [],
    },
    {
      id: "citywalker",
      label: "phone-album",
      scenes: [],
      behaviors: [],
      concerns: ["相册边角"],
      language: ["像相册里随手留下的字"],
      fragments: ["像相册角落里顺手存下的字", "像截图里没删掉的一句话", "像翻相册时突然看到的旧名字"],
      archetypeIds: [],
    },
    {
      id: "lazyHomebody",
      label: "old-favorite",
      scenes: [],
      behaviors: [],
      concerns: ["旧收藏夹"],
      language: ["像收藏夹里没整理的字"],
      fragments: ["像收藏夹里一直没清掉的名字", "像以前顺手存下的小标题", "像很多年都没改过的备注"],
      archetypeIds: [],
    },
    {
      id: "foodie",
      label: "random-folder",
      scenes: [],
      behaviors: [],
      concerns: ["随机文件夹"],
      language: ["像随手建的文件夹名"],
      fragments: ["像随机文件夹里蹦出来的名字", "像没想太多就留下来的字", "像顺手打完就一直用着"],
      archetypeIds: [],
    },
  ];
  const offset = Math.abs(Array.from(sourceText || "real-account").reduce((sum, char) => sum + char.charCodeAt(0), 0)) % residueSources.length;

  return [0, 1].map((index) => residueSources[(offset + index) % residueSources.length]);
}

function getLanguageStyleProfile(expressionProfile: PersonaExpressionProfile) {
  return LANGUAGE_STYLE_PROFILE[expressionProfile.id] ?? LANGUAGE_STYLE_PROFILE.default;
}

function getTopicBiasProfile(expressionProfile: PersonaExpressionProfile) {
  return TOPIC_BIAS_PROFILE[expressionProfile.id] ?? TOPIC_BIAS_PROFILE.default;
}

function getCardPersonaOffset(expressionProfile: PersonaExpressionProfile, index: number) {
  const offsets = CARD_PERSONA_OFFSET[expressionProfile.id] ?? CARD_PERSONA_OFFSET.default;
  return offsets[index % offsets.length];
}

function getCardSpeakingMode(expressionProfile: PersonaExpressionProfile, index: number) {
  const modeIds = PROFILE_SPEAKING_MODE_POOL[expressionProfile.id] ?? PROFILE_SPEAKING_MODE_POOL.default;
  const modeId = modeIds[index % modeIds.length];
  return SPEAKING_MODE_SPACE[modeId];
}

function getPersonaWorldForCard(worlds: PersonaWorld[], index: number) {
  return worlds[index % worlds.length];
}

function rotateList<T>(items: T[], offset: number) {
  if (!items.length) return items;
  return items.map((_, index) => items[(index + offset) % items.length]);
}

function getAccountArchetypes(
  params: StructuredParams,
  mode: AccountCopyRequestMode,
  personaContext: string,
  history: HistoryItem[],
) {
  const sourceText = [
    personaContext,
    params.style === "避坑" ? params.style : "",
    params.tone === "网感" || params.tone === "文艺" ? params.tone : "",
  ].filter(Boolean).join(" ");
  const historyText = history.flatMap((item) => item.description).join(" ");
  const preferredIds: string[] = [];

  if (/大学生|学生|宿舍|下课|考试周|周末特种兵/.test(sourceText)) {
    preferredIds.push("personal-ip", "light-roast", "real-guide", "personal-ip");
  }
  if (/嘴毒|毒一点|尖锐|犀利|敢说|网感|年轻|互联网|吐槽/.test(sourceText)) {
    preferredIds.push("light-roast", "real-guide", "light-roast", "real-guide");
  }
  const hasDirectNonAestheticDirection = /嘴毒|毒一点|尖锐|犀利|敢说|网感|年轻|互联网|吐槽|男生|直男|随意|不精致|口语|普通人|普通|大学生|学生|宿舍|下课|考试周|周末特种兵/.test(sourceText);
  if (!hasDirectNonAestheticDirection && /文艺|慢生活|氛围|审美|出片|空间|建筑|设计感/.test(sourceText)) {
    preferredIds.push("healing-atmosphere", "aesthetic-space", "personal-ip", "healing-atmosphere");
  }
  if (/攻略|避坑|真实攻略|真实测评|真住|亲测|性价比|差评|踩雷/.test(sourceText)) {
    preferredIds.push("real-guide", "light-roast", "real-guide", "personal-ip");
  }
  if (!hasDirectNonAestheticDirection && /设计感|设计|审美|空间|建筑|拍照|出片/.test(sourceText)) {
    preferredIds.push("aesthetic-space", "healing-atmosphere", "aesthetic-space", "personal-ip");
  }
  if (/博主|账号|起号|个人IP|经营|像真的/.test(sourceText)) {
    preferredIds.push("personal-ip", "real-guide", "light-roast", "personal-ip");
  }
  if (/男生|直男|随意|不精致|口语|普通人|普通/.test(sourceText)) {
    preferredIds.push("personal-ip", "light-roast", "real-guide", "personal-ip");
  }

  const defaultIds = ["real-guide", "light-roast", "personal-ip"];
  const idSequence = preferredIds.length ? preferredIds : defaultIds;
  const ordered = idSequence
    .map((id) => ACCOUNT_ARCHETYPES.find((archetype) => archetype.id === id))
    .filter((archetype): archetype is AccountArchetype => Boolean(archetype));
  const seed = mode === "refresh" && typeof params._refreshKey === "number"
    ? params._refreshKey + historyText.length
    : Date.now() + Math.floor(Math.random() * 100000);
  const offset = Math.abs(Math.floor(seed / 113)) % ordered.length;

  return [0, 1, 2, 3].map((index) => ordered[(offset + index) % ordered.length]);
}

function getPersonArchetypes(
  params: StructuredParams,
  mode: AccountCopyRequestMode,
  personaContext = "",
  _personaWorlds: PersonaWorld[] = [],
  _expressionProfile?: PersonaExpressionProfile,
) {
  const sourceText = [
    personaContext,
    params.tone === "网感" || params.tone === "文艺" ? params.tone : "",
  ].filter(Boolean).join(" ");
  const neutralIds = ["friend-circle", "boyish", "loose", "soft-random", "abstract", "socially-tired"];
  const ordered = neutralIds
    .map((id) => PERSON_ARCHETYPES.find((archetype) => archetype.id === id))
    .filter((archetype): archetype is PersonArchetype => Boolean(archetype));
  const seed = mode === "refresh" && typeof params._refreshKey === "number"
    ? params._refreshKey
    : Date.now() + Math.floor(Math.random() * 100000) + sourceText.length;
  const offset = Math.abs(Math.floor(seed / 131)) % ordered.length;
  return [0, 1, 2, 3].map((index) => ordered[(offset + index * 2) % ordered.length]);
}

function getNicknameGroups(
  params: StructuredParams,
  mode: AccountCopyRequestMode,
  personaWorlds: PersonaWorld[] = [],
  _speakingModes: SpeakingMode[] = [],
  _cardPersonaOffsets: CardPersonaOffset[] = [],
) {
  if (personaWorlds.length) {
    const idStructureDirections = [
      "偏饮料词附近自由发散，顺口就行",
      "偏零食或甜点词附近自由发散，别照抄常见词",
      "偏日常小物件附近自由发散，不要解释来源",
      "偏随机中文短语，没什么道理但顺口",
    ];
    return [0, 1, 2, 3].map((index) => {
      return {
        name: "",
        guide: `ID结构方向：${idStructureDirections[index]}，不要解释自己，不要总结人格`,
        examples: [],
        fallbacks: [],
      };
    });
  }

  const seed = mode === "refresh" && typeof params._refreshKey === "number"
    ? params._refreshKey + 17
    : Date.now() + Math.floor(Math.random() * 100000);
  const offset = Math.abs(Math.floor(seed / 89)) % NICKNAME_GROUPS.length;
  return [0, 1, 2, 3].map((index) => NICKNAME_GROUPS[(offset + index * 2) % NICKNAME_GROUPS.length]);
}

function getPersonaSeed(
  params: StructuredParams,
  index: number,
  _archetype: PersonArchetype,
  accountArchetype?: AccountArchetype,
  personaWorld?: PersonaWorld,
  _expressionProfile?: PersonaExpressionProfile,
) {
  const worldHint = personaWorld
    ? `像以前长期挂着没删的账号：${rotateList(personaWorld.fragments, index).slice(0, 1).join("。")}`
    : "";

  return [
    worldHint,
    "像真人会一直留着的东西",
  ].filter(Boolean).join("，");
}

function getDescriptionTemplate(index: number) {
  return DESCRIPTION_TEMPLATES[index % DESCRIPTION_TEMPLATES.length];
}

function getLanguageVariationLayer(
  index: number,
  personaWorld?: PersonaWorld,
  _expressionProfile?: PersonaExpressionProfile,
) {
  if (personaWorld) {
    return {
      domainTerms: [],
      sentenceStructure: "三句自然拉开，不重复开头",
      expressionMode: "像以前长期挂着、一直没删掉的话，不提炼人格标签",
    };
  }

  return LANGUAGE_VARIATION_LAYERS[index % LANGUAGE_VARIATION_LAYERS.length];
}

async function parseUserIntent(rawInput: string): Promise<ParsedIntent> {
  try {
    const response = await fetch("/api/parse-user-input", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ input: rawInput }),
    });

    if (!response.ok) return fallbackParseUserIntent(rawInput);

    const data = (await response.json()) as Partial<ParsedIntent>;
    return normalizeIntent(data);
  } catch {
    return fallbackParseUserIntent(rawInput);
  }
}

function fallbackParseUserIntent(rawInput: string): ParsedIntent {
  const inputText = rawInput.trim();
  const params = normalizePartialParams({
    style: inputText.includes("避坑") || inputText.includes("踩雷")
      ? "避坑"
      : inputText.includes("推荐") || inputText.includes("种草") || inputText.includes("情绪种草")
        ? "推荐"
        : inputText.includes("记录") || inputText.includes("日常") || inputText.includes("本地生活")
          ? "记录"
          : inputText.includes("测评") || inputText.includes("亲测") || inputText.includes("真人出镜") || inputText.includes("真人体验")
            ? "测评"
            : undefined,
    tone: inputText.includes("网感")
      || inputText.includes("年轻")
      || inputText.includes("说人话")
      || inputText.includes("大学生")
      || inputText.includes("学生")
      || inputText.includes("嘴毒")
      || inputText.includes("毒一点")
      || inputText.includes("尖锐")
      || inputText.includes("抽象")
      || inputText.includes("互联网")
      ? "网感"
      : inputText.includes("文艺") || inputText.includes("简约") || inputText.includes("慢生活")
        ? "文艺"
        : inputText.includes("理性") || inputText.includes("客观") || inputText.includes("清单") || inputText.includes("攻略") || inputText.includes("干货")
          ? "理性"
          : inputText.includes("真实") || inputText.includes("避坑") || inputText.includes("测评")
            ? "真实"
            : undefined,
  });
  const intent = /换一批|再来|换个|刷新|重新来一组|另一个|另一版/.test(inputText)
    ? "refresh"
    : /生成|做一个|帮我做|新方案|起号/.test(inputText)
      ? "generate"
      : "refine";

  return { intent, params };
}

function normalizeIntent(value: Partial<ParsedIntent>): ParsedIntent {
  const intents: ParsedIntent["intent"][] = ["generate", "refine", "refresh"];
  return {
    intent: value.intent && intents.includes(value.intent) ? value.intent : "refine",
    params: normalizePartialParams(value.params ?? {}),
  };
}

function normalizePartialParams(params: Partial<StructuredParams>): Partial<StructuredParams> {
  const styles: StructuredParams["style"][] = ["测评", "避坑", "推荐", "记录"];
  const tones: StructuredParams["tone"][] = ["真实", "网感", "文艺", "理性"];

  return {
    style: params.style && styles.includes(params.style) ? params.style : undefined,
    tone: params.tone && tones.includes(params.tone) ? params.tone : undefined,
  };
}

function mergeParams(
  oldParams: StructuredParams,
  newParams: Partial<StructuredParams>,
): StructuredParams {
  return {
    style: newParams.style || (newParams.tone === "理性" ? "测评" : oldParams.style) || defaultParams.style,
    tone: newParams.tone || oldParams.tone || defaultParams.tone,
  };
}

function buildMappedUserRequest(messageText: string) {
  const cleanMessage = messageText.trim();
  const directionText = cleanMessage
    .replace(/高级一点|高级些|更高级|尖锐一点|尖锐些|像朋友一点|朋友一点|真实一点|更真实|网感一点|更网感|简约文艺|文艺一点|更文艺/g, "")
    .replace(/[，。、“”\s]+$/g, "")
    .trim();
  const semantics = semanticToneMapping(cleanMessage);
  const parts = [
    directionText ? `内容需求：${directionText}` : "",
    semantics ? `风格语义：${semantics}` : "",
  ].filter(Boolean);

  return parts.join("\n");
}

function semanticToneMapping(input: string) {
  const semantics: string[] = [];

  if (/高级一点|高级些|更高级/.test(input)) {
    semantics.push("克制表达", "审美感", "空间感受", "安静感");
  }

  if (/尖锐一点|尖锐些/.test(input)) {
    semantics.push("增强真实感", "增加直接性", "怀疑视角", "反套路视角", "筛选感", "去滤镜感", "少一点文艺抒情", "更有观点");
  }

  if (/像朋友一点|朋友一点/.test(input)) {
    semantics.push("口语感", "熟人感", "轻松表达", "熟路建议", "真实提醒");
  }

  if (/真实一点|更真实/.test(input)) {
    semantics.push("减少包装感", "增强生活感", "住后反馈", "具体细节");
  }

  if (/网感一点|更网感/.test(input)) {
    semantics.push("口语节奏", "轻松表达", "更像真实小红书用户", "朋友式建议", "可以嘴碎", "可以抽象一点");
  }

  if (/简约文艺|文艺一点|更文艺/.test(input)) {
    semantics.push("克制表达", "居住氛围", "空间感受", "生活气息", "安静感", "城市情绪");
  }

  if (/大学生|学生|宿舍|下课|考试周|周末特种兵/.test(input)) {
    semantics.push("大学生口吻", "更随意", "更冲动", "预算感", "周末特种兵", "不要太像职业博主");
  }

  if (/男生|直男|普通男生|男生感/.test(input)) {
    semantics.push("普通男生感", "短句", "随意", "不精致", "少一点氛围感");
  }

  if (/普通人|普通一点|别像博主|不要像博主/.test(input)) {
    semantics.push("普通人感", "不职业", "不包装", "可以不完美", "像随手写的账号");
  }

  if (/周末.*乱跑|总乱跑|乱跑的人|周末出门|周末高铁/.test(input)) {
    semantics.push("周末乱跑", "临时出门", "高铁站", "朋友出游", "不要散文化");
  }

  if (/松弛|懒|低能量|社畜|打工人/.test(input)) {
    semantics.push("松弛感", "可以懒一点", "可以低能量", "更接地气", "不要高级感优先");
  }

  return Array.from(new Set(semantics)).join("、");
}

function conversationalIntentRefresh(input: string) {
  const directions: string[] = [];

  if (/有趣一点|有意思一点|更有趣|好玩一点/.test(input)) {
    directions.push("表达节奏更轻快", "句子更有转折", "观察角度更有生活小反差");
  }

  if (/像朋友聊天|朋友聊天|像朋友说话|别太正式/.test(input)) {
    directions.push("减少功能介绍感", "增加随口提醒感", "多用生活片段开头");
  }

  if (/不要太营销|别太营销|少点营销|不营销/.test(input)) {
    directions.push("减少推荐口吻", "增加真实犹豫感", "用具体住处细节承接表达");
  }

  if (/再生活化一点|生活化一点|更生活化/.test(input)) {
    directions.push("增加日常习惯", "增加房间里的具体场景", "语言更像真实账号日常更新");
  }

  if (/尖锐一点|尖锐些/.test(input)) {
    directions.push("增加怀疑视角", "增加去滤镜感", "表达更像先筛选再推荐");
  }

  if (/文艺一点|简约文艺|更文艺/.test(input)) {
    directions.push("增加空间感受", "增加安静感", "语言更克制");
  }

  if (!directions.length) return "";

  return `本轮重新起笔方向：${Array.from(new Set(directions)).join("、")}`;
}

function buildPersonaContext({
  previousContext,
  messageText,
  mode,
  input,
  personaState,
}: {
  previousContext?: string;
  messageText: string;
  mode: AccountCopyRequestMode;
  input: AccountStarterInput;
  personaState?: PersonaState;
}) {
  const inputContext = [
    input.identity,
    input.appearanceMode,
    input.mainDirection,
    input.contentStyle,
    input.destination ? `目的地：${input.destination}` : "",
    input.targetUsers.length ? `目标人群：${input.targetUsers.join("、")}` : "",
  ].filter(Boolean).join(" / ");

  const cleanMessage = messageText.trim();
  const mappedRequest = buildMappedUserRequest(cleanMessage);
  const refreshIntent = conversationalIntentRefresh(cleanMessage);
  const baseContext = stripRuntimePersonaContext(previousContext)
    || `首页核心需求：${mappedRequest || "生成账号人格"}\n表单上下文：${inputContext}`;
  const personaStateText = formatPersonaStateForContext(normalizePersonaState(personaState));
  const stateContext = personaStateText === "未建立"
    ? ""
    : `\n当前人格维度：${personaStateText}`;

  if (mode === "refine" && cleanMessage) {
    const refineContext = [
      mappedRequest ? `本轮风格调整：${mappedRequest}` : "",
      refreshIntent,
    ].filter(Boolean).join("\n");
    return `${baseContext}${refineContext ? `\n${refineContext}` : ""}${stateContext}`.slice(-1200);
  }

  if (mode === "refresh") {
    return `${baseContext}${stateContext}\n当前动作：换一批，允许探索新方向，但必须保留核心需求。`.slice(-1200);
  }

  return `首页核心需求：${cleanMessage || "生成账号人格"}\n表单上下文：${inputContext}${stateContext}`.slice(-1200);
}

function stripRuntimePersonaContext(context?: string) {
  return context
    ?.replace(/\n当前人格维度：.*$/gm, "")
    .replace(/\n当前动作：.*$/gm, "")
    .trim();
}

function generatePlan(
  params: StructuredParams,
  baseInput: AccountStarterInput,
  userText: string,
  accountCards: AccountCard[],
  personaContext: string,
) {
  console.log("🔥 重新生成方案", Date.now());
  const nextInput = deriveInputFromParams(baseInput, params, userText);
  const baseReport = generateAccountStarterReport(nextInput);
  const template = buildPlanTemplate(params, accountCards, personaContext);
  console.log(
    "🔥 generatePlan accountCards",
    JSON.stringify(accountCards, null, 2),
  );
  console.log(
    "🔥 template.accountCards",
    JSON.stringify(template.accountCards, null, 2),
  );

  const report: AccountStarterReport = {
    ...baseReport,
    strategySummary: {
      ...baseReport.strategySummary,
      route: template.routeName,
      problem: template.coreLine,
      basis: `${nextInput.identity} / ${nextInput.appearanceMode} / ${params.style} / ${params.tone}`,
      note: template.note,
    },
    accountRoute: {
      positioning: template.contentDirection,
      boundary: template.boundary,
      avoid: template.avoid,
    },
    homepage: {
      ...baseReport.homepage,
      accountShape: template.routeName,
      oneLinePositioning: template.coreLine,
      memoryPoint: template.memoryPoint,
      nicknames: template.nicknames,
      nicknameGroups: [{ title: `${template.styleLabel}昵称`, items: template.nicknames }],
      nicknameVariants: [
        [{ title: `${template.styleLabel}昵称`, items: template.nicknames }],
        [{ title: "口语化昵称", items: template.altNicknames }],
      ],
      bioOptions: template.introLines.map((line, index) => ({
        title: `简介${index + 1}`,
        text: line,
      })),
      bioVariants: [
        template.introLines.map((line, index) => ({ title: `简介${index + 1}`, text: line })),
        template.altIntroLines.map((line, index) => ({ title: `简介${index + 1}`, text: line })),
      ],
      accountCards,
    },
    columns: template.columns.map((title) => ({
      title,
      purpose: `用「${title}」承接用户对${template.stylePurposeLabel}内容的判断需求。`,
      examples: [
        `${title}：先看这几个判断点`,
        `${title}：哪些情况不建议选`,
      ],
    })),
    launchPlan: baseReport.launchPlan.map((stage, index) => ({
      ...stage,
      goal: template.launchGoals[index] ?? stage.goal,
      examples: template.exampleTitles.slice(index * 2, index * 2 + 3),
    })),
    templates: baseReport.templates.map((item, index) => ({
      ...item,
      title: template.templateTitles[index] ?? item.title,
      scenario: template.templateScenarios[index] ?? item.scenario,
      structure: template.templateStructures[index] ?? item.structure,
    })),
  };

  return { input: nextInput, content: report };
}

function deriveInputFromParams(
  baseInput: AccountStarterInput,
  params: StructuredParams,
  userText: string,
) {
  const nextInput: AccountStarterInput = { ...baseInput };

  if (params.style === "避坑") {
    nextInput.mainDirection = "住宿避坑";
    nextInput.contentStyle = "真实避坑";
  }

  if (params.style === "测评") {
    nextInput.identity = "旅行体验者";
    nextInput.appearanceMode = "真人体验";
  }

  if (params.style === "推荐") {
    nextInput.mainDirection = "民宿推荐";
  }

  if (params.style === "记录") {
    nextInput.identity = "本地生活号";
    nextInput.mainDirection = "城市漫游";
  }

  if (params.tone === "网感" || params.tone === "文艺") {
    nextInput.contentStyle = "情绪种草";
  }

  if (params.tone === "理性") {
    nextInput.contentStyle = "攻略干货";
  }

  if (params.tone === "真实") {
    nextInput.appearanceMode = "现场实拍";
  }

  if (/情侣/.test(userText) && !nextInput.targetUsers.includes("情侣出游")) {
    nextInput.targetUsers = [...nextInput.targetUsers, "情侣出游"].slice(0, 4);
  }

  if (/自驾/.test(userText) && !nextInput.targetUsers.includes("自驾出游")) {
    nextInput.targetUsers = [...nextInput.targetUsers, "自驾出游"].slice(0, 4);
  }

  nextInput.destination = "";

  return nextInput;
}

function buildPlanTemplate(
  params: StructuredParams,
  generatedCards: AccountCard[],
  personaContext: string,
) {
  const style = params.style;
  const tone = params.tone;
  console.log("生成卡片数量:", generatedCards.length);
  console.log("卡片内容:", generatedCards);
  const generatedNicknames = generatedCards.map((card) => card.nickname);
  const generatedIntroLines = generatedCards.flatMap((card) => card.description).slice(0, 3);
  const alternateIntroLines = generatedCards.slice(1).flatMap((card) => card.description).slice(0, 3);

  const baseByStyle = {
    避坑: {
      styleLabel: "真人感",
      routeName: "住宿避坑指南型账号",
      coreLine: "帮普通人少花冤枉钱，避开照骗和不适合自己的住处。",
      memoryPoint: "把不推荐理由讲清楚，让用户下单前有判断。",
      boundary: "围绕住宿选择、订房风险、区域差异和真实入住体验做判断。",
      avoid: "不要只做漂亮种草，要明确哪些人不适合、哪些情况要谨慎。",
      columns: ["订房前必看", "真实避坑", "区域判断"],
      exampleTitles: [
        "住宿别急着下单，先看这 3 点",
        "这些房型不一定适合你",
        "真实体验：优点和坑点都说清",
        "订房前，一定确认这些细节",
        "住宿避坑清单：收藏这一篇",
        "哪些人不适合住热门民宿",
      ],
    },
    测评: {
      styleLabel: "真人感",
      routeName: "真实民宿测评型账号",
      coreLine: "用亲身体验和清晰标准，把每一次住宿值不值得讲明白。",
      memoryPoint: "用亲测细节建立信任，帮用户快速判断值不值得住。",
      boundary: "围绕入住体验、位置交通、价格区间和优缺点对比展开。",
      avoid: "不要只给情绪评价，要提供可验证的细节和结论。",
      columns: ["真实测评", "价格位置", "入住细节"],
      exampleTitles: [
        "我住了这家民宿，真实感受是这样",
        "民宿测评：位置、价格、体验一次说清",
        "值不值得住？先看这些细节",
        "亲测后发现，这类房源更适合这些人",
        "入住复盘：优点和缺点都在这里",
        "下一篇继续测不同价位民宿",
      ],
    },
    推荐: {
      styleLabel: "真人感",
      routeName: "朋友推荐型账号",
      coreLine: "专门分享真正想二刷、也愿意推荐给朋友的小众住处。",
      memoryPoint: "用场景和人群做推荐，让用户像问朋友一样做选择。",
      boundary: "围绕适合谁、什么场景、怎么选和替代方案做推荐。",
      avoid: "不要做泛泛合集，要说明推荐理由和适合人群。",
      columns: ["适合谁住", "场景推荐", "好住清单"],
      exampleTitles: [
        "第一次出发，这类民宿更省心",
        "适合情侣住的民宿怎么选",
        "好住清单：按场景直接选",
        "朋友来问，我会这样推荐住宿",
        "民宿不是越火越好，先看适合谁",
        "下一期整理周末放松住处",
      ],
    },
    记录: {
      styleLabel: "真人感",
      routeName: "本地生活记录型账号",
      coreLine: "用长期真实住感，记录不同城市里的生活状态。",
      memoryPoint: "用本地视角和长期更新形成稳定可信的住宿地图。",
      boundary: "围绕区域、街区、周边生活和长期观察做内容。",
      avoid: "不要做一次性攻略，要保持本地感和持续更新。",
      columns: ["本地区域", "慢游路线", "住处观察"],
      exampleTitles: [
        "本地人会怎么选住宿区域",
        "这些街区适合慢慢住几天",
        "周边住处观察：交通和生活感",
        "第一次来，住这里更有本地感",
        "住宿区域差异，一篇讲清",
        "之后持续更新本地住处清单",
      ],
    },
  }[style];
  const toneSummary = getToneSummary(tone);

  return {
    ...baseByStyle,
    stylePurposeLabel: style,
    accountCards: generatedCards,
    nicknames: generatedNicknames,
    altNicknames: shuffleList(generatedNicknames),
    introLines: generatedIntroLines,
    altIntroLines: alternateIntroLines.length ? alternateIntroLines : generatedIntroLines,
    note: `${toneSummary.note} 人格上下文：${personaContext}`,
    contentDirection: `${baseByStyle.routeName}，整套表达偏${tone}，内容方向为${style}。人格起点：${personaContext}`,
    templateTitles: [`${style}开头模板`, `${tone}表达模板`, `${style}结构模板`],
    templateScenarios: [
      "适合用来讲住宿选择的核心判断。",
      `适合把内容语气调整为${tone}风格。`,
      `适合沉淀可复用的${style}发布结构。`,
    ],
    templateStructures: [
      ["先给结论", "说明适合谁", "列判断点", "给行动建议"],
      ["一句口语开场", "真实细节", "反向提醒", "轻量总结"],
      ["场景", "问题", "判断标准", "收藏理由"],
    ],
    launchGoals: [
      `让用户知道这个账号专门解决${style}内容怎么判断。`,
      `用${style}视角建立信任，明确内容标准和选择依据。`,
      "把高反馈内容沉淀成固定栏目，持续更新选择建议。",
    ],
  };
}

const TRUE_PERSON_NICKNAMES = [
  "凤梨味的菠萝",
  "桃桃乌龙冰",
  "半熟芝士卷",
  "小羊睡不醒",
  "阿圆乱跑中",
  "阿桃不想动",
  "不会翻面的鱼",
  "蓝莓汽水瓶",
  "正在缓冲中",
  "风在加载中",
  "白桃没熟透",
  "小许不着急",
  "七喜不加冰",
  "小狗不营业",
  "冰镇杨梅汁",
  "阿北还没醒",
];

const TRUE_PERSON_DESCRIPTIONS = [
  "现在住外面更看重隔音",
  "很多网红民宿真的只适合拍照",
  "订房前翻差评已经成习惯",
  "最近开始重新喜欢老酒店",
  "太新的网红民宿反而不太敢住",
  "现在订房会先看最低分",
  "太软的床第二天真的难受",
  "房间香薰味太重会扣分",
  "酒店反而越住越顺眼",
  "很多民宿照片像另一个地方",
  "现在对隔音差有点PTSD",
  "滤镜太重的房间会先劝退",
];

const PERSONA_ANCHORS = [
  "19岁开始一个人旅行",
  "经常为了住的地方换城市",
  "比起景点更容易记住房子",
  "住外面久了开始挑生活感",
  "有时候会为了窗景多住一天",
  "这几年基本都在到处乱住",
  "最近几年一直在慢慢住不同城市",
  "拖着箱子换地方已经很熟练",
  "住过太多看图还行的地方",
  "有时候订房比排行程还认真",
  "对城市的记忆经常从房间开始",
  "比起打卡更在意晚上睡得怎么样",
  "看到包装太重的地方会先警惕",
  "偶尔会记一些还想再住的地方",
];

const SEMANTIC_BUCKETS = {
  roomSensitivity: ["隔音", "采光", "床", "房间味道", "卫生", "空调", "香薰味"],
  antiFilter: ["滤镜", "首页图", "照骗", "网红民宿", "网图", "照片"],
  travelLifestyle: ["拖箱子", "乱跑", "换城市", "在路上", "到处跑"],
  emotionalTravel: ["慢慢逛", "生活感", "老城区", "小地方", "街区"],
  realExperience: ["差评", "踩雷", "最低分", "评论区", "住过"],
} as const;

type SemanticBucket = keyof typeof SEMANTIC_BUCKETS;

const SEMANTIC_BUCKET_ORDER = Object.keys(SEMANTIC_BUCKETS) as SemanticBucket[];

const SEMANTIC_BUCKET_ANCHORS: Record<SemanticBucket, string[]> = {
  roomSensitivity: ["隔音", "床", "房间味道"],
  antiFilter: ["滤镜", "网图", "首页图"],
  travelLifestyle: ["换城市", "拖箱子", "在路上"],
  emotionalTravel: ["生活感", "老城区", "小地方"],
  realExperience: ["差评", "最低分", "评论区"],
};

async function generateAccountCardSet(
  params: StructuredParams,
  options: {
    mode: AccountCopyRequestMode;
    personaContext: string;
    input?: AccountStarterInput;
    personaState?: PersonaState;
    personaSemanticState?: PersonaSemanticState;
    userRequirement?: string;
    currentCards?: AccountCard[];
    generationHistory?: HistoryItem[];
  },
) {
  const cardTypes = getCardTypesForParams(params);
  const history = options.generationHistory ?? [];
  const expressionProfile = getPersonaExpressionProfile(params, options.personaContext, options.input);
  const personaWorlds = getActivatedPersonaWorlds(params, options.personaContext, options.input, expressionProfile);
  const languageStyleProfile = getLanguageStyleProfile(expressionProfile);
  const topicBiasProfile = getTopicBiasProfile(expressionProfile);
  const accountArchetypes = getAccountArchetypes(params, options.mode, options.personaContext, history);
  const personArchetypes = getPersonArchetypes(params, options.mode, options.personaContext, personaWorlds, expressionProfile);
  const cardPersonaOffsets = cardTypes.map((_, index) => getCardPersonaOffset(expressionProfile, index));
  const speakingModes = cardTypes.map((_, index) => getCardSpeakingMode(expressionProfile, index));
  const nicknameGroups = getNicknameGroups(params, options.mode, personaWorlds, speakingModes, cardPersonaOffsets);
  const lifeContexts = cardTypes.map((_, index) => (
    generateLifeContext(
      params,
      index,
      options.input,
      options.personaContext,
      getPersonaWorldForCard(personaWorlds, index),
      accountArchetypes[index],
      expressionProfile,
    )
  ));
  const realLifeExpressionFragments = cardTypes.map((_, index) => (
    getRealLifeExpressionFragments(
      params,
      index,
      lifeContexts[index],
      personArchetypes[index],
      getPersonaWorldForCard(personaWorlds, index),
      history,
      topicBiasProfile,
    )
  ));
  const fallbackPersonaState = normalizePersonaState(options.personaState);
  const fallbackPersonaSemanticState = normalizePersonaSemanticState(options.personaSemanticState);

  try {
    const maxAttempts = 2;
    let latestValidCopies: GeneratedAccountCopy[] | null = null;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const promptHistory: HistoryItem[] = latestValidCopies
        ? [
            ...history,
            ...latestValidCopies.map((copy) => ({
              style: copy.style,
              nickname: copy.nickname,
              description: copy.description,
            })),
          ]
        : history;
      const generatedCopies = await Promise.all(
        cardTypes.map(async (type, index) => {
          const currentCard = options.currentCards?.[index];
          const personaContext = appendPersonaExpressionContext(
            appendRealLifeExpressionContext(
              options.personaContext,
              realLifeExpressionFragments[index],
            ),
            speakingModes[index],
            cardPersonaOffsets[index],
          );
          const response = await fetch("/api/generate-account-copy", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              style: type,
              tone: params.tone,
              refreshKey: `${params._refreshKey ?? Date.now()}-${attempt}-${index}`,
              mode: options.mode,
              personaContext,
              personaSeed: getPersonaSeed(
                params,
                index,
                personArchetypes[index],
                accountArchetypes[index],
                getPersonaWorldForCard(personaWorlds, index),
                expressionProfile,
              ),
              personArchetype: personArchetypes[index],
              nicknameGroup: nicknameGroups[index],
              languageStyleProfile,
              personaState: options.personaState,
              personaSemanticState: options.personaSemanticState,
              userRequirement: options.userRequirement,
              generationHistory: promptHistory,
              currentCopy: currentCard
                ? {
                    nickname: currentCard.nickname,
                    description: currentCard.description,
                  }
                : undefined,
            }),
          });

          if (!response.ok) {
            const errorBody = await response.text().catch(() => "");
            console.error("Doubao API route failed:", {
              status: response.status,
              body: errorBody,
            });
            throw new Error("Doubao API unavailable");
          }

          const data = await response.json();
          if (data?.success === false) {
            console.error("Doubao API unavailable:", data);
            throw new Error(data.error || "Doubao API unavailable");
          }

          return normalizeGeneratedAccountCopy(data, type);
        }),
      );

      if (generatedCopies.some((copy) => !copy)) {
        console.warn("USING FALLBACK GENERATION: disabled because generated copy normalization failed");
        throw new Error("Doubao API unavailable");
      }

      const validCopies = generatedCopies.filter((copy): copy is GeneratedAccountCopy => Boolean(copy));
      // diversifySemanticBuckets() 暂停：避免把四张卡压回固定住宿语义池。
      const diversifiedCopies = validCopies;
      // const diversifiedCopies = diversifySemanticBuckets(validCopies);
      latestValidCopies = diversifiedCopies;

      if (isCopySetTooSimilar(diversifiedCopies, history)) {
        console.log("⚠️ 四张卡片相似度过高，重新生成");
        continue;
      }

      const accountCards = createAccountCardsFromCopies(diversifiedCopies, personArchetypes, nicknameGroups, accountArchetypes);

      console.log("最终卡片数据:", accountCards);
      return {
        accountCards,
        personaState: getResponsePersonaState(diversifiedCopies, fallbackPersonaState),
        personaSemanticState: getResponsePersonaSemanticState(diversifiedCopies, fallbackPersonaSemanticState),
      };
    }

    if (latestValidCopies) {
      const accountCards = createAccountCardsFromCopies(latestValidCopies, personArchetypes, nicknameGroups, accountArchetypes);
      console.log("最终卡片数据:", accountCards);
      return {
        accountCards,
        personaState: getResponsePersonaState(latestValidCopies, fallbackPersonaState),
        personaSemanticState: getResponsePersonaSemanticState(latestValidCopies, fallbackPersonaSemanticState),
      };
    }

    console.warn("USING FALLBACK GENERATION: disabled because all generation attempts failed");
    throw new Error("Doubao API unavailable");
  } catch (error) {
    console.warn("USING FALLBACK GENERATION: disabled", error);
    throw error instanceof Error ? error : new Error("Doubao API unavailable");
  }
}

function createAccountCardsFromCopies(
  copies: GeneratedAccountCopy[],
  archetypes: PersonArchetype[],
  nicknameGroups: NicknameGroup[],
  accountArchetypes: AccountArchetype[],
): AccountCard[] {
  return copies.map((copy, index) => ({
    id: createId("card"),
    styleLabel: accountArchetypes[index]?.name ?? nicknameGroups[index]?.name ?? "真实用户",
    nickname: copy.nickname,
    hook: accountArchetypes[index]?.purpose ?? `${archetypes[index]?.vibe ?? "真人感"} · ${archetypes[index]?.speaking ?? "自然说话"}`,
    description: copy.description,
  }));
}

function getPersonaAnchorsForBatch(
  params: StructuredParams,
  mode: AccountCopyRequestMode,
  personaContext: string,
  history: HistoryItem[],
) {
  const sourceText = `${personaContext} ${params.style} ${params.tone}`;
  const historyText = history.flatMap((item) => item.description).join(" ");
  const unusedAnchors = PERSONA_ANCHORS.filter((anchor) => !historyText.includes(anchor));
  const anchors = unusedAnchors.length >= 4 ? unusedAnchors : PERSONA_ANCHORS;
  const preferredAnchors = getPreferredPersonaAnchors(anchors, sourceText);
  const orderedAnchors = [
    ...preferredAnchors,
    ...anchors.filter((anchor) => !preferredAnchors.includes(anchor)),
  ];
  const seed = mode === "refresh" && typeof params._refreshKey === "number"
    ? params._refreshKey
    : Date.now() + Math.floor(Math.random() * 100000);
  const offset = Math.abs(Math.floor(seed / 97)) % orderedAnchors.length;

  return [0, 1, 2, 3].map((index) => orderedAnchors[(offset + index * 3) % orderedAnchors.length]);
}

function getPreferredPersonaAnchors(anchors: string[], sourceText: string) {
  if (/嘴毒|毒一点|尖锐|犀利|敢说|网感|年轻|互联网/.test(sourceText)) {
    return anchors.filter((anchor) => /包装|看图|警惕|睡得/.test(anchor));
  }

  if (/文艺|慢生活|松弛|留白|窗景|老城/.test(sourceText)) {
    return anchors.filter((anchor) => /窗景|慢慢|城市|记住|生活感/.test(anchor));
  }

  if (/博主|账号|起号|个人IP|经营/.test(sourceText)) {
    return anchors.filter((anchor) => /几年|偶尔|再住|记住/.test(anchor));
  }

  if (/男生|随意|不精致|口语/.test(sourceText)) {
    return anchors.filter((anchor) => /箱子|到处|换地方|睡得/.test(anchor));
  }

  return [];
}

function distributePersonaAnchors(copies: GeneratedAccountCopy[], anchors: string[]) {
  const usedAnchors = new Set<string>();

  return copies.map((copy, index) => {
    if (hasPersonaAnchor(copy.description)) return copy;

    const anchor = pickPersonaAnchor(anchors, usedAnchors, index);
    if (!anchor) return copy;

    usedAnchors.add(anchor);
    return {
      ...copy,
      description: blendPersonaAnchor(copy.description, anchor, index),
    };
  });
}

function distributePersonaAnchorsToCards(cards: AccountCard[], anchors: string[]) {
  const anchoredCopies = distributePersonaAnchors(cards.map((card, index) => ({
    style: CARD_TYPES[index % CARD_TYPES.length],
    nickname: card.nickname,
    description: card.description,
  })), anchors);

  return cards.map((card, index) => ({
    ...card,
    description: anchoredCopies[index]?.description ?? card.description,
  }));
}

function pickPersonaAnchor(anchors: string[], usedAnchors: Set<string>, index: number) {
  const available = anchors.filter((anchor) => !usedAnchors.has(anchor));
  if (!available.length) return undefined;
  return available[index % available.length];
}

function hasPersonaAnchor(description: string[]) {
  const text = description.join(" ");
  return /19岁|这几年|最近几年|经常.*(旅行|换|住)|有时候.*(窗景|订房)|比起.*(景点|打卡)|拖着箱子|一个人旅行|到处乱住/.test(text);
}

function blendPersonaAnchor(description: string[], anchor: string, seed: number) {
  if (description.some((line) => line.includes(anchor))) return description;

  const targetIndex = getPersonaAnchorLineIndex(description, seed);
  return description.map((line, index) => (index === targetIndex ? anchor : line)).slice(0, 3);
}

function getPersonaAnchorLineIndex(description: string[], seed: number) {
  const scored = description.map((line, index) => ({
    index,
    score: getLinePersonaScore(line) + (index === seed % 3 ? 0.25 : 0),
  }));
  scored.sort((a, b) => a.score - b.score);
  return scored[0]?.index ?? 0;
}

function getLinePersonaScore(line: string) {
  let score = 0;
  if (/我|自己|19岁|这几年|最近几年|经常|有时候|比起|开始|习惯|越来越/.test(line)) score += 2;
  if (getPrimarySemanticBucket([line])) score += 1;
  if (line.length <= 10) score += 0.5;
  return score;
}

function diversifySemanticBuckets(copies: GeneratedAccountCopy[]) {
  const usedBuckets = new Set<SemanticBucket>();

  return copies.map((copy, index) => {
    const primaryBucket = getPrimarySemanticBucket(copy.description);
    if (!primaryBucket) return copy;

    if (!usedBuckets.has(primaryBucket)) {
      usedBuckets.add(primaryBucket);
      return copy;
    }

    const targetBucket = pickUnusedSemanticBucket(usedBuckets, primaryBucket, index);
    if (!targetBucket) return copy;

    const description = replaceSemanticBucketKeyword(copy.description, primaryBucket, targetBucket, index);
    usedBuckets.add(getPrimarySemanticBucket(description) ?? targetBucket);
    return { ...copy, description };
  });
}

function diversifySemanticCardBuckets(cards: AccountCard[]) {
  const diversifiedCopies = diversifySemanticBuckets(cards.map((card, index) => ({
    style: CARD_TYPES[index % CARD_TYPES.length],
    nickname: card.nickname,
    description: card.description,
  })));

  return cards.map((card, index) => ({
    ...card,
    description: diversifiedCopies[index]?.description ?? card.description,
  }));
}

function getPrimarySemanticBucket(description: string[]) {
  const text = description.join(" ");
  return SEMANTIC_BUCKET_ORDER.find((bucket) => (
    SEMANTIC_BUCKETS[bucket].some((keyword) => text.includes(keyword))
  ));
}

function pickUnusedSemanticBucket(
  usedBuckets: Set<SemanticBucket>,
  currentBucket: SemanticBucket,
  index: number,
) {
  const available = SEMANTIC_BUCKET_ORDER.filter((bucket) => bucket !== currentBucket && !usedBuckets.has(bucket));
  if (!available.length) return undefined;
  return available[index % available.length];
}

function replaceSemanticBucketKeyword(
  description: string[],
  sourceBucket: SemanticBucket,
  targetBucket: SemanticBucket,
  seed: number,
) {
  const targetAnchor = pickSemanticAnchor(targetBucket, seed);
  return description.map((line) => replaceSemanticKeywordInLine(line, sourceBucket, targetAnchor));
}

function pickSemanticAnchor(bucket: SemanticBucket, seed: number) {
  const anchors = SEMANTIC_BUCKET_ANCHORS[bucket];
  return anchors[Math.abs(seed) % anchors.length];
}

function replaceSemanticKeywordInLine(line: string, sourceBucket: SemanticBucket, targetAnchor: string) {
  const replacements: Record<SemanticBucket, Array<[RegExp, string]>> = {
    roomSensitivity: [
      [/太软的床/g, makeSemanticPhrase(targetAnchor, "heavy")],
      [/隔音/g, targetAnchor],
      [/采光/g, targetAnchor],
      [/床/g, targetAnchor],
      [/房间味道/g, targetAnchor],
      [/卫生/g, targetAnchor],
      [/空调/g, targetAnchor],
      [/香薰味/g, targetAnchor],
    ],
    antiFilter: [
      [/网红民宿/g, targetAnchor],
      [/滤镜/g, targetAnchor],
      [/首页图/g, targetAnchor],
      [/照骗/g, targetAnchor],
      [/网图/g, targetAnchor],
      [/照片/g, targetAnchor],
    ],
    travelLifestyle: [
      [/拖箱子/g, targetAnchor],
      [/乱跑/g, targetAnchor],
      [/换城市/g, targetAnchor],
      [/在路上/g, targetAnchor],
      [/到处跑/g, targetAnchor],
    ],
    emotionalTravel: [
      [/慢慢逛/g, targetAnchor],
      [/生活感/g, targetAnchor],
      [/老城区/g, targetAnchor],
      [/小地方/g, targetAnchor],
      [/街区/g, targetAnchor],
    ],
    realExperience: [
      [/差评/g, targetAnchor],
      [/踩雷/g, targetAnchor],
      [/最低分/g, targetAnchor],
      [/评论区/g, targetAnchor],
      [/住过/g, targetAnchor],
    ],
  };

  for (const [pattern, replacement] of replacements[sourceBucket]) {
    if (pattern.test(line)) return line.replace(pattern, replacement);
  }

  return line;
}

function makeSemanticPhrase(anchor: string, mode: "heavy") {
  if (mode !== "heavy") return anchor;
  if (anchor === "滤镜" || anchor === "网图" || anchor === "首页图") return `${anchor}太重`;
  if (anchor === "换城市" || anchor === "拖箱子" || anchor === "在路上") return `${anchor}太频繁`;
  if (anchor === "生活感" || anchor === "老城区" || anchor === "小地方") return `${anchor}太弱`;
  if (anchor === "差评" || anchor === "最低分" || anchor === "评论区") return `${anchor}太多`;
  return anchor;
}

function generateLocalAccountCardSet(
  params: StructuredParams,
  archetypes = getPersonArchetypes(params, "generate"),
  nicknameGroups = getNicknameGroups(params, "generate"),
  accountArchetypes = getAccountArchetypes(params, "generate", "", []),
) {
  return getCardTypesForParams(params).map((type, index) =>
    generateAccountCard({
      ...params,
      style: type,
      accountArchetype: accountArchetypes[index],
      personArchetype: archetypes[index],
      nicknameGroup: nicknameGroups[index],
      random: Math.random(),
    }),
  );
}

function generateAccountCard(params: StructuredParams & {
  random: number;
  accountArchetype?: AccountArchetype;
  personArchetype?: PersonArchetype;
  nicknameGroup?: NicknameGroup;
}) {
  const baseRandom = (params.random + ((params._refreshKey ?? Date.now()) % 100000) / 100000) % 1;
  const archetype = params.personArchetype ?? PERSON_ARCHETYPES[0];
  const nicknameGroup = params.nicknameGroup ?? NICKNAME_GROUPS[0];
  const shuffledDescriptions = params.accountArchetype
    ? getFallbackDescriptionsForAccountArchetype(params.accountArchetype, baseRandom)
    : shuffleList(TRUE_PERSON_DESCRIPTIONS).slice(0, 3);

  return {
    id: createId("card"),
    styleLabel: params.accountArchetype?.name ?? nicknameGroup.name,
    nickname: randomPick(nicknameGroup.fallbacks.length ? nicknameGroup.fallbacks : TRUE_PERSON_NICKNAMES, baseRandom + 0.29),
    hook: params.accountArchetype?.purpose ?? `${archetype.vibe} · ${archetype.speaking}`,
    description: shuffledDescriptions,
  };
}

function getFallbackDescriptionsForAccountArchetype(accountArchetype: AccountArchetype, seed: number) {
  const fallbackMap: Record<string, string[]> = {
    "healing-atmosphere": [
      "有时候会为了一个窗景多待两天",
      "比起景点更喜欢住进有生活感的小地方",
      "最近开始慢慢记录路上的小住处",
    ],
    "real-guide": [
      "现在订房已经习惯先翻最低分",
      "有些推荐图真的只能看看",
      "越来越住不惯太包装的网红民宿",
    ],
    "aesthetic-space": [
      "对房间里的光线和气味会莫名认真",
      "有时候会因为一个空间记住一座城市",
      "比起豪华更在意房子的气质",
    ],
    "personal-ip": [
      "这几年基本都在拖着箱子乱跑",
      "比起景点更容易记住住过的地方",
      "最近开始认真记录路上的生活",
    ],
    "light-roast": [
      "太网红的地方现在会先犹豫",
      "有些民宿白天晚上像两个地方",
      "现在已经不太敢信首页图了",
    ],
  };
  const descriptions = fallbackMap[accountArchetype.id] ?? TRUE_PERSON_DESCRIPTIONS;
  const offset = Math.floor(seed * descriptions.length) % descriptions.length;

  return [0, 1, 2].map((index) => descriptions[(offset + index) % descriptions.length]);
}

function normalizeGeneratedAccountCopy(
  value: unknown,
  fallbackStyle: StructuredParams["style"],
): GeneratedAccountCopy | null {
  if (!value || typeof value !== "object") return null;

  const copy = value as Partial<GeneratedAccountCopy>;
  const style = copy.style && CARD_TYPES.includes(copy.style) ? copy.style : fallbackStyle;
  const nickname = typeof copy.nickname === "string" ? copy.nickname.trim() : "";
  const description = Array.isArray(copy.description)
    ? copy.description
        .filter((line): line is string => typeof line === "string" && Boolean(line.trim()))
        .map((line) => line.trim())
        .slice(0, 3)
    : [];

  if (!nickname || description.length !== 3) return null;

  return {
    style,
    nickname,
    description,
    personaState: normalizePersonaState(copy.personaState),
    personaSemanticState: normalizePersonaSemanticState(copy.personaSemanticState),
  };
}

function getResponsePersonaState(
  copies: GeneratedAccountCopy[],
  fallbackPersonaState: PersonaState,
) {
  return copies.find((copy) => Object.keys(copy.personaState ?? {}).length > 0)?.personaState
    ?? fallbackPersonaState;
}

function getResponsePersonaSemanticState(
  copies: GeneratedAccountCopy[],
  fallbackPersonaSemanticState: PersonaSemanticState,
) {
  return copies.find((copy) => copy.personaSemanticState)?.personaSemanticState
    ?? fallbackPersonaSemanticState;
}

function updateGenerationHistory(history: HistoryItem[], cards: AccountCard[]) {
  return [
    ...history,
    ...cards.map((card, index) => ({
      style: CARD_TYPES[index % CARD_TYPES.length],
      nickname: card.nickname,
      description: card.description,
    })),
  ].slice(-20);
}

function isCopySetTooSimilar(copies: GeneratedAccountCopy[], history: HistoryItem[]) {
  if (copies.some((copy) => containsBannedPhrase(copy))) return true;

  for (let index = 0; index < copies.length; index += 1) {
    const copy = copies[index];

    for (let nextIndex = index + 1; nextIndex < copies.length; nextIndex += 1) {
      if (isTooSimilar(copy, copies[nextIndex])) return true;
    }

    const relatedHistory = history.filter((item) => item.style === copy.style);
    if (relatedHistory.some((item) => isTooSimilar(copy, item))) return true;
  }

  return false;
}

const bannedPhrases = [
  "避坑指南",
  "测评本",
  "旅行日记",
  "研究所",
  "观察员",
  "推荐官",
  "小助手",
];

function containsBannedPhrase(copy: Pick<GeneratedAccountCopy, "nickname" | "description">) {
  const text = [copy.nickname, ...copy.description].join(" ");
  return bannedPhrases.some((phrase) => text.includes(phrase));
}

function isTooSimilar(
  a: Pick<GeneratedAccountCopy, "nickname" | "description">,
  b: Pick<HistoryItem, "nickname" | "description">,
) {
  const sameStarts = a.description.filter((line, index) => getStart(line) === getStart(b.description[index] ?? "")).length;
  const sameStructures = a.description.filter((line, index) => getStructure(line) === getStructure(b.description[index] ?? "")).length;
  const sameDescriptions = a.description.filter((line, index) => line === (b.description[index] ?? "")).length;
  const nicknameSame = a.nickname === b.nickname;
  const almostSameStructure = sameStructures === 3 && sameStarts >= 2;

  return nicknameSame || sameDescriptions === 3 || almostSameStructure;
}

function getStart(text: string) {
  return text.trim().slice(0, 2);
}

function getStructure(text: string) {
  return text
    .trim()
    .replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "")
    .replace(/我|你|他|她|它|们|房|住|店|民宿|城市|地方|朋友|旅行/g, "名")
    .replace(/很|更|最|太|不|会|想|能|要|先|再/g, "副")
    .slice(0, 10);
}

function randomPick<T>(list: T[], random = Math.random()) {
  const mixedRandom = (random + Math.random()) % 1;
  return list[Math.floor(mixedRandom * list.length)];
}

function shuffleList<T>(items: T[]) {
  return [...items].sort(() => Math.random() - 0.5);
}

function getToneSummary(tone: StructuredParams["tone"]) {
  return {
    真实: { note: "表达客观，少修饰词，多真实细节。" },
    网感: { note: "表达更口语、更直接，更适合快速扫读。" },
    文艺: { note: "表达更松弛，强调感受、片段和慢节奏。" },
    理性: { note: "表达更结构化，强调标准、对比和判断依据。" },
  }[tone];
}

function createAssistantReply(
  intent: ParsedIntent["intent"],
) {
  if (intent === "refresh") {
    return "给你换了一组新的表达气质 👇";
  }

  if (intent === "generate") {
    return "已根据你的方向整理了一组账号方案 👇";
  }

  return "已根据你的方向整理了一组账号方案 👇";
}
