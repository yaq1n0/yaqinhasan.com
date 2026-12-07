/** The experience pages' copy that isn't a fact about a role (those live in experiences.ts) */
export const experienceCopy = {
  /**
   * /experience: the link under each entry to its page, counting what the page lists ("5 highlights",
   * "4 highlight courses": a selection of the degree's courses, not all of them)
   */
  more: (count: number, kind: "role" | "education"): string => {
    const [one, many] = kind === "role" ? ["highlight", "highlights"] : ["highlight course", "highlight courses"];
    return `${count} ${count === 1 ? one : many}`;
  },
  /** An education page: the heading over its course list */
  coursesHeading: "Highlight courses"
} as const;
