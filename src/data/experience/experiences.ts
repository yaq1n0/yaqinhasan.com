import type { BaseExperience } from "@/data/types/Experience";

/**
 * The month the current role ends ("Dec 2026"), while it still reads "now": from the January after it,
 * the site shows this month in place of "now" (nowOr() in src/site/models/format.ts). Undefined: "now" stays.
 */
export const currentRoleEnds: string | undefined = "Dec 2026";

/**
 * Source-of-truth experience data. Highlights carry tags, kept as data: the site doesn't show them (too coarse to
 * read as a role's focus, so `focus` lists it). `headline` is the role's standout result on /experience.
 */
export const experiences: BaseExperience[] = [
  {
    id: "portswigger",
    company: "PortSwigger",
    title: "Product Engineer | Burp AT",
    product: "Burp AT & Burp Suite",
    techStack: ["Java (Quarkus)", "Python (Strands)", "AWS", "Kubernetes", "PostgreSQL", "LLM Agents"],
    startDate: "June 2026",
    endDate: "Present",
    summary: "Building safe agentic AI for pentesting and AppSec that people can trust.",
    focus: ["AI agents", "guardrails", "evals", "telemetry"],
    headline: "Launched Smart approvals in Burp AT at Black Hat USA, cutting approval fatigue without compromising safety.",
    highlights: [
      {
        text: "Reduced user approval friction without compromising safety by driving evals-led, end-to-end delivery of an LLM action classifier that auto-approves safe agent actions.",
        tags: ["Featured", "AI"]
      },
      {
        text: "Own product features end to end, from data-driven hypotheses through implementation, outcome measurement and iteration.",
        tags: ["Featured"]
      },
      {
        text: "Steer model, prompt and tooling decisions by building agent evals that measure task completion performance.",
        tags: ["Featured", "AI"]
      },
      {
        text: "Inform product decisions with usage data by developing data and observability pipelines (OpenTelemetry, AWS Kinesis Firehose) that track key metrics.",
        tags: ["Infra"]
      }
    ]
  },
  {
    id: "cambridge-kinetics",
    company: "Cambridge Kinetics",
    title: "Software Engineer (Full Stack)",
    product: "Kinabase",
    techStack: ["C# .NET", "TypeScript", "Azure", "MongoDB", "Vue", "GraphQL"],
    startDate: "May 2024",
    endDate: "January 2026",
    summary: "Streamline repeated tasks and onboarding, unify fragmented data with custom integrations.",
    focus: ["LLM features", "data sync", "integrations", "billing"],
    headline: "Cut MongoDB Atlas costs in half by profiling queries and moving search to dedicated Atlas Search nodes.",
    highlights: [
      {
        text: "Reduced customer onboarding configuration from hours to seconds by leading end-to-end delivery of LLM-powered workflow automation, owning requirements scoping, system architecture and team coordination.",
        tags: ["Featured", "AI"]
      },
      {
        text: "Aggregated customer data from multiple external systems by architecting and implementing a data synchronisation service, processing thousands of daily updates across heterogeneous schemas with minimised API overhead.",
        tags: ["Featured", "Backend", "Integrations"]
      },
      {
        text: "Improved legacy REST API performance by implementing type-safe bulk operations, reducing 100 round-trips into a single call and supporting operations on 10k+ records.",
        tags: ["Featured", "Backend"]
      },
      {
        text: "Increased product revenue by co-designing the commercial model for usage-based pricing and subscription add-ons, then extending the existing Stripe billing integration end-to-end without disrupting live subscriptions.",
        tags: ["Backend", "Integrations"]
      },
      {
        text: "Unified customer financial workflows by delivering Xero and QuickBooks integrations, implementing OAuth account linking, webhook ingestion and error reconciliation.",
        tags: ["Backend", "Integrations"]
      },
      {
        text: "Cut MongoDB Atlas costs by ~1000£/month by profiling query patterns, identifying excessive search memory consumption from read-heavy workloads, and migrating to dedicated Atlas Search nodes.",
        tags: ["Featured", "Infra"]
      },
      {
        text: "Halved CI/CD pipeline run times by transitioning to hybrid local and cloud runners, and managed Azure production deployments.",
        tags: ["DevOps", "Infra"]
      },
      {
        text: "Onboarded and mentored engineers and SDETs from zero experience to full team contribution, covering SDLC principles, full stack development best practices and developer tooling.",
        tags: ["Mentoring"]
      }
    ]
  }
];
