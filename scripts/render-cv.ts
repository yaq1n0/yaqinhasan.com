import { chromium, type Browser } from "playwright";
import { createServer, type ViteDevServer } from "vite";
import path from "path";
import os from "os";
import fs from "fs";
import { ROOT } from "./lib/paths";

/** The Vite dev server's port: not `npm run dev`'s 3000, so a running dev server doesn't block a render. */
const PORT = 5174;

// INCLUDE_CONTACT=1 renders a PRIVATE CV with contact info (from .env.local) to
// a gitignored file. The default renders the PUBLIC, scrubbed cv.pdf, so local contact details
// can never be baked into the committed public/cv.pdf by accident:
// - Vite loads env files from an empty temporary dir, so .env.local is never read;
// - VITE_CV_EMAIL / VITE_CV_PHONE are deleted from process.env, which Vite reads whatever the envDir;
// - the PDF is not written if the page still has a mailto: link, or the email or phone set in the shell.
const includeContact = process.env.INCLUDE_CONTACT === "1";
const outputPath = includeContact ? path.join(ROOT, "cv-private.pdf") : path.join(ROOT, "public", "cv.pdf");
const tmpEnvDir = includeContact ? null : fs.mkdtempSync(path.join(os.tmpdir(), "cv-noenv-"));
const envDir = tmpEnvDir ?? ROOT;
// Kept only to check the page for them
const shellContact = [process.env.VITE_CV_EMAIL, process.env.VITE_CV_PHONE].filter((v): v is string => !!v);
if (!includeContact) {
  delete process.env.VITE_CV_EMAIL;
  delete process.env.VITE_CV_PHONE;
}

async function renderPDF() {
  let server: ViteDevServer | null = null;
  let browser: Browser | null = null;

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

    browser = await chromium.launch();

    const page = await browser.newPage();

    const cvUrl = `${serverUrl}/cv`;
    console.log(`Navigating to ${cvUrl}...`);

    await page.goto(cvUrl, {
      waitUntil: "networkidle",
      timeout: 30000
    });

    await page.waitForSelector(".cv-container", { timeout: 10000 });

    if (!includeContact) {
      const mailto = await page.locator('a[href^="mailto:"]').count();
      const text = await page.locator("body").innerText();
      if (mailto > 0 || shellContact.some((v) => text.includes(v))) {
        throw new Error("The public CV page shows contact details (a mailto: link, or the email or phone): not writing the PDF");
      }
    }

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
  } catch (error) {
    console.error("Error generating PDF:", error);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    if (server) {
      await server.close();
      console.log("Vite server closed.");
    }
    if (tmpEnvDir) fs.rmSync(tmpEnvDir, { recursive: true, force: true });
  }
}

renderPDF();
