import stylistic from "@stylistic/eslint-plugin";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import functional from "eslint-plugin-functional";
import simpleImportSort from "eslint-plugin-simple-import-sort";

import blankLineAroundMultiline from "./lint/blankLineAroundMultiline.ts";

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
    selector: "TSTypeOperator[operator='keyof']",
    message: "Plain types: write the union of keys as a named type."
  },
  {
    selector: "TSIndexedAccessType",
    message: "Plain types: give the part its own named type."
  },
  {
    selector: "TSTypeQuery",
    message: "Plain types: write the type out instead of typeof."
  },
  {
    selector:
      "ExportNamedDeclaration" +
      "[declaration.type=/^(VariableDeclaration|FunctionDeclaration)$/]",
    message: "Declare first, then export: const name = …; export default name;"
  },
  {
    selector: "ExportDefaultDeclaration[declaration.type!='Identifier']",
    message: "Declare first, then export: const name = …; export default name;"
  },
  {
    selector: "TSAsExpression > TSTypeReference > Identifier[name='const']",
    message: "No `as const`: give the value an explicit type instead."
  },
  {
    selector: "TSSatisfiesExpression",
    message: "No `satisfies`: give the value an explicit type instead."
  },
  {
    selector: "Program > ExportDefaultDeclaration:not(:last-child)",
    message: "export default name; is the last statement in the module."
  },
  {
    selector:
      "ExportNamedDeclaration[exportKind='value'] > ExportSpecifier" +
      ":not([local.name=/^(metadata|viewport|GET|POST|PUT|PATCH|DELETE|register)$/])",
    message: "One default export per module. Named exports are for types only."
  }
];

const componentTyping = {
  selector:
    "VariableDeclarator[id.name=/^[A-Z][a-z]/]" +
    "[init.type='ArrowFunctionExpression']:not([id.typeAnnotation])",
  message: "Type components with FC: const Name: FC<NameProps> = () => …"
};

// Packages, then every type import (in the same order as the groups after
// it), then logic, interface and this folder; side effects last. Type imports
// end in \u0000, so their patterns match the whole path and win.
const importGroups = [
  ["^node:", "^@?\\w"],
  [
    "^(?!@/)@?\\w.*\\u0000$",
    "^@/lib/.*\\u0000$",
    "^@/components/.*\\u0000$",
    "^\\..*\\u0000$",
  ],
  ["^@/lib/"],
  ["^@/components/"],
  ["^\\."],
  ["^\\u0000"],
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  {
    files: ["**/*.{ts,tsx}"],
    plugins: {
      functional,
      "simple-import-sort": simpleImportSort,
      "@stylistic": stylistic,
      local: {
        rules: { "blank-line-around-multiline": blankLineAroundMultiline },
      },
    },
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
      "@stylistic/max-len": [
        "error",
        {
          code: 80,
          ignoreUrls: true,
          ignoreRegExpLiterals: true,
          ignorePattern: '^\\s*// eslint-disable|className="|ClassName = "'
        }
      ],
      "max-params": ["error", 3],
      curly: ["error", "multi-or-nest", "consistent"],
      "@stylistic/nonblock-statement-body-position": ["error", "beside"],
      "@stylistic/implicit-arrow-linebreak": ["error", "beside"],
      // Braces only: all items on one line, or each on its own; objects with
      // four or more properties always go one per line.
      "@stylistic/list-style": [
        "error",
        {
          overrides: {
            "()": "off",
            "[]": "off",
            "<>": "off",
            "{}": { singleLine: { spacing: "always" } },
            ObjectExpression: {
              singleLine: { spacing: "always", maxItems: 3 },
            },
          },
        },
      ],
      "@stylistic/comma-dangle": ["error", "always-multiline"],
      "@stylistic/comma-spacing": ["error", { before: false, after: true }],
      "no-nested-ternary": "error",
      "local/blank-line-around-multiline": "error",
      "@stylistic/no-trailing-spaces": "error",
      // Inside a union, the rule would put a member's closing brace level
      // with its "|"; members keep their deeper indent instead.
      "@stylistic/indent": ["error", 2, { ignoredNodes: ["TSUnionType *"] }],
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
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        { assertionStyle: "never" }
      ],
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/no-floating-promises": "error",
      "simple-import-sort/imports": ["error", { groups: importGroups }],
      "import/consistent-type-specifier-style": ["error", "prefer-top-level"]
    }
  },
  {
    files: [
      "app/**/*.ts",
      "components/**/*.ts",
      "lib/**/*.ts",
      "instrumentation.ts"
    ],
    rules: {
      "max-lines-per-function": [
        "error",
        {
          max: 30,
          skipBlankLines: true,
          skipComments: true
        }
      ],
      complexity: ["error", 8]
    }
  },
  {
    files: ["app/**/*.tsx", "components/**/*.tsx"],
    rules: {
      "no-restricted-syntax": ["error", ...restrictedSyntax, componentTyping]
    }
  },
  {
    files: ["scripts/**/*.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...restrictedSyntax,
        {
          selector: "ImportDeclaration[source.value=/^\\.{1,2}\\/(?!.*\\.ts$)/]",
          message: "Scripts run in plain Node: end relative imports with .ts."
        }
      ]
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
    "public/worklets/**",
    "playwright-report/**"
  ])
]);

export default eslintConfig;
