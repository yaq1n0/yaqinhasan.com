import { chromium } from "playwright";
import { createServer, type ViteDevServer } from "vite";
import path from "path";
import os from "os";
import fs from "fs";
import { ROOT } from "./lib/paths";

/** The Vite dev server's port: not `npm run dev`'s 3000, so a running dev server doesn't block a render. */
const PORT = 5174;

// INCLUDE_CONTACT=1 renders a PRIVATE CV with contact info (from .env.local) to
// a gitignored file. The default renders the PUBLIC, scrubbed cv.pdf — loading
// env from an empty dir so local contact details can never be baked into the
// committed public/cv.pdf by accident.
const includeContact = process.env.INCLUDE_CONTACT === "1";
const outputPath = includeContact ? path.join(ROOT, "cv-private.pdf") : path.join(ROOT, "public", "cv.pdf");
const envDir = includeContact ? ROOT : fs.mkdtempSync(path.join(os.tmpdir(), "cv-noenv-"));

async function renderPDF() {
  let server: ViteDevServer | null = null;

  try {
    console.log(includeContact ? "Rendering PRIVATE CV (with contact info)..." : "Rendering PUBLIC CV (contact info scrubbed)...");
    console.log("Starting Vite dev server...");

    // Start Vite dev server
    server = await createServer({
      root: ROOT,
      envDir,
      server: {
        port: PORT,
        strictPort: true
      },
      logLevel: "warn"
    });

    await server.listen();
    const serverUrl = `http://localhost:${PORT}`;

    console.log(`Vite server running at ${serverUrl}`);
    console.log("Launching Playwright...");

    const browser = await chromium.launch();

    const page = await browser.newPage();

    const cvUrl = `${serverUrl}/cv`;
    console.log(`Navigating to ${cvUrl}...`);

    await page.goto(cvUrl, {
      waitUntil: "networkidle",
      timeout: 30000
    });

    await page.waitForSelector(".cv-container", { timeout: 10000 });

    // Generate PDF
    console.log(`Generating PDF at ${outputPath}...`);

    await page.pdf({
      path: outputPath,
      format: "A4",
      printBackground: true,
      margin: {
        top: "10mm",
        right: "10mm",
        bottom: "10mm",
        left: "10mm"
      }
    });

    console.log("PDF generated successfully!");

    await browser.close();
  } catch (error) {
    console.error("Error generating PDF:", error);
    process.exit(1);
  } finally {
    if (server) {
      await server.close();
      console.log("Vite server closed.");
    }
  }
}

renderPDF();
