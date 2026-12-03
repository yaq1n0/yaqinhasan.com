import { CVProject } from "../models/Project";

// Array order = CV display order. Each entry's key is the GitHub repo name.
// Only repos listed here appear in the CV.
export const cvOverrides: Record<string, Partial<CVProject>> = {
  opensona: {
    name: "opensona • npm library",
    description:
      "Open source TypeScript framework for building graph RAG pipelines using Fandom wiki data. Powering persona-based chat on mikoshidb.net, running fully client-side with WebLLM",
    keywords: ["TypeScript", "AI", "LLM", "RAG", "WebLLM", "npm", "Developer Tooling"]
  },
  "opl-py": {
    name: "opl-py • PyPI package",
    description:
      "Open source Python SDK and dockerised web app for querying and analysing OpenPowerlifting data, with performance prediction using machine learning",
    keywords: ["Python", "FastAPI", "React", "Docker", "scikit-learn", "PyTorch", "PyPI", "Machine Learning", "Data analytics"]
  },
  STQL: {
    name: "STQL • Interpreter",
    description: "Interpreter for a custom SQL-inspired RDF querying language, implemented in Haskell",
    keywords: ["Haskell", "Interpreter Design", "Compiler Theory", "Formal Language Theory"]
  }
};
