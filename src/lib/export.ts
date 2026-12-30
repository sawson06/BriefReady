import { feasibilityBand, isComplete, unanswered } from "./feasibility";
import { CATEGORIES, CATEGORY_LABELS, type Analysis, type Item } from "./types";

const open = (items: Item[]) => items.filter((i) => i.status !== "confirmed");

function feasibilitySection({ feasibility }: Analysis): string[] {
  if (!feasibility) return [];
  if (!isComplete(feasibility)) {
    const lines = unanswered(feasibility).map((a) => `- ${a.question} (${a.status})`);
    return [
      `## Feasibility\n- Score: Not generated — awaiting client information\n${lines.join("\n")}`,
    ];
  }
  const overall = feasibility.overallScore ?? 0;
  const lines = [
    `- Overall feasibility: ${overall}/100 (${feasibilityBand(overall).label})`,
    `- Cost feasibility: ${feasibility.costScore}/5`,
    `- Time feasibility: ${feasibility.timeScore}/5`,
    ...(feasibility.summary ? [`- ${feasibility.summary}`] : []),
    ...feasibility.answers.map((a) => `- ${a.question} ${a.answer}`),
  ];
  return [`## Feasibility\n${lines.join("\n")}`];
}

export function toBrief(analysis: Analysis) {
  const { title, items } = analysis;
  const sections = CATEGORIES.map((c) => {
    const inCat = items.filter((i) => i.category === c);
    const lines = [
      ...inCat.filter((i) => i.status === "confirmed").map((i) => `- ${i.text}`),
      // Only the topic is shown, so unresolved guesses never read as facts.
      ...open(inCat).map((i) => `- ${i.topic}: To be confirmed`),
    ];
    return `## ${CATEGORY_LABELS[c]}\n${lines.join("\n") || "- To be confirmed"}`;
  });
  return `# ${title}\n\n${[...feasibilitySection(analysis), ...sections].join("\n\n")}\n`;
}

export function toChecklist({ items }: Analysis) {
  const done = items.filter((i) => i.status === "confirmed" && (i.category === "deliverable" || i.category === "feature"));
  return done.length
    ? done.map((i) => `[ ] ${i.text}`).join("\n")
    : "No deliverables are confirmed yet. Send the client questions first.";
}

export function toQuestions({ items }: Analysis, limit = 7) {
  const list = open(items)
    .filter((i) => i.question.trim())
    .sort((a, b) => a.priority - b.priority || (a.status === "missing" ? -1 : 1))
    .slice(0, limit)
    .map((i, n) => `${n + 1}. ${i.question}`);
  return list.length
    ? `Before we start, could you help with these?\n\n${list.join("\n")}`
    : "Nothing is left to ask.";
}
