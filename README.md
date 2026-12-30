This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Feasibility check

The first step in the workspace workflow. When a client request is analysed,
the model tries to answer seven cost and time feasibility questions from the
request itself: budget and flexibility, payment scheme, third-party costs,
paying for extra features, deadline and its flexibility, what is essential
for the initial launch, and whether materials (images, logos, branding) are
ready.

- If every question is definitively answered, the Feasibility tab shows an
  overall score from 0–100 (0–20 not feasible, 21–40 low, 41–60 moderate,
  61–80 high, 81–100 very feasible, colour-graded red to green), with cost
  and time scores from 1–5 underneath it.
- If any question is unclear or missing, no score is generated. The
  unanswered questions are listed, and you can either proceed without a
  feasibility score or generate a ready-to-copy email asking the client for
  the missing information. Paste their reply into the workspace and update
  the brief to re-run the check.

Set `GEMINI_API_KEY` in `.env.local` for the analysis (and therefore the
feasibility check) to run.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
