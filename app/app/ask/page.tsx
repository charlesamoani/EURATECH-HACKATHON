"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bot, Loader2, MessageSquarePlus, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { useAppStore, type ChatMessage } from "@/store/useAppStore";
import { pickCopy, useMode, usePlan, useT } from "@/store/hooks";
import { allSteps, glossary } from "@/lib/content";
import { getFact, toShown } from "@/lib/facts";
import { retrieve, snippetsById, type RetrieveContext, type Snippet } from "@/lib/assistant/retrieve";
import { ASSISTANT_LANGS, followUpsFor, redFlagQuestion } from "@/lib/assistant/answer";
import { requestAiAnswer } from "@/lib/assistant/request";
import { fetchRuntimeConfig } from "@/lib/upload";
import { explainAvailable } from "@/lib/words/explain";
import { EqStatusChip, SourceChip } from "@/components/Chips";
import { HandOffBlock } from "@/components/HandOffBlock";
import { ConsentSheet } from "@/components/ConsentSheet";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { Profile } from "@/lib/contracts";

const newId = () => `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

function contextOf(p: Profile | null): RetrieveContext {
  return { journey: p?.journey, nationality: p?.nationality, locale: p?.language ?? "en" };
}

/** One piece of the answer, drawn from the registry: a word, a comparison, a step, a fact. */
function SnippetView({ s }: { s: Snippet }) {
  const t = useT();
  const mode = useMode();
  const plan = usePlan();
  if (s.kind === "term") {
    const term = glossary.find((g) => g.id === s.ref);
    if (!term) return null;
    return (
      <li className="rounded-xl bg-papier p-4">
        <p className="text-sm font-semibold text-none">{t("ask.kind.term")}</p>
        <p className="mt-0.5 font-display text-lg font-bold text-nuit">{term.fr}</p>
        <p className="mt-1 text-[15px] text-graphite">{pickCopy(term.plain, mode)}</p>
        <Link href={`/app/words?q=${encodeURIComponent(term.fr)}`} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-encre hover:underline">
          {t("ask.open.words")} <ArrowRight size={14} aria-hidden />
        </Link>
      </li>
    );
  }
  if (s.kind === "compare" || s.kind === "nocompare" || s.kind === "country-docs") {
    return (
      <li className="rounded-xl bg-papier p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-none">{t(s.kind === "country-docs" ? "ask.kind.docs" : "ask.kind.compare")}</p>
          {s.status && <EqStatusChip status={s.status} />}
        </div>
        <p className="mt-1 text-[15px] text-nuit">{s.text}</p>
        {s.sourceUrl && (
          <a href={s.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-encre hover:underline">
            {t("ask.source")}
          </a>
        )}
      </li>
    );
  }
  if (s.kind === "step") {
    const step = allSteps().find((x) => x.id === s.ref);
    if (!step) return null;
    const inPlan = plan.find((p) => p.id === step.id);
    return (
      <li className="rounded-xl bg-papier p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-none">{t(inPlan ? "ask.kind.step.yours" : "ask.kind.step")}</p>
          {inPlan && <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-graphite">{t(`task.status.${inPlan.status}`)}</span>}
        </div>
        <p className="mt-0.5 font-display text-lg font-bold text-nuit">{pickCopy(step.title, mode)}</p>
        <p className="mt-1 text-[15px] text-graphite">{pickCopy(step.why, mode)}</p>
        <Link href={`/app/step/${step.id}`} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-encre hover:underline">
          {t("ask.open.step")} <ArrowRight size={14} aria-hidden />
        </Link>
      </li>
    );
  }
  // fact
  const f = getFact(s.ref);
  if (!f) return null;
  return (
    <li className="rounded-xl bg-papier p-4">
      <p className="text-sm font-semibold text-none">{t("ask.kind.fact")}</p>
      <p className="mt-1 text-[15px] text-nuit">{f.statement}</p>
      <div className="mt-2">
        <SourceChip fact={toShown(f)} />
      </div>
    </li>
  );
}

function FollowUps({ items, onAsk }: { items: string[]; onAsk: (q: string) => void }) {
  const t = useT();
  if (!items.length) return null;
  return (
    <div>
      <p className="text-sm font-semibold text-none">{t("ask.followups")}</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {items.map((f) => (
          <li key={f}>
            <button type="button" onClick={() => onAsk(f)} className="min-h-10 rounded-full border border-brume bg-white px-3 text-left text-[15px] font-semibold text-nuit hover:border-encre">
              {f}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AnswerView({ m, ctx, onAsk, onAi, onRetry, aiState }: {
  m: ChatMessage;
  ctx: RetrieveContext;
  onAsk: (q: string) => void;
  onAi: () => void;
  onRetry: () => void;
  aiState: "unknown" | "off" | "needs-consent" | "on";
}) {
  const t = useT();
  const snippets = useMemo(() => (m.question ? snippetsById(m.question, ctx, m.snippetIds) : []), [m.question, ctx, m.snippetIds]);

  if (m.mode === "handoff") {
    return (
      <div className="space-y-3">
        <p className="text-[16px] text-nuit">{t("ask.handoff")}</p>
        <HandOffBlock stacked />
      </div>
    );
  }
  if (m.mode === "nothing") {
    return (
      <div className="space-y-3">
        <p className="text-[16px] text-nuit">{t("ask.nothing")}</p>
        <a href="https://www.france-services.gouv.fr" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-encre hover:underline">
          {t("ask.nothing.fs")} <ArrowRight size={14} aria-hidden />
        </a>
        <FollowUps items={m.followUps} onAsk={onAsk} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {m.mode === "ai" ? (
        <div className="rounded-xl border border-brume bg-white p-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-warn">
            <Sparkles size={14} aria-hidden /> {t("ask.ai.label")}
          </p>
          <p className="mt-2 whitespace-pre-line text-[16px] text-nuit">{m.text}</p>
        </div>
      ) : (
        <p className="text-[16px] text-nuit">{t("ask.rules.intro", { n: snippets.length })}</p>
      )}

      <div>
        <p className="text-sm font-bold uppercase tracking-wide text-none">{t(m.mode === "ai" ? "ask.ai.sources" : "ask.rules.sources")}</p>
        <ul className="mt-2 grid gap-2">
          {snippets.map((s) => (
            <SnippetView key={s.id} s={s} />
          ))}
        </ul>
      </div>

      {m.aiNote && (
        <p role="status" className="rounded-lg bg-warn-bg px-3 py-2 text-sm text-warn">
          {t(`ask.ainote.${m.aiNote}`)}
          {m.aiNote !== "off" && m.aiNote !== "invalid" && (
            <button type="button" onClick={onRetry} className="ml-2 inline-flex items-center gap-1 font-semibold underline">
              <RotateCcw size={13} aria-hidden /> {t("ask.retry")}
            </button>
          )}
        </p>
      )}
      {m.mode === "rules" && !m.aiNote && (aiState === "needs-consent" || aiState === "on") && (
        <button type="button" onClick={onAi} className={buttonVariants({ variant: "secondary", size: "sm" })}>
          <Sparkles size={14} aria-hidden /> {t("ask.ai.get")}
        </button>
      )}

      <FollowUps items={m.followUps} onAsk={onAsk} />
    </div>
  );
}

export default function AskPage() {
  const t = useT();
  const mode = useMode();
  const plan = usePlan();
  const profile = useAppStore((s) => s.profile);
  const conversations = useAppStore((s) => s.conversations);
  const consentOn = useAppStore((s) => s.assistantConsentOn);
  const { startConversation, addMessage, updateMessage, deleteConversation, clearConversations, setAssistantConsent } = useAppStore.getState();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [consentFor, setConsentFor] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const ctx = useMemo(() => contextOf(profile), [profile]);
  const locale = profile?.language ?? "en";
  const active = conversations.find((c) => c.id === activeId) ?? null;

  useEffect(() => {
    fetchRuntimeConfig()
      .then((cfg) => setAiAvailable(explainAvailable(cfg)))
      .catch(() => setAiAvailable(false));
  }, []);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [active?.messages.length]);

  const aiState: "unknown" | "off" | "needs-consent" | "on" = aiAvailable === null ? "unknown" : !aiAvailable ? "off" : consentOn ? "on" : "needs-consent";

  const titleOf = (id: string) => {
    const s = allSteps().find((x) => x.id === id);
    return s ? pickCopy(s.title, mode) : undefined;
  };
  const frOf = (id: string) => glossary.find((g) => g.id === id)?.fr;

  /** Ask the AI to reword the answer already shown. Keeps the list answer on any failure. */
  const runAi = async (cid: string, mid: string) => {
    const conv = useAppStore.getState().conversations.find((c) => c.id === cid);
    const m = conv?.messages.find((x) => x.id === mid);
    if (!conv || !m?.question) return;
    const p = useAppStore.getState().profile;
    const lang = p && (ASSISTANT_LANGS as readonly string[]).includes(p.explainLanguage) ? p.explainLanguage : (p?.language ?? "en");
    const idx = conv.messages.findIndex((x) => x.id === mid);
    const history = conv.messages
      .slice(Math.max(0, idx - 5), idx - 1)
      .filter((x) => x.text)
      .slice(-4)
      .map((x) => ({ role: x.role, text: x.text.slice(0, 600) }));
    setBusy(true);
    updateMessage(cid, mid, { aiNote: undefined });
    const out = await requestAiAnswer({
      question: m.question,
      situation: { journey: p?.journey, nationality: p?.nationality, arrival: p?.arrival, permitNow: p?.permitNow },
      language: lang,
      history,
    });
    setBusy(false);
    if (out.kind === "ok") updateMessage(cid, mid, { mode: "ai", text: out.answer, snippetIds: out.cites, followUps: out.followUps.length ? out.followUps : m.followUps });
    else updateMessage(cid, mid, { aiNote: out.kind });
  };

  const ask = async (raw: string) => {
    const question = raw.trim().slice(0, 600);
    if (question.length < 2 || busy) return;
    setQ("");
    const cid = activeId && conversations.some((c) => c.id === activeId) ? activeId : startConversation(question);
    setActiveId(cid);
    const now = new Date().toISOString();
    addMessage(cid, { id: newId(), role: "user", text: question, at: now, snippetIds: [], followUps: [] });
    const mid = newId();

    if (redFlagQuestion(question).length) {
      addMessage(cid, { id: mid, role: "assistant", text: "", at: now, question, mode: "handoff", snippetIds: [], followUps: [] });
      return;
    }
    const snippets = retrieve(question, ctx);
    if (!snippets.length) {
      addMessage(cid, { id: mid, role: "assistant", text: "", at: now, question, mode: "nothing", snippetIds: [], followUps: starters.slice(0, 3) });
      return;
    }
    addMessage(cid, {
      id: mid,
      role: "assistant",
      text: "",
      at: now,
      question,
      mode: "rules",
      snippetIds: snippets.map((s) => s.id),
      followUps: followUpsFor(snippets, locale, titleOf, frOf),
    });
    if (aiState === "on") await runAi(cid, mid);
  };

  // Starters come from the person's own next steps, then a few common words.
  const starters = useMemo(() => {
    const next = plan.filter((s) => s.status !== "done" && s.origin !== "letter").slice(0, 2);
    const fromPlan = next.map((s) => t("ask.starter.step", { title: pickCopy(s.title, mode) }));
    return [...fromPlan, t("ask.starter.caf"), t("ask.starter.ameli"), t("ask.starter.bank")];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, mode, locale]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{t("ask.title")}</h1>
        <p className="mt-1 text-lg text-graphite">{t("ask.sub")}</p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <section aria-label={t("ask.thread")} className="space-y-4">
          <div className="space-y-4 rounded-2xl border border-brume bg-white p-4 sm:p-6" aria-live="polite">
            {!active || active.messages.length === 0 ? (
              <div>
                <p className="text-lg text-graphite">{t("ask.empty")}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {starters.map((s) => (
                    <li key={s}>
                      <button type="button" onClick={() => ask(s)} className="min-h-11 rounded-full bg-papier px-4 text-left font-semibold text-nuit hover:bg-brume">
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              active.messages.map((m) =>
                m.role === "user" ? (
                  <div key={m.id} className="flex justify-end">
                    <p className="max-w-[85%] rounded-2xl rounded-br-md bg-nuit px-4 py-2.5 text-[16px] text-white">{m.text}</p>
                  </div>
                ) : (
                  <div key={m.id} className="flex gap-3">
                    <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-brume text-encre" aria-hidden>
                      <Bot size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <AnswerView
                        m={m}
                        ctx={ctx}
                        onAsk={ask}
                        aiState={aiState}
                        onAi={() => (consentOn ? runAi(active.id, m.id) : setConsentFor(m.id))}
                        onRetry={() => runAi(active.id, m.id)}
                      />
                    </div>
                  </div>
                ),
              )
            )}
            {busy && (
              <p role="status" className="flex items-center gap-2 text-graphite">
                <Loader2 size={16} className="animate-spin" aria-hidden /> {t("ask.loading")}
              </p>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(q);
            }}
            className="rounded-2xl border-2 border-brume bg-white p-2 focus-within:border-encre"
          >
            <label htmlFor="ask-q" className="sr-only">
              {t("ask.label")}
            </label>
            <textarea
              id="ask-q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  ask(q);
                }
              }}
              rows={2}
              maxLength={600}
              placeholder={t("ask.label")}
              className="w-full resize-none bg-transparent px-3 py-2 text-[17px] text-nuit outline-none placeholder:text-none"
            />
            <div className="flex items-center justify-between gap-2 px-2 pb-1">
              <p className="text-xs text-none">{t("ask.private")}</p>
              <button type="submit" disabled={busy || q.trim().length < 2} className={cn(buttonVariants(), "shrink-0")}>
                {t("ask.send")} <ArrowRight size={16} aria-hidden />
              </button>
            </div>
          </form>
          {aiState === "off" && <p className="text-sm text-none">{t("ask.ai.off")}</p>}
        </section>

        <aside className="space-y-3">
          <button type="button" onClick={() => setActiveId(null)} className={cn(buttonVariants({ variant: "secondary" }), "w-full")}>
            <MessageSquarePlus size={16} aria-hidden /> {t("ask.new")}
          </button>
          {conversations.length > 0 && (
            <section className="rounded-2xl border border-brume bg-white p-3">
              <h2 className="px-2 text-sm font-bold uppercase tracking-wide text-none">{t("ask.history")}</h2>
              <ul className="mt-2 space-y-1">
                {conversations.map((c) => (
                  <li key={c.id} className={cn("flex items-center gap-1 rounded-lg", c.id === activeId && "bg-papier")}>
                    <button type="button" onClick={() => setActiveId(c.id)} aria-current={c.id === activeId ? "true" : undefined} className="min-h-10 min-w-0 flex-1 truncate px-2 text-left text-[15px] font-semibold text-nuit">
                      {c.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteConversation(c.id);
                        if (c.id === activeId) setActiveId(null);
                      }}
                      aria-label={t("ask.delete", { title: c.title })}
                      className="grid size-10 shrink-0 place-items-center rounded-lg text-none hover:bg-bad-bg hover:text-bad"
                    >
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
              {confirmClear ? (
                <div className="mt-2 rounded-lg bg-bad-bg p-2 text-sm">
                  <p className="text-bad">{t("ask.clear.confirm")}</p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        clearConversations();
                        setActiveId(null);
                        setConfirmClear(false);
                      }}
                      className="min-h-9 rounded-lg bg-bad px-3 font-semibold text-white"
                    >
                      {t("ask.clear.yes")}
                    </button>
                    <button type="button" onClick={() => setConfirmClear(false)} className="min-h-9 rounded-lg px-3 font-semibold text-nuit">
                      {t("ask.clear.no")}
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmClear(true)} className="mt-2 min-h-9 w-full rounded-lg px-2 text-left text-sm font-semibold text-bad hover:bg-bad-bg">
                  {t("ask.clear")}
                </button>
              )}
            </section>
          )}
          <p className="px-1 text-sm text-none">{t("ask.notlegal")}</p>
          {consentOn && (
            <button type="button" onClick={() => setAssistantConsent(false)} className="px-1 text-left text-sm font-semibold text-encre hover:underline">
              {t("ask.ai.stop")}
            </button>
          )}
        </aside>
      </div>

      {consentFor && active && (
        <ConsentSheet
          title="ask.consent.title"
          items={["ask.consent.what", "ask.consent.who", "ask.consent.keep", "ask.consent.wrong"]}
          yes="ask.consent.yes"
          no="ask.consent.no"
          onAccept={() => {
            setAssistantConsent(true);
            const mid = consentFor;
            setConsentFor(null);
            runAi(active.id, mid);
          }}
          onSamples={() => setConsentFor(null)}
          onClose={() => setConsentFor(null)}
        />
      )}
    </div>
  );
}
