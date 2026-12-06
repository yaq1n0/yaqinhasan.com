/** The home page's copy that isn't a fact about me (those live in profile.ts): the product engineering loop under the hero. */
export const homeCopy = {
  cycle: {
    /** The figure's accessible name: the loop as a sentence */
    label: "How I work: discover, build, ship, measure, then iterate",
    steps: ["discover", "build", "ship", "measure"],
    /** The arrow that runs back from the last step to the first */
    loop: "iterate"
  }
} as const;
