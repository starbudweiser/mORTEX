import { mergeConfig, defineConfig } from "vitest/config";

import baseConfig from "../../vitest.base.config";

export default mergeConfig(
  baseConfig,
  defineConfig({
    test: {
      name: "@mortex/main",
      environment: "node",
      include: ["src/**/*.test.ts", "*.test.ts"],
      setupFiles: "./src/test-setup.ts",
    },
  }),
);
