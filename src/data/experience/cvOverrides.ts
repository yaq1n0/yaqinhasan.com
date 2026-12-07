import type { ExperienceCvOverride } from "@/data/types/Experience";

/** One of the role's tech stack: the CV lists it among the skills, and the site shows it as the role's stack line */
const stack = (...names: string[]) => names.map((name) => ({ stack: name }));

/**
 * CV-specific overrides per experience ID.
 * Only experiences listed here appear in the CV.
 * Key = BaseExperience.id from experiences.ts.
 *
 * Overrides are merged on top of the auto-generated CV shape
 * (which flattens highlights and recombines title + techStack into position).
 * `role` and `skills` build the position: "<role> • <skills group> • …"; `stack(…)` marks the role's tech stack.
 */
export const experienceCvOverrides: Record<string, ExperienceCvOverride> = {
  portswigger: {
    // Disclosure-checked 2026-12-05: Burp AT, Smart approvals, Plan mode and the Black Hat USA launch are public; no figures
    // (contract cl. 14) and no internal design beyond generic terms ("tiered classifier"). Qualitative outcomes only.
    role: "Product Engineer | Burp AT & Burp Suite",
    skills: [
      ["AI Agents", "Guardrails", "Evals", "LLM", "MCP", "AG-UI"],
      stack("Python (Strands Agents)", "LiteLLM", "Java (Quarkus)", "AWS", "Kubernetes", "PostgreSQL")
    ],
    highlights: [
      "Reduced approval fatigue without compromising safety for users of Burp AT, the AI pentesting agent in Burp Suite, by owning Smart approvals. Scoped from customer feedback alongside PortSwigger Research, built as a launch feature for Black Hat USA and led further continuous iteration.",
      "Improved accuracy of Smart approvals while cutting cost and latency by designing and implementing a tiered classifier (architecture, prompts, model choice, risk policy) that weighs action risk, user intent and approval precedent, tuned against custom evals of false allows vs false escalations.",
      "Prevented cost and performance regressions before model and prompt changes went live by building and running shadow deployments against live traffic, alongside PostHog A/B tests.",
      "Surfaced retention, churn and feature-usage insights for the product team by building a governed OpenTelemetry pipeline (AWS Kinesis Firehose, S3, Redshift) and proposing its governance & compliance process (field approval, PII, retention, ZDR opt-out), aligning Product, Legal and the DPO.",
      "Informed the model qualification process for a model-agnostic agent platform by contributing research on task-specific AI agent benchmarks, cost per task and model guardrail behaviour (based on live traffic)."
    ]
  },
  "cambridge-kinetics": {
    role: "Software Engineer (Full Stack) | Kinabase",
    skills: [["LLM Features", ...stack("TypeScript", "Vue", "C#/.NET", "Azure", "MongoDB"), "Integrations", "Billing"]],
    // Condensed for the CV; the website keeps the full tagged list.
    highlights: [
      "Cut onboarding configuration from hours to seconds and streamlined common user flows by leading end-to-end delivery of LLM features in Kinabase: semantic search, natural language filters and schema generation.",
      "Unified customer data from multiple external systems by architecting a bespoke data synchronisation service that handles thousands of daily updates.",
      "Enabled usage-based pricing through Stripe billing and delivered Xero and QuickBooks integrations.",
      "Cut MongoDB Atlas costs in half (~£2000 to ~£1000/month) through query profiling and a migration to dedicated Atlas Search nodes.",
      "Mentored engineers and SDETs from zero experience to full team contribution, and championed TDD with unit, integration and end-to-end testing (XUnit, Playwright)."
    ]
  }
};
