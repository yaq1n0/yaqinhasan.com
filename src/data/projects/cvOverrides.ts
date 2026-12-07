import { CVProject } from "@/data/types/Project";

// Key order = CV display order. Each entry's key is the GitHub repo name.
// Only repos listed here appear in the CV.
export const projectCvOverrides: Record<string, Partial<CVProject>> = {
  ClassiForge: {
    name: "ClassiForge • Agentic refinement & eval tooling for classifiers",
    description:
      "Agentically build, test and refine classifiers for your dataset (LLM prompts, decision-API questions or code), each scored on a sealed test set for error cost against metered runtime cost, with sandboxing and automated cheat detection.",
    keywords: ["Python", "Claude Code", "AI Agents", "Evals", "Sandboxing", "LLM Cost"]
  },
  opensona: {
    name: "opensona • Graph RAG for persona data",
    description:
      "Open source TypeScript framework for timeline-aware graph RAG pipelines over Fandom wiki data. Powers personas on mikoshidb.net, alongside client-side WebLLM inference.",
    keywords: ["TypeScript", "AI", "LLM", "RAG", "WebLLM", "npm", "Developer Tooling"]
  },
  "opl-py": {
    name: "opl-py • Performance prediction using machine learning",
    description:
      "Machine learning performance prediction from OpenPowerlifting data, with an open source Python SDK and dockerised web app for querying and analytics.",
    keywords: ["Python", "FastAPI", "React", "Docker", "scikit-learn", "PyTorch", "PyPI", "Machine Learning", "Data Analytics"]
  }
};
