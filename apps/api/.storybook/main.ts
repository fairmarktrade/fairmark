import type { StorybookConfig } from "@storybook/html-vite";
const config: StorybookConfig = {
  stories: ["../src/web/**/*.stories.ts"],
  staticDirs: ["../public"],
  framework: "@storybook/html-vite",
};
export default config;
