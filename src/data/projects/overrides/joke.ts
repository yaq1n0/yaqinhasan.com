import { withCategory } from "./withCategory";

export const jokeOverrides = withCategory("Joke", {
  // Not in githubProjects.ts (virtual, see projectHelpers): description and url are copied from the repos.
  "voidapply.com": {
    description: "Apply for jobs faster than everyone else, straight to the void!",
    url: "https://github.com/DooDooDynamics/voidapply.com",
    status: "Complete",
    keywords: ["TypeScript", "Web Development"],
    order: 1
  },
  DownloadBetterGPU: {
    description: "Downloads a better gpu of your choice onto your computer, FREE!",
    url: "https://github.com/DooDooDynamics/DownloadBetterGPU",
    status: "Complete",
    keywords: ["HTML", "CSS", "Web Development"],
    order: 2
  }
});
