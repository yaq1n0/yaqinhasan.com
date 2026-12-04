import { defineConfig } from "vite";
import { configDefaults } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";
import { viteStaticCopy } from "vite-plugin-static-copy";
import { fileURLToPath, URL } from "node:url";
import fs from "fs";
import path from "path";

function getBlogSlugs() {
  const blogDir = path.resolve(process.cwd(), "content/blog");
  if (!fs.existsSync(blogDir)) return [];
  return fs
    .readdirSync(blogDir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(/\.md$/, ""));
}

function hasBlogImages() {
  const imagesDir = path.resolve(process.cwd(), "content/blog/images");
  if (!fs.existsSync(imagesDir)) return false;
  return fs.readdirSync(imagesDir).some((f) => !f.startsWith("."));
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    vue(),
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
    includedRoutes(paths) {
      const blogSlugs = getBlogSlugs();
      const blogRoutes = blogSlugs.map((slug) => `/blog/${slug}`);
      return [...paths.filter((p) => !p.includes(":")), ...blogRoutes];
    },
    onFinished() {
      // Copy pre-rendered index.html as 404.html. Cloudflare serves it for unknown paths with a
      // real 404 status (wrangler.jsonc: assets.not_found_handling "404-page").
      // Vue Router's catch-all then renders NotFoundPage on the client.
      const distDir = path.resolve(process.cwd(), "dist");
      fs.copyFileSync(path.join(distDir, "index.html"), path.join(distDir, "404.html"));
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
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes("/node_modules/vue/") || id.includes("/node_modules/vue-router/")) return "vue";
          if (id.includes("/node_modules/swiper/")) return "swiper";
          if (id.includes("/node_modules/@vueuse/")) return "vueuse";
          if (id.includes("/node_modules/@fortawesome/")) return "fontawesome";
        }
      }
    },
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
