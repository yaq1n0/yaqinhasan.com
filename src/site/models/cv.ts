/** The CV: the public cv.json document, without contact details whatever the environment. */
import { cvData } from "@/data/cvData";
import type { CV } from "@/data/types/CV";

/** The CV without contact details (email, phone), whatever the environment. Every agent-facing output goes through this. */
export const publicCv = (cv: CV): CV => {
  if (!cv.basics) return { ...cv };
  const basics = { ...cv.basics };
  delete basics.email;
  delete basics.phone;
  return { ...cv, basics };
};

/** The public cv.json document */
export const cvJson = (): CV => publicCv(cvData);

/** cv.json as served at /cv.json */
export const cvJsonText = (): string => JSON.stringify(cvJson(), null, 2);
