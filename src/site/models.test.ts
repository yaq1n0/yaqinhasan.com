import { describe, it, expect } from "vitest";
import { cvJson, homeModel, isUsableDescription, publicCv, roleTitle, yearPeriod } from "./models";
import { curated } from "@/data/projects/curated";
import { projectOverrides } from "@/data/projects/projectOverrides";
import { fullProjects } from "@/data/projects/projectHelpers";
import { cvData } from "@/data/cvData";
import { profile } from "@/data/profile";

describe("role derivation", () => {
  it("drops the team after ' | ' and a trailing parenthetical", () => {
    expect(roleTitle("Product Engineer | Burp AT")).toBe("Product Engineer");
    expect(roleTitle("Software Engineer (Full Stack)")).toBe("Software Engineer");
    expect(roleTitle("Engineer (Backend) | Team X")).toBe("Engineer");
  });

  it("derives the home role from the current experience", () => {
    expect(homeModel().role).toBe("Product Engineer at PortSwigger");
    expect(homeModel().title).toBe("Product Engineer");
    expect(homeModel().company).toBe("PortSwigger");
  });

  it("formats periods as years", () => {
    expect(yearPeriod("June 2026", "Present")).toBe("2026 – now");
    expect(yearPeriod("May 2024", "January 2026")).toBe("2024 – 2026");
    expect(yearPeriod("2020", "2023")).toBe("2020 – 2023");
  });
});

describe("curated projects", () => {
  const ids = [...curated.featured, ...curated.more];

  it("are unique", () => {
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(ids)("%s is a projectOverrides key and resolves", (id) => {
    expect(Object.keys(projectOverrides)).toContain(id);
    expect(fullProjects.find((p) => p.id === id)).toBeDefined();
  });

  it("each list is in the home model, in order", () => {
    const names = (list: readonly string[]) => list.map((id) => fullProjects.find((p) => p.id === id)?.name);
    const home = homeModel();
    expect(home.projects.featured.map((p) => p.name)).toEqual(names(curated.featured));
    expect(home.projects.more.map((p) => p.name)).toEqual(names(curated.more));
  });

  it("the Joke projects resolve, link to GitHub and get no page", () => {
    const joke = homeModel().projects.joke;
    expect(joke.map((p) => p.name)).toEqual(["voidapply.com", "DownloadBetterGPU"]);
    for (const p of joke) {
      expect(p.url).toMatch(/^https:\/\/github\.com\//);
      expect(p.href).toBeUndefined();
    }
  });
});

describe("publicCv", () => {
  it("strips contact details even when they're set", () => {
    const withContact = {
      ...cvData,
      basics: { ...cvData.basics, email: "someone@example.com", phone: "00000 000000" }
    };
    const cv = publicCv(withContact);
    expect(cv.basics).not.toHaveProperty("email");
    expect(cv.basics).not.toHaveProperty("phone");
    expect(JSON.stringify(cv)).not.toContain("someone@example.com");
    expect(JSON.stringify(cv)).not.toContain("00000 000000");
    // the input is left alone
    expect(withContact.basics.email).toBe("someone@example.com");
  });

  it("cv.json carries no contact details and none of the profile's prose", () => {
    const basics = cvJson().basics ?? {};
    expect(Object.keys(basics)).toEqual(["name", "url", "location", "profiles"]);
    expect(JSON.stringify(cvJson())).not.toContain(profile.lookingLine);
  });
});

describe("home model copy", () => {
  const home = homeModel();
  const projects = [...home.projects.featured, ...home.projects.more, ...home.projects.joke];

  it.each(projects.map((p) => [p.name, p.description]))("%s has a usable description", (_name, description) => {
    expect(isUsableDescription(description)).toBe(true);
  });

  it.todo("every role has a summary");

  it("exposes display fields only", () => {
    const text = JSON.stringify(home);
    for (const key of ['"id"', '"order"', '"status"', '"category"']) expect(text).not.toContain(key);
  });
});
