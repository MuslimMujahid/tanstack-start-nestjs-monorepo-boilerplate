import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig({
  server: { port: 3000 },
  resolve: { tsconfigPaths: true },
  plugins: [
    tanstackStart({ srcDirectory: "src" }),
    // Bundles the server with its dependencies and the static files into
    // .output. The preset is pinned because Nitro otherwise picks one from the
    // runtime or host that runs the build.
    nitro({ preset: "node-server" }),
    react(),
  ],
});
