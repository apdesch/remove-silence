import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import functional from "eslint-plugin-functional";

const restrictedSyntax = [
  {
    selector: "FunctionDeclaration",
    message: "Use an arrow function: const name = () => {}."
  },
  {
    selector: "FunctionExpression",
    message: "Use an arrow function."
  },
  {
    selector: "ClassDeclaration",
    message: "Use functions and plain data, not classes."
  },
  {
    selector:
      "ExportNamedDeclaration" +
      "[declaration.type=/^(VariableDeclaration|FunctionDeclaration)$/]",
    message: "Declare first, then export: const name = …; export { name };"
  },
  {
    selector: "ExportDefaultDeclaration[declaration.type!='Identifier']",
    message: "Declare first, then export: const name = …; export default name;"
  }
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { functional },
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname
      }
    },
    rules: {
      "func-style": ["error", "expression"],
      "prefer-arrow-callback": "error",
      "no-restricted-syntax": ["error", ...restrictedSyntax],
      "import/prefer-default-export": "error",
      "max-len": [
        "error",
        {
          code: 80,
          ignoreUrls: true,
          ignoreRegExpLiterals: true,
          ignorePattern: "^\\s*// eslint-disable"
        }
      ],
      curly: ["error", "multi-or-nest", "consistent"],
      "nonblock-statement-body-position": ["error", "beside"],
      "implicit-arrow-linebreak": ["error", "beside"],
      "object-curly-newline": [
        "error",
        {
          ObjectExpression: {
            minProperties: 2,
            multiline: true
          },
          ObjectPattern: {
            multiline: true,
            consistent: true
          },
          ImportDeclaration: {
            multiline: true,
            consistent: true
          },
          ExportDeclaration: {
            multiline: true,
            consistent: true
          }
        }
      ],
      "object-property-newline": [
        "error",
        { allowAllPropertiesOnSameLine: false }
      ],
      "comma-dangle": ["error", "never"],
      "object-curly-spacing": ["error", "always"],
      "no-trailing-spaces": "error",
      "id-length": [
        "error",
        {
          min: 2,
          exceptions: ["_", "x", "y"],
          properties: "never"
        }
      ],
      "prefer-const": "error",
      "functional/no-let": ["error", { allowInFunctions: true }],
      "no-param-reassign": ["error", { props: true }],
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-floating-promises": "error"
    }
  },
  {
    files: [
      "app/**/*.{ts,tsx}",
      "components/**/*.{ts,tsx}",
      "lib/**/*.ts",
      "instrumentation.ts"
    ],
    rules: {
      "max-lines-per-function": [
        "error",
        {
          max: 20,
          skipBlankLines: true,
          skipComments: true
        }
      ],
      "max-statements": ["error", 8],
      complexity: ["error", 8]
    }
  },
  {
    files: ["app/**/route.ts", "instrumentation.ts"],
    rules: { "import/prefer-default-export": "off" }
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "test-results/**",
    "playwright-report/**"
  ])
]);

export default eslintConfig;
