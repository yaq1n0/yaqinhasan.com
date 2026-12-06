import { defineConfig } from "vite";
import { configDefaults } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";
import { viteStaticCopy } from "vite-plugin-static-copy";
import { fileURLToPath, URL } from "node:url";
import fs from "fs";
import path from "path";

function hasBlogImages() {
  const imagesDir = path.resolve(process.cwd(), "content/blog/images");
  if (!fs.existsSync(imagesDir)) return false;
  return fs.readdirSync(imagesDir).some((f) => !f.startsWith("."));
}

/**
 * Dev server only: serves the files siteTree() generates (/llms.txt, /cv.json, every .md) at their paths
 * with their media types, from the same generators the build's postbuild uses
 * (scripts/postbuild.ts), so `npm run dev` answers the agent path like the built site.
 * Loaded through Vite, so edits to the data show on the next request. The build is untouched.
 */
function agentFilesInDev() {
  return {
    name: "agent-files-dev",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if ((req.method !== "GET" && req.method !== "HEAD") || !req.url) return next();
        let path;
        try {
          path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
        } catch {
          return next();
        }
        if (!/\.(md|txt|json)$/.test(path)) return next();
        try {
          const { generatedFile } = await server.ssrLoadModule("/src/site/tree.ts");
          const file = generatedFile(path);
          if (!file) return next();
          res.setHeader("Content-Type", file.type);
          res.end(req.method === "HEAD" ? undefined : file.body);
        } catch (e) {
          next(e);
        }
      });
    }
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  // The build's date, for a current role's "now" (buildTime() in src/site/models.ts). Not under Vitest: the tests set the clock.
  define: process.env.VITEST ? {} : { __BUILD_TIME__: JSON.stringify(Date.now()) },
  plugins: [
    tailwindcss(),
    vue(),
    agentFilesInDev(),
    ...(hasBlogImages()
      ? [
          viteStaticCopy({
            targets: [{ src: "content/blog/images/*", dest: "content/blog/images" }]
          })
        ]
      : [])
  ],
  ssgOptions: {
    script: "async",
    formatting: "minify",
    // Prerender every static route. src/router.ts builds one route per file page and per folder page by
    // walking siteTree(), so this list is the tree; only the catch-all 404 route is dropped.
    includedRoutes(paths) {
      return paths.filter((p) => !p.includes(":"));
    }
  },
  base: "/",
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "~@": fileURLToPath(new URL("./src", import.meta.url))
    }
  },
  server: {
    port: 3000
  },
  publicDir: "public",
  build: {
    assetsInlineLimit: 0,
    outDir: "dist"
  },
  test: {
    globals: true,
    environment: "happy-dom",
    // Agent worktrees live under .claude/ in the main clone; don't run their copies of the tests.
    exclude: [...configDefaults.exclude, ".claude/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"]
    }
  }
});
