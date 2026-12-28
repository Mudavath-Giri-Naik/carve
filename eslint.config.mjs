import next from "eslint-config-next/core-web-vitals";
const config = [
  ...next,
  {
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/purity": "off",
    },
  },
  { ignores: [".next/**", "components/ui/**"] },
];
export default config;
