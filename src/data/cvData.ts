import type { CV } from "@/data/types/CV";
import { CVProjects } from "@/data/projects/resolve";
import { cvExperiences } from "@/data/experience/resolve";
import { profile } from "./profile";

// Contact details are injected from the environment so they never live in the
// repo. Set VITE_CV_EMAIL / VITE_CV_PHONE in a local .env.local (gitignored) to
// render a CV with contact info — see README. Only the /cv page shows them, and
// only while looking (cvPageModel in src/site/models/cv.ts), but a build that sets
// them inlines them into the JS bundle every page loads: they are then public.
// `import.meta.env` is undefined when this module is loaded outside Vite
// (the tsx scripts that write the build's agent files), so guard the access.
const env = import.meta.env as ImportMetaEnv | undefined;

export const cvData: CV = {
  basics: {
    // Picked, not spread: the profile's prose (blurb, about) must not leak into cv.json.
    name: profile.name,
    url: profile.url,
    location: profile.location,
    profiles: profile.profiles,
    email: env?.VITE_CV_EMAIL || undefined,
    phone: env?.VITE_CV_PHONE || undefined
  },
  work: cvExperiences,
  education: [
    {
      institution: "University of Southampton",
      studyType: "BSc Computer Science (Honours)",
      startDate: "2020",
      endDate: "2023",
      courses: [
        "Advanced Computer Architecture & Systems",
        "Real-time Computing & Embedded Systems (RTOS)",
        "Programming Language Concepts (compiler theory)",
        "Web Architecture & Hypertext Technologies (REST Theory)"
      ]
    }
  ],
  projects: CVProjects,
  skills: [
    { name: "Languages", keywords: ["Java", "Python", "TypeScript", "C#", "Rust", "Swift", "SQL"] },
    {
      name: "AI & Agents",
      keywords: [
        "Agentic Systems",
        "Strands Agents",
        "LiteLLM",
        "MCP",
        "AG-UI",
        "LLM Tool Calling",
        "LLM Evals",
        "LLM Guardrails & Classifiers",
        "Inference Engineering",
        "Agentic Coding"
      ]
    },
    {
      name: "Backend",
      keywords: ["Quarkus", ".NET", "Node.js", "FastAPI", "REST", "GraphQL", "Distributed Systems"]
    },
    {
      name: "Data & Storage",
      keywords: ["PostgreSQL", "Redis", "S3", "Redshift", "MongoDB", "ETL/ELT", "Schema Design", "Data Synchronisation"]
    },
    {
      name: "Cloud & Infrastructure",
      keywords: ["AWS", "Kubernetes", "Docker", "Azure", "GitHub Actions", "CI/CD"]
    },
    {
      name: "Analytics & Experimentation",
      keywords: ["OpenTelemetry", "AWS Kinesis Firehose", "Product Analytics", "A/B Testing", "Shadow Deployments", "Data Governance", "Data-driven Iteration"]
    },
    { name: "Frontend", keywords: ["React", "Vue", "Vite", "Redux", "Pinia"] },
    {
      name: "Practices",
      keywords: ["Product Engineering", "Hypothesis-driven Development", "TDD", "Vitest", "Playwright", "XUnit", "Code Review"]
    }
  ]
};
