import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import CvDocument from "./CvDocument.vue";
import { cvData } from "@/data/cvData";
import { cvPageModel } from "@/site/models";

/** Stub contact details: the page shows what its model gives it, and nothing else (the gate is cvPageModel's, see cv.test.ts) */
const EMAIL = "someone@example.invalid";
const PHONE = "+44 0000 000000";
const withContact = { ...cvData, basics: { ...cvData.basics, email: EMAIL, phone: PHONE } };
const render = (looking: boolean) => mount(CvDocument, { props: { model: cvPageModel(withContact, looking) } });

describe("CvDocument", () => {
  it("while looking: shows the email as a mailto link, the phone and the location", () => {
    const wrapper = render(true);
    expect(wrapper.find(`a[href="mailto:${EMAIL}"]`).text()).toBe(EMAIL);
    expect(wrapper.text()).toContain(PHONE);
    expect(wrapper.text()).toContain("London, UK");
  });

  it("while not looking: shows no contact details", () => {
    const html = render(false).html();
    expect(html).not.toContain(EMAIL);
    expect(html).not.toContain(PHONE);
    expect(html).not.toContain("London, UK");
  });

  it("shows the site and profiles without their scheme", () => {
    const link = render(false).find('a[href="https://github.com/yaq1n0"]');
    expect(link.text()).toBe("github.com/yaq1n0");
  });
});
