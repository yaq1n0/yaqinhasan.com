import { describe, it, expect } from "vitest";
import { cvJson, homeModel, isUsableDescription, publicCv, roleTitle, routes, yearPeriod } from "./models";
import { fullExperiences } from "@/data/experience/experienceHelpers";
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
    const json = JSON.stringify(cvJson());
    expect(json).not.toContain(profile.lookingLine);
    expect(json).not.toContain(profile.blurb);
    for (const p of homeModel().about) expect(json).not.toContain(p);
  });
});

describe("home model copy", () => {
  const home = homeModel();
  const projects = [...home.projects.featured, ...home.projects.more, ...home.projects.joke];

  it.each(projects.map((p) => [p.name, p.description]))("%s has a usable description", (_name, description) => {
    expect(isUsableDescription(description)).toBe(true);
  });

  const roleHrefs = new Set(fullExperiences.map((e) => routes.experience(e.id)));
  const roles = home.experience.filter((e) => roleHrefs.has(e.href));

  it("lists every role", () => {
    expect(roles).toHaveLength(fullExperiences.length);
  });

  it.each(roles.map((r) => [r.company, r.summary]))("%s has a usable summary", (_company, summary) => {
    expect(isUsableDescription(summary)).toBe(true);
  });

  it("has a blurb and About text", () => {
    expect(home.blurb.trim()).not.toBe("");
    expect(home.about.length).toBeGreaterThan(0);
    for (const p of home.about) expect(p.trim()).not.toBe("");
  });

  it("About takes its facts from the data, not retyped", () => {
    const about = home.about.join("\n");
    expect(about).toContain(home.company);
    expect(about).toContain(profile.location.city);
    expect(about).toContain(home.title.toLowerCase());
    expect(about).not.toMatch(/\$\{|undefined/);
  });

  it("About writes job titles as prose, keeping acronyms and the right article", () => {
    const about = (title: string) => profile.about({ title, company: "Acme", city: "Leeds" })[0];
    expect(about("Product Engineer")).toContain("I'm a product engineer in Leeds.");
    expect(about("AI Engineer")).toContain("I'm an AI engineer in Leeds.");
    expect(about("Engineer")).toContain("I'm an engineer in Leeds.");
  });

  it("exposes display fields only", () => {
    const text = JSON.stringify(home);
    for (const key of ['"id"', '"order"', '"status"', '"category"']) expect(text).not.toContain(key);
  });
});
