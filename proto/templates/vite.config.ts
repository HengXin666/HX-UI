import { defineConfig, type Connect, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const base = process.env.TPL_BASE ?? "/proxy/hx-ui-templates/";
const port = Number(process.env.TPL_PORT ?? 5391);

// HX-webx strips /proxy/<name> before forwarding; put it back so both the proxy and the direct port work
const addBase = (url: string) => (url.startsWith(base) ? url : base + url.replace(/^\//, ""));
const restore: Connect.NextHandleFunction = (req, _res, next) => {
  if (req.url) req.url = addBase(req.url);
  next();
};
const restoreBase: Plugin = {
  name: "restore-base",
  configureServer(server) {
    server.httpServer?.prependListener("upgrade", (req) => { if (req.url) req.url = addBase(req.url); });
    server.middlewares.use(restore);
  },
  configurePreviewServer(server) {
    server.middlewares.use(restore);
  },
};

export default defineConfig({
  root: here("."),
  base,
  plugins: [restoreBase, react(), tailwindcss()],
  resolve: { alias: { "@": here("../../src") } },
  build: { outDir: here("dist"), emptyOutDir: true, chunkSizeWarningLimit: 4000 },
  server: { host: "0.0.0.0", port, strictPort: true, allowedHosts: true, fs: { allow: [here("../..")] } },
  preview: { host: "0.0.0.0", port, strictPort: true, allowedHosts: true },
});
