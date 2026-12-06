import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

/** The project root. Scripts are ES modules, so there is no __dirname: resolve it from this file. */
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
