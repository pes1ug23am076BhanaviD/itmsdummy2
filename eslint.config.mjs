import js from "@eslint/js";
import globals from "globals";
import pluginReact from "eslint-plugin-react";
import { defineConfig } from "eslint/config";

export default defineConfig([
  // Default: browser globals for frontend
  {
    files: ["frontend/src/**/*.{js,jsx}"],
    plugins: { js },
    extends: ["js/recommended"],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { ecmaVersion: "latest", sourceType: "module" }
    },
    settings: { react: { version: "detect" } }
  },
  // Node.js globals for backend
  {
    files: ["backend/**/*.{js,cjs}"],
    plugins: { js },
    extends: ["js/recommended"],
    languageOptions: {
      globals: globals.node,
      parserOptions: { ecmaVersion: "latest", sourceType: "script" }
    }
  },
  // Node.js globals for root scripts
  {
    files: ["*.js", "database/*.js"],
    plugins: { js },
    extends: ["js/recommended"],
    languageOptions: {
      globals: globals.node,
      parserOptions: { ecmaVersion: "latest", sourceType: "script" }
    }
  },
  // React config for frontend tests
  pluginReact.configs.flat.recommended,
]);
