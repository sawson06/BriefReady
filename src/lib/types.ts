import { z } from "zod";

export const CATEGORIES = ["deliverable", "feature", "content", "constraint", "date", "responsibility"] as const;
export const STATUSES = ["confirmed", "unclear", "missing"] as const;
export type Category = (typeof CATEGORIES)[number];
export type Status = (typeof STATUSES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  deliverable: "Deliverables",
  feature: "Features",
  content: "Content",
  constraint: "Constraints",
  date: "Dates",
  responsibility: "Responsibilities",
};

export const ModelItem = z.object({
  category: z.enum(CATEGORIES),
  status: z.enum(STATUSES),
  topic: z.string(),
  text: z.string(),
  quote: z.string().default(""),
  reason: z.string().default(""),
  question: z.string().default(""),
  priority: z.number().int().min(1).max(3).catch(2),
});
export type ModelItem = z.infer<typeof ModelItem>;

export type Item = ModelItem & { id: string; edited?: boolean };

// --- Feasibility check -------------------------------------------------------
// The model tries to answer every question below from the client's request.
// A question only counts as answered when the request settles every part of
// it; anything vague, partial or absent is shown back to the user instead of
// being scored.

export const FEASIBILITY_CATEGORIES = ["cost", "time"] as const;
export type FeasibilityCategory = (typeof FEASIBILITY_CATEGORIES)[number];

export const FEASIBILITY_CATEGORY_LABELS: Record<FeasibilityCategory, string> = {
  cost: "Cost feasibility",
  time: "Time feasibility",
};

export const FEASIBILITY_QUESTIONS = [
  {
    id: "budget",
    category: "cost",
    question:
      "Does the client have a fixed budget or an estimated range? Is there flexibility if the required scope exceeds it?",
  },
  {
    id: "payment-scheme",
    category: "cost",
    question:
      "What is the payment scheme? Does the client prefer milestone-based payments, payment upon completion, or something else?",
  },
  {
    id: "third-party-costs",
    category: "cost",
    question:
      "Has the client allocated initial funds for domain registration, hosting, subscriptions, premium services, APIs, or other third-party tools, or do they expect the quoted price to cover these extra costs?",
  },
  {
    id: "extra-features",
    category: "cost",
    question:
      "Will they compensate the freelancer for any additional features or major changes that were not quoted earlier, and will they accept the shift in deadline?",
  },
  {
    id: "deadline",
    category: "time",
    question: "When should the complete product be delivered, and is the deadline flexible?",
  },
  {
    id: "launch-scope",
    category: "time",
    question:
      "Are all requested features essential for the initial launch, or can some be delivered in later phases? If some can wait, did they provide a rough estimate for the features that need to be delivered before the initial launch?",
  },
  {
    id: "materials",
    category: "time",
    question:
      "Do they already have the images, videos, logos, branding guidelines and other materials needed? If not, how soon can they provide anything that is still missing?",
  },
] as const;

export type FeasibilityQuestionId = (typeof FEASIBILITY_QUESTIONS)[number]["id"];
export const FEASIBILITY_QUESTION_IDS = FEASIBILITY_QUESTIONS.map((q) => q.id) as [
  FeasibilityQuestionId,
  ...FeasibilityQuestionId[],
];

export const FEASIBILITY_STATUSES = ["answered", "unclear", "missing"] as const;
export type FeasibilityStatus = (typeof FEASIBILITY_STATUSES)[number];

export const ModelFeasibilityAnswer = z.object({
  id: z.enum(FEASIBILITY_QUESTION_IDS),
  status: z.enum(FEASIBILITY_STATUSES),
  answer: z.string().default(""),
  quote: z.string().default(""),
  reason: z.string().default(""),
});
export type ModelFeasibilityAnswer = z.infer<typeof ModelFeasibilityAnswer>;

export const ModelFeasibility = z.object({
  answers: z.array(ModelFeasibilityAnswer).max(FEASIBILITY_QUESTIONS.length).default([]),
  overallScore: z.number().catch(0),
  costScore: z.number().catch(0),
  timeScore: z.number().catch(0),
  summary: z.string().default(""),
});
export type ModelFeasibility = z.infer<typeof ModelFeasibility>;

export const ModelOutput = z.object({
  title: z.string(),
  items: z.array(ModelItem).max(60),
  // Optional so a reply without it degrades to "all questions unanswered"
  // instead of failing the whole analysis.
  feasibility: ModelFeasibility.optional(),
});

/** One feasibility question after deterministic checks against the request. */
export type FeasibilityAnswer = {
  id: FeasibilityQuestionId;
  category: FeasibilityCategory;
  question: string;
  status: FeasibilityStatus;
  answer: string;
  quote: string;
  reason: string;
};

/**
 * Scores are only present when every question was definitively answered.
 * While anything is unclear or missing they stay null, so no score is shown
 * (or saved) until the client fills the gaps.
 */
export type Feasibility = {
  answers: FeasibilityAnswer[];
  overallScore: number | null;
  costScore: number | null;
  timeScore: number | null;
  summary: string;
};

export type Analysis = { title: string; items: Item[]; feasibility?: Feasibility };

export const MAX_CHARS = 8000;
export const AnalyzeBody = z.object({
  sources: z.array(z.string().trim().min(1).max(MAX_CHARS)).min(1).max(8),
});
