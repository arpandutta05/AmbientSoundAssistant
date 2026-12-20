import react from "eslint-plugin-react";
import globals from "globals";
export default [
  { ignores: ["dist/**", "test-results/**"] },
  {
    files: ["**/*.{js,jsx}"],
    plugins: { react },
    languageOptions: {
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.serviceworker,
        AudioWorkletProcessor: "readonly",
        sampleRate: "readonly",
        registerProcessor: "readonly",
      },
    },
    rules: {
      "react/jsx-uses-vars": "error",
      "no-unused-vars": "error",
      "no-undef": "error",
      "no-unreachable": "error",
      "no-dupe-keys": "error",
      "no-constant-condition": "error",
    },
  },
];
