import { cvJsonText } from "../src/site/models";
import { writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// cvJsonText() goes through publicCv(), which strips contact details whatever the environment.
const outputPath = resolve(__dirname, "../public/cv.json");
writeFileSync(outputPath, cvJsonText());
console.log(`Generated cv.json at ${outputPath}`);
