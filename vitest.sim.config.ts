import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config";

// Runs the headless balance simulation (src/sim/*.sim.ts), which `npm test` skips.
export default mergeConfig(viteConfig, defineConfig({
  test: {
    include: ["src/sim/**/*.sim.ts"],
    reporters: ["default"],
  },
}));
