/**
 * The contact-detail gate: email and phone come from the environment (cvData) and reach only the
 * /cv page's `details`, only while `looking`. Never cv.json, never the agent files. All contact
 * values here are stubs.
 */
import { afterEach, describe, it, expect, vi } from "vitest";
import { cvData } from "@/data/cvData";
import { profile } from "@/data/profile";
import type { CV } from "@/data/types/CV";
import { cvJson, cvPageModel, publicCv } from "./cv";
import { homeModel } from "./home";

const EMAIL = "someone@example.invalid";
const PHONE = "+44 0000 000000";
const withContact: CV = { ...cvData, basics: { ...cvData.basics, email: EMAIL, phone: PHONE } };
const leaks = (value: unknown) => [EMAIL, PHONE].filter((s) => JSON.stringify(value).includes(s));

describe("publicCv", () => {
  it("strips contact details even when they're set", () => {
    const cv = publicCv(withContact);
    expect(cv.basics).not.toHaveProperty("email");
    expect(cv.basics).not.toHaveProperty("phone");
    expect(leaks(cv)).toEqual([]);
    // the input is left alone
    expect(withContact.basics?.email).toBe(EMAIL);
  });

  it("keeps only the allowlisted basics fields, so a field added later is dropped", () => {
    const basics = { ...withContact.basics, secret: "someone-else@example.invalid" } as NonNullable<CV["basics"]>;
    const cv = publicCv({ ...withContact, basics });
    expect(cv.basics).not.toHaveProperty("secret");
    expect(Object.keys(cv.basics ?? {})).toEqual(["name", "url", "location", "profiles"]);
  });

  it("cv.json carries no contact details and none of the profile's prose", () => {
    const basics = cvJson().basics ?? {};
    expect(Object.keys(basics)).toEqual(["name", "url", "location", "profiles"]);
    const json = JSON.stringify(cvJson());
    expect(json).not.toContain(profile.lookingLine);
    expect(json).not.toContain(profile.blurb);
    expect(json).not.toContain(profile.tagline);
    expect(json).not.toContain(profile.lede);
    for (const p of homeModel().about) expect(json).not.toContain(p);
  });
});

describe("cvPageModel", () => {
  const links = [
    { text: "yaqinhasan.com", href: "https://yaqinhasan.com" },
    { text: "linkedin.com/in/yaqinhasan", href: "https://linkedin.com/in/yaqinhasan" },
    { text: "github.com/yaq1n0", href: "https://github.com/yaq1n0" }
  ];

  it("while looking: shows email, phone and location as contact details", () => {
    const model = cvPageModel(withContact, true);
    expect(model.details).toEqual([{ text: EMAIL, href: `mailto:${EMAIL}` }, { text: PHONE }, { text: "London, UK" }]);
    expect(model.links).toEqual(links);
  });

  it("while looking: keeps the contact details out of the CV itself", () => {
    expect(leaks(cvPageModel(withContact, true).cv)).toEqual([]);
  });

  it("while looking, with no contact details set: shows the location only", () => {
    expect(cvPageModel(publicCv(withContact), true).details).toEqual([{ text: "London, UK" }]);
  });

  it("while not looking: shows no contact details, and carries none anywhere", () => {
    const model = cvPageModel(withContact, false);
    expect(model.details).toEqual([]);
    expect(model.links).toEqual(links);
    expect(leaks(model)).toEqual([]);
  });

  it("shows the CV it was given, contact details aside", () => {
    expect(cvPageModel(withContact, true).cv).toEqual(publicCv(withContact));
  });
});

describe("the gate, wired to the environment and the looking flag", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.doUnmock("@/data/featureFlags");
    vi.resetModules();
  });

  /** The site's modules, loaded fresh with contact details in the environment and `looking` as given */
  const load = async (looking: boolean) => {
    vi.stubEnv("VITE_CV_EMAIL", EMAIL);
    vi.stubEnv("VITE_CV_PHONE", PHONE);
    vi.doMock("@/data/featureFlags", () => ({ looking }));
    vi.resetModules();
    const [models, tree] = await Promise.all([import("./cv"), import("@/site/tree")]);
    const cvFile = tree.siteFiles().find((f) => f.path === "/cv.json")!;
    return { models, tree, cvFile };
  };

  it("while looking: /cv's model shows them; cv.json and every generated file don't", async () => {
    const { models, tree, cvFile } = await load(true);
    expect(cvFile.model?.()).toEqual(models.cvPageModel());
    expect(models.cvPageModel().details.map((d) => d.text)).toEqual([EMAIL, PHONE, "London, UK"]);
    expect(leaks(models.cvJson())).toEqual([]);
    for (const file of tree.siteFiles()) expect(leaks(file.content?.() ?? "")).toEqual([]);
  });

  it("while not looking: /cv's model has none of them either", async () => {
    const { models, cvFile } = await load(false);
    expect(models.cvPageModel().details).toEqual([]);
    expect(leaks(cvFile.model?.())).toEqual([]);
  });
});
