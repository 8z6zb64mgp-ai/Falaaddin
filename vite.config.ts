// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import type { ConfigEnv } from "vite";

export default (env: ConfigEnv) =>
  defineConfig({
    nitro: {
      // Build a standalone Node.js server for AI Studio Publish / Cloud Run
      // (inside Lovable builds, LOVABLE_NITRO_PRESET overrides this automatically).
      preset: "node-server",
    },
    tanstackStart: {
      // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
      // nitro/vite builds from this
      server: { entry: "server" },
      ...(env.command === "serve"
        ? {
            router: {
              // Keep route components eagerly imported in dev so navigation never hits
              // stale ?tsr-split=component dynamic import failures inside <Lazy> after
              // a dev server restart or in preview iframes. Production keeps code splitting.
              codeSplittingOptions: {
                defaultBehavior: [],
              },
            },
          }
        : {}),
    },
    vite: {
      optimizeDeps: {
        // Pre-bundle route-lazy dependencies up front so navigating between routes in dev
        // never triggers mid-session re-optimization or stale module hash errors.
        include: [
          "astronomy-engine",
          "recharts",
          "lucide-react",
          "sonner",
          "zod",
          "clsx",
          "tailwind-merge",
          "class-variance-authority",
          "@supabase/supabase-js",
          "@tanstack/react-query",
          "@radix-ui/react-accordion",
          "@radix-ui/react-alert-dialog",
          "@radix-ui/react-checkbox",
          "@radix-ui/react-dialog",
          "@radix-ui/react-label",
          "@radix-ui/react-select",
          "@radix-ui/react-slot",
          "@radix-ui/react-switch",
        ],
      },
    },
  })(env);
