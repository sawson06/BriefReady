"use client";
import { useEffect, useState } from "react";
import { FeasibilityPanel, type FeasibilityChoice } from "@/components/Feasibility";
import { ItemRow } from "@/components/ItemRow";
import { Output } from "@/components/Output";
import { Source } from "@/components/Source";
import { toBrief, toChecklist, toQuestions } from "@/lib/export";
import { MAX_CHARS, STATUSES, type Analysis, type Item, type Status } from "@/lib/types";
import { merge } from "@/lib/verify";

const SAMPLE = "Hi! Can you build a modern website for our bakery quickly? We want a menu page and a contact form. We'll send the photos next week.";
const TABS = ["Feasibility", "Review", "Brief", "Checklist", "Questions"] as const;
type Tab = (typeof TABS)[number];
type Saved = {
  sources: string[];
  result: Analysis;
  drafts: Partial<Record<Tab, string>>;
  feasibilityChoice?: FeasibilityChoice;
};
const KEY = "briefready:v1";

export default function Page() {
  const [input, setInput] = useState("");
  const [reply, setReply] = useState("");
  const [saved, setSaved] = useState<Saved | null>(null);
  const [tab, setTab] = useState<Tab>("Review");
  const [filter, setFilter] = useState<Status | "all">("all");
  const [active, setActive] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try { const s = localStorage.getItem(KEY); if (s) setSaved(JSON.parse(s)); } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { saved ? localStorage.setItem(KEY, JSON.stringify(saved)) : localStorage.removeItem(KEY); } catch {}
  }, [saved, loaded]);

  async function run(sources: string[]) {
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sources }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSaved((prev) => ({
        sources,
        result: {
          title: data.title,
          items: prev ? merge(prev.result.items, data.items) : data.items,
          feasibility: data.feasibility,
        },
        drafts: {},
        feasibilityChoice: "pending",
      }));
      setTab("Feasibility");
      setReply("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally { setBusy(false); }
  }

  const setItems = (fn: (items: Item[]) => Item[]) =>
    setSaved((s) => s && { ...s, result: { ...s.result, items: fn(s.result.items) } });

  function pick(id: string) {
    setActive(id); setTab("Review"); setFilter("all");
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "center", behavior: "smooth" }), 0);
  }

  function addItem() {
    const id = `u${Date.now()}`;
    setItems((items) => [{ id, category: "feature", status: "unclear", topic: "New item", text: "", quote: "", reason: "", question: "", priority: 2, edited: true }, ...items]);
    setFilter("all");
  }

  const items = saved?.result.items ?? [];
  const generated = saved && { Brief: toBrief(saved.result), Checklist: toChecklist(saved.result), Questions: toQuestions(saved.result) };

  return (
    <main className="min-h-screen bg-[#f8f6f1] text-[#17232d] [color-scheme:light]">
      <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-3xl font-bold tracking-tight"><a href="/">BriefReady<span className="text-red-500">.</span></a></h1>
        {saved && (
          <button className="underline text-gray-600" onClick={() => { setSaved(null); setInput(""); setError(""); }}>Start a new request</button>
        )}
      </header>
      {error && <p role="alert" className="mb-4 rounded bg-red-100 p-3">{error}</p>}

      {!saved ? (
        <section className="max-w-3xl">
          <h2 className="text-4xl font-bold leading-tight mb-3">Know what the client asked for, and what they didn’t.</h2>
          <p className="text-gray-600 mb-5">Paste their message. First we check cost and time feasibility, then you get a draft brief where every confirmed point quotes their words.</p>
          <textarea aria-label="Project request" value={input} onChange={(e) => setInput(e.target.value)} maxLength={MAX_CHARS} rows={10}
            placeholder="Paste the email or chat message here" className="w-full rounded border border-[#e8e4dc] bg-white p-4 font-serif text-lg shadow-sm" />
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <button disabled={busy || !input.trim()} onClick={() => run([input.trim()])}
              className="rounded bg-[#17232d] px-5 py-2.5 font-semibold text-white">{busy ? "Reading the request…" : "Check feasibility & create brief"}</button>
            <button onClick={() => setInput(SAMPLE)} className="underline text-gray-600">Use a sample request</button>
          </div>
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[2fr_3fr] items-start">
          <aside className="bg-white rounded border border-[#e8e4dc] p-5 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] overflow-auto">
            <h2 className="font-bold mb-2">Original request</h2>
            {saved.sources.map((s, n) => (
              <div key={n} className={n ? "mt-4 border-t border-[#e8e4dc] pt-3" : ""}>
                {n > 0 && <p className="text-sm font-semibold">Client follow-up {n}</p>}
                <Source text={s} items={items} active={active} onPick={pick} />
              </div>
            ))}
            <label className="mt-6 block text-sm font-semibold">
              Client replied? Paste it here
              <textarea value={reply} onChange={(e) => setReply(e.target.value)} maxLength={MAX_CHARS} rows={3}
                className="mt-1 w-full rounded border border-[#e8e4dc] p-2 font-serif font-normal" />
            </label>
            <button disabled={busy || !reply.trim() || saved.sources.length >= 8} onClick={() => run([...saved.sources, reply.trim()])}
              className="mt-2 rounded border border-[#17232d] px-4 py-1.5 font-semibold text-[#17232d]">{busy ? "Updating…" : "Update brief"}</button>
            <p className="mt-2 text-sm text-gray-600">Items you edited are kept. Edits to the brief, checklist and question text are rebuilt.</p>
          </aside>

          <section className="bg-white rounded border border-[#e8e4dc] min-w-0">
            <nav className="flex flex-wrap border-b border-[#e8e4dc]">
              {TABS.map((t) => (
                <button key={t} aria-current={tab === t} onClick={() => setTab(t)}
                  className={`px-4 py-3 font-semibold border-b-4 ${tab === t ? "border-[#17232d]" : "border-transparent text-gray-600"}`}>{t}</button>
              ))}
            </nav>
            {tab === "Feasibility" ? (
              <FeasibilityPanel
                title={saved.result.title}
                feasibility={saved.result.feasibility}
                choice={saved.feasibilityChoice ?? "pending"}
                onChoice={(feasibilityChoice) =>
                  setSaved((s) => s && { ...s, feasibilityChoice })}
                onProceed={() => setTab("Review")}
              />
            ) : tab === "Review" ? (
              <>
                <div className="flex flex-wrap gap-2 p-3 border-b border-[#e8e4dc] text-sm">
                  {(["all", ...STATUSES] as const).map((s) => (
                    <button key={s} aria-pressed={filter === s} onClick={() => setFilter(s)}
                      className={`rounded-full border px-3 py-1 capitalize ${filter === s ? "bg-[#17232d] text-white border-[#17232d]" : "border-[#e8e4dc]"}`}>
                      {s} {s === "all" ? items.length : items.filter((i) => i.status === s).length}
                    </button>
                  ))}
                  <button onClick={addItem} className="ml-auto underline text-[#17232d]">Add item</button>
                </div>
                <ul>
                  {items.filter((i) => filter === "all" || i.status === filter).map((i) => (
                    <ItemRow key={i.id} item={i} active={active === i.id} onFocus={() => setActive(i.id)}
                      onChange={(patch) => setItems((all) => all.map((x) => x.id === i.id ? { ...x, ...patch, edited: true } : x))}
                      onDelete={() => setItems((all) => all.filter((x) => x.id !== i.id))} />
                  ))}
                </ul>
              </>
            ) : (
              <Output key={tab} label={tab} generated={generated![tab as "Brief" | "Checklist" | "Questions"]} draft={saved.drafts[tab]}
                onDraft={(v) => setSaved((s) => s && { ...s, drafts: { ...s.drafts, [tab]: v } })} />
            )}
          </section>
        </div>
      )}
      </div>
    </main>
  );
}
