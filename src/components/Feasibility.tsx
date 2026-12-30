"use client";
import { useState } from "react";
import {
  feasibilityBand, feasibilityColour, isComplete, toFeasibilityEmail, unanswered,
} from "@/lib/feasibility";
import {
  FEASIBILITY_CATEGORIES, FEASIBILITY_CATEGORY_LABELS,
  type Feasibility, type FeasibilityAnswer,
} from "@/lib/types";

export type FeasibilityChoice = "pending" | "skipped" | "email";

const TONE = { answered: "bg-emerald-100", unclear: "bg-amber-200", missing: "bg-red-100" } as const;

function AnswerList({ answers }: { answers: FeasibilityAnswer[] }) {
  return (
    <>
      {FEASIBILITY_CATEGORIES.map((category) => {
        const inCategory = answers.filter((a) => a.category === category);
        if (!inCategory.length) return null;
        return (
          <div key={category} className="mt-5">
            <h4 className="font-bold">{FEASIBILITY_CATEGORY_LABELS[category]}</h4>
            <ul className="mt-2 space-y-3">
              {inCategory.map((a) => (
                <li key={a.id} className="rounded border border-[#e8e4dc] p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="font-medium">{a.question}</p>
                    <span className={`rounded px-2 py-0.5 text-sm font-semibold capitalize ${TONE[a.status]}`}>
                      {a.status}
                    </span>
                  </div>
                  {a.answer && <p className="mt-1">{a.answer}</p>}
                  {a.quote && <p className="font-serif italic text-gray-600">“{a.quote}”</p>}
                  {a.status !== "answered" && a.reason && (
                    <p className="mt-1 text-sm text-gray-600">{a.reason}</p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </>
  );
}

function CategoryScore({ label, score }: { label: string; score: number }) {
  const colour = feasibilityColour((score / 5) * 100);
  return (
    <div className="flex-1 rounded border border-[#e8e4dc] p-4 text-center">
      <p className="text-sm font-semibold text-gray-600">{label}</p>
      <p className="mt-1 text-3xl font-bold" style={{ color: colour }}>
        {score}<span className="text-lg text-gray-500"> / 5</span>
      </p>
      <div aria-hidden="true" className="mt-2 flex justify-center gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: n <= score ? colour : "#e8e4dc" }}
          />
        ))}
      </div>
    </div>
  );
}

function Score({ feasibility }: { feasibility: Feasibility }) {
  const overall = feasibility.overallScore ?? 0;
  const band = feasibilityBand(overall);
  const colour = feasibilityColour(overall);
  return (
    <div>
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-gray-600">
          Overall feasibility
        </p>
        <p className="mt-1 text-6xl font-bold" style={{ color: colour }}>
          {overall}<span className="text-2xl text-gray-500"> / 100</span>
        </p>
        <p className="mt-1 font-semibold" style={{ color: colour }}>
          {band.label} <span className="font-normal text-gray-500">({band.range})</span>
        </p>
        <div
          role="meter"
          aria-label={`Overall feasibility score ${overall} out of 100, ${band.label}`}
          aria-valuenow={overall}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mx-auto mt-4 h-3 max-w-md overflow-hidden rounded-full bg-[#e8e4dc]"
        >
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${overall}%`, backgroundColor: colour }}
          />
        </div>
        <div aria-hidden="true" className="mx-auto mt-1 flex max-w-md justify-between text-xs text-gray-500">
          <span>0 · Not feasible</span>
          <span>Very feasible · 100</span>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <CategoryScore label="Cost feasibility" score={feasibility.costScore ?? 0} />
        <CategoryScore label="Time feasibility" score={feasibility.timeScore ?? 0} />
      </div>

      {feasibility.summary && <p className="mt-5 leading-7">{feasibility.summary}</p>}

      <h4 className="mt-6 font-bold">How each question was answered</h4>
      <AnswerList answers={feasibility.answers} />
    </div>
  );
}

function EmailDraft({ title, feasibility }: { title: string; feasibility: Feasibility }) {
  const [draft, setDraft] = useState(() => toFeasibilityEmail(title, feasibility));
  const [note, setNote] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setNote("Copied — paste it into Gmail and send.");
    } catch {
      setNote("Copy failed. Select the text and copy it.");
    }
    setTimeout(() => setNote(""), 3000);
  }
  return (
    <div className="mt-5">
      <label className="block text-sm font-semibold">
        Email to the client
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={18}
          className="mt-1 w-full rounded border border-[#e8e4dc] p-3 font-serif font-normal leading-7"
        />
      </label>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button onClick={copy} className="rounded bg-[#17232d] px-4 py-2 font-semibold text-white">
          Copy email
        </button>
        <span role="status" className="text-sm">{note}</span>
      </div>
      <p className="mt-2 text-sm text-gray-600">
        Paste it into Gmail, add the client&apos;s address, and send. When they reply, paste
        their answer under “Client replied?” and update the brief to re-run this check.
      </p>
    </div>
  );
}

/**
 * Step one of the workflow: score the project if the request settles every
 * cost and time question, otherwise show what is unanswered and let the user
 * skip the score or email the client for the missing information.
 */
export function FeasibilityPanel({ title, feasibility, choice, onChoice, onProceed }: {
  title: string;
  feasibility: Feasibility | undefined;
  choice: FeasibilityChoice;
  onChoice: (choice: FeasibilityChoice) => void;
  onProceed: () => void;
}) {
  if (!feasibility) {
    return (
      <div className="p-4">
        <h3 className="text-xl font-bold">Feasibility check</h3>
        <p className="mt-2 text-gray-600">
          This request was analysed before the feasibility check existed. Update the brief
          with a client reply, or start a new request, to run it.
        </p>
      </div>
    );
  }

  if (isComplete(feasibility)) {
    return (
      <div className="p-4">
        <h3 className="text-xl font-bold">Feasibility check</h3>
        <p className="mb-5 mt-1 text-gray-600">
          Every cost and time question was answered by the request, so here is the score.
        </p>
        <Score feasibility={feasibility} />
        <button
          onClick={onProceed}
          className="mt-6 rounded bg-[#17232d] px-5 py-2.5 font-semibold text-white"
        >
          Proceed to review
        </button>
      </div>
    );
  }

  const open = unanswered(feasibility);
  const answeredCount = feasibility.answers.length - open.length;

  return (
    <div className="p-4">
      <h3 className="text-xl font-bold">Feasibility check</h3>
      <p className="mt-1 text-gray-600">
        {answeredCount} of {feasibility.answers.length} questions could be answered from the
        request. The {open.length} below {open.length === 1 ? "is" : "are"} unclear or missing,
        so no feasibility score has been generated yet.
      </p>

      <AnswerList answers={open} />

      {choice === "skipped" && (
        <p role="status" className="mt-5 rounded bg-amber-100 p-3">
          You proceeded without a feasibility score. You can still generate the email below,
          or paste the client&apos;s reply and update the brief to re-run this check.
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          onClick={() => { onChoice("skipped"); onProceed(); }}
          className="rounded border border-[#17232d] px-5 py-2.5 font-semibold text-[#17232d]"
        >
          Proceed without a feasibility score
        </button>
        <button
          onClick={() => onChoice("email")}
          className="rounded bg-[#17232d] px-5 py-2.5 font-semibold text-white"
        >
          Generate email to client
        </button>
      </div>

      {choice === "email" && (
        <EmailDraft
          key={open.map((a) => a.id).join(",")}
          title={title}
          feasibility={feasibility}
        />
      )}

      {answeredCount > 0 && (
        <details className="mt-6">
          <summary className="cursor-pointer font-semibold">
            Questions already answered ({answeredCount})
          </summary>
          <AnswerList answers={feasibility.answers.filter((a) => a.status === "answered")} />
        </details>
      )}
    </div>
  );
}
