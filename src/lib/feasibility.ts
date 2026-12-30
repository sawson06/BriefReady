import {
  FEASIBILITY_CATEGORIES,
  FEASIBILITY_CATEGORY_LABELS,
  type Feasibility,
  type FeasibilityAnswer,
} from "./types";

export const unanswered = (feasibility: Feasibility): FeasibilityAnswer[] =>
  feasibility.answers.filter((a) => a.status !== "answered");

export const isComplete = (feasibility: Feasibility): boolean =>
  feasibility.answers.length > 0 && unanswered(feasibility).length === 0;

export type FeasibilityBand = { label: string; range: string };

/** 0-20 not feasible, 21-40 low, 41-60 moderate, 61-80 high, 81-100 very feasible. */
export function feasibilityBand(score: number): FeasibilityBand {
  if (score <= 20) return { label: "Not feasible", range: "0–20" };
  if (score <= 40) return { label: "Low feasibility", range: "21–40" };
  if (score <= 60) return { label: "Moderate feasibility", range: "41–60" };
  if (score <= 80) return { label: "High feasibility", range: "61–80" };
  return { label: "Very feasible", range: "81–100" };
}

/** Colour graded from red (0) through amber to green (100). */
export function feasibilityColour(score: number): string {
  const clamped = Math.min(100, Math.max(0, score));
  return `hsl(${Math.round(clamped * 1.2)} 75% 38%)`;
}

/**
 * A ready-to-send email asking the client for everything the request did not
 * settle, grouped by cost and time. Plain text, so it can be copied straight
 * into Gmail.
 */
export function toFeasibilityEmail(title: string, feasibility: Feasibility): string {
  const open = unanswered(feasibility);
  if (!open.length) return "Nothing is left to ask — every feasibility question is answered.";

  const sections = FEASIBILITY_CATEGORIES.flatMap((category) => {
    const inCategory = open.filter((a) => a.category === category);
    if (!inCategory.length) return [];
    const lines = inCategory.map((a, n) => `${n + 1}. ${a.question}`);
    return [`${FEASIBILITY_CATEGORY_LABELS[category]}:\n${lines.join("\n")}`];
  });

  return [
    `Subject: A few questions before we start${title ? ` — ${title}` : ""}`,
    "",
    "Hi,",
    "",
    "Thanks for sending over your project request. Before I can confirm the cost and timeline, I need a bit more information on the points below. Your answers will help me give you an accurate quote and a realistic delivery date, with no surprises later.",
    "",
    sections.join("\n\n"),
    "",
    "Once I have these, I'll put together the full brief and feasibility assessment for your review.",
    "",
    "Thanks,",
    "[Your name]",
    "",
  ].join("\n");
}
