import type { StorybookConfig } from "@storybook/html-vite";
const config: StorybookConfig = {
  stories: ["../src/web/**/*.stories.ts"],
  framework: "@storybook/html-vite",
};
export default config;
