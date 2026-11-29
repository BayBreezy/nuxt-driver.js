import { existsSync, globSync } from "node:fs";
import { join } from "node:path";

import NuxtDriver from "../src/module";

const siteName = "Nuxt Driver.js";
const siteDescription = "Nuxt module for Driver.js";
const url = "https://nuxt-driverjs.behonbaker.com";
const siteLocale = "en";

export default defineNuxtConfig({
  extends: ["@baybreezy/docd"],
  modules: [NuxtDriver, "@vite-pwa/nuxt", "nuxt-security"],

  hooks: {
    // Adapt the service worker config to what the build actually emitted.
    "pwa:beforeBuildServiceWorker"(options) {
      const sw = options.generateSW;
      if (!sw?.globDirectory) return;
      const outDir = sw.globDirectory;

      // @vite-pwa/nuxt v2 adds `**/_payload.json` to the precache globs whenever any route is prerendered.
      // The docd layer prerenders non-page routes (e.g. /.well-known/skills/*), so `nuxi build` emits no
      // payloads, and v2's workbox-build fails the build on an empty glob (globStrict). Drop the pattern
      // only when nothing matches, so a static generate that does emit payloads still precaches them.
      if (
        sw.globPatterns?.includes("**/_payload.json") &&
        globSync("**/_payload.json", { cwd: outDir }).length === 0
      ) {
        sw.globPatterns = sw.globPatterns.filter((p) => p !== "**/_payload.json");
      }

      // The module defaults `navigateFallback` to the base URL ("/"), which makes the service worker call
      // `createHandlerBoundToURL("/")`. The deploy build (`nuxi build`, SSR) doesn't prerender "/", so it
      // isn't precached and Workbox throws `non-precached-url` at startup: the service worker never
      // installs. Clear the fallback when the build has no HTML for it; the server handles navigations.
      if (sw.navigateFallback) {
        const page = sw.navigateFallback.replace(/^\/+|\/+$/g, "");
        const files = page ? [`${page}/index.html`, `${page}.html`, page] : ["index.html"];
        if (!files.some((file) => existsSync(join(outDir, file)))) sw.navigateFallback = null;
      }
    },
  },

  llms: {
    title: siteName,
    description: siteDescription,
    domain: url,
    full: {
      title: siteName,
      description: siteDescription,
    },
  },

  pwa: {
    includeAssets: ["icon.png"],
    // @vite-pwa/nuxt v2 deprecates `workbox` in favour of `generateSW` (same options for the generateSW strategy).
    generateSW: { cleanupOutdatedCaches: true },
    client: { installPrompt: "nuxt-driver-install-prompt" },
    manifest: {
      name: siteName,
      short_name: siteName,
      description: siteDescription,
      theme_color: "#F5C84C",
      background_color: "#FFFFFF",
      icons: [
        {
          src: "/icons/icon.png",
          sizes: "192x192",
          type: "image/png",
          purpose: "any",
        },
        {
          src: "/icons/icon.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any",
        },
        {
          src: "/icons/web-app-manifest-192x192.png",
          sizes: "192x192",
          type: "image/png",
          purpose: "maskable",
        },
        {
          src: "/icons/web-app-manifest-512x512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    },
  },

  app: {
    head: {
      title: siteName,
      titleTemplate: `%s | ${siteName}`,
      link: [{ rel: "icon", type: "image/svg+xml", href: "/icon.png" }],
    },
  },

  security: {
    hidePoweredBy: true,
    headers: {
      crossOriginEmbedderPolicy: "unsafe-none",
      contentSecurityPolicy: false,
    },
  },

  site: {
    name: siteName,
    url,
    trailingSlash: true,
    description: siteDescription,
    defaultLocale: siteLocale,
  },
  compatibilityDate: "latest",
});
