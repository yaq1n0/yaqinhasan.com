import type { CVExperience } from "@/data/models/Experience";

/**
 * CV-specific overrides per experience ID.
 * Only experiences listed here appear in the CV.
 * Key = BaseExperience.id from experiences.ts.
 *
 * Overrides are merged on top of the auto-generated CV shape
 * (which flattens highlights and recombines title + techStack into position).
 */
export const experienceCvOverrides: Record<string, Partial<CVExperience>> = {
  portswigger: {
    // Disclosure-checked 2026-12-02: names are public (portswigger.net/burp/burp-at); no figures (contract cl. 14), qualitative outcomes only.
    // Position keywords tie to the bullets and to what target postings ask for (refine 2026-12-02); languages live in the skills list.
    position: "Product Engineer | Burp AT • AI Agents, LLM Guardrails, Evals • Python (Strands Agents), Java (Quarkus), AWS, Kubernetes, PostgreSQL",
    highlights: [
      "Owned feature development end to end as a product engineer for Burp AT, the AI agent in Burp Suite Professional and Burp Suite DAST: discovering requirements through customer feedback and analytics, proposing solutions as measurable hypotheses, then building test-first, measuring and iterating.",
      "Shipped Smart approvals, the safety guardrail for Burp AT that classifies agent actions by risk, alignment with user intent and approval precedent, so routine actions run autonomously while risky ones escalate. Reused as the classifier behind Plan mode; advised on tool safety classification for the agent harness.",
      "Built evals for LLM features measuring false allows against false escalations and used them in agentic refinement loops to steer model and prompt decisions, then gated releases with A/B tests and shadow deployments on live traffic so user experience didn't regress.",
      "Built a governed, compliance-reviewed OpenTelemetry pipeline (AWS Kinesis Firehose, S3, Redshift) with a field inventory, defined its governance process with the DPO, and used the analytics to surface churn, retention and feature-usage insights that changed product strategy.",
      "Researched and advised on inference architecture for a provider- and model-agnostic agent platform built on Strands Agents, LiteLLM, MCP and AG-UI, defining how models are qualified and selected on task-specific performance, cybersecurity guardrails and cost per task."
    ]
  },
  "cambridge-kinetics": {
    position: "Software Engineer (Full Stack) | Kinabase • LLM Features, TypeScript, Vue, C#/.NET, Azure, MongoDB, Integrations, Billing",
    // Condensed for the CV; the website keeps the full tagged list.
    highlights: [
      "Reduced customer onboarding configuration from hours to seconds by leading end-to-end delivery of LLM features in Kinabase, used in sales demos and customer onboarding: schema generation from natural language or spreadsheets, plus natural-language feature definition and search.",
      "Architected a data synchronisation service aggregating thousands of daily updates from multiple external systems, and delivered Stripe usage-based billing, Xero and QuickBooks integrations.",
      "Cut MongoDB Atlas costs by ~£1000/month through query profiling and a migration to dedicated Atlas Search nodes.",
      "Mentored engineers and SDETs from zero experience to full team contribution, and championed TDD with unit, integration and end-to-end testing (XUnit, Playwright)."
    ]
  }
};
