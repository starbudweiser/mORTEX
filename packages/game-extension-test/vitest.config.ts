import { createRequire } from "node:module";

import { mergeConfig, defineConfig } from "vitest/config";

import baseConfig from "../../vitest.base.config";

const require_ = createRequire(import.meta.url);
const MORTEX_API_MOCK = require_.resolve("@mortex/extension-test-mocks");

export default mergeConfig(
  baseConfig,
  defineConfig({
    resolve: {
      alias: [{ find: /^@nexusmods\/vortex-api$/, replacement: MORTEX_API_MOCK }],
    },
    test: {
      environment: "node",
      include: ["src/**/*.test.ts"],
    },
  }),
);
