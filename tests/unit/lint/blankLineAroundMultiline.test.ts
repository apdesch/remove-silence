import { RuleTester } from "eslint";
import { describe, it } from "vitest";

import blankLineAroundMultiline from "@/lint/blankLineAroundMultiline";

const ruleTester = new RuleTester();
const lines = (...source: string[]) => source.join("\n");
const missing = [{ messageId: "missing" }];

// RuleTester runs its cases at once and throws on the first failure when
// it isn't given a test framework's describe and it.
const check = (
  valid: readonly string[],
  invalid: readonly Readonly<{ code: string; output: string }>[],
) => {
  ruleTester.run("blank-line-around-multiline", blankLineAroundMultiline, {
    valid: [...valid],
    invalid: invalid.map((each) => ({ ...each, errors: missing })),
  });
};

describe("blankLineAroundMultiline", () => {
  it("lets one-line statements stay grouped", () => {
    check([lines("const a = 1;", "const b = 2;", "export default b;")], []);
  });

  it("passes multi-line statements with a blank line around them", () => {
    check(
      [lines("const a = 1;", "", "const b = {", "  c: a,", "};", "", "f(b);")],
      [],
    );
  });

  it("adds a blank line after a multi-line statement", () => {
    check([], [
      {
        code: lines("const a = {", "  b: 1,", "};", "const c = a;"),
        output: lines("const a = {", "  b: 1,", "};", "", "const c = a;"),
      },
      {
        code: lines("const a = {", "  b: 1,", "};", "export default a;"),
        output: lines("const a = {", "  b: 1,", "};", "", "export default a;"),
      },
    ]);
  });

  it("adds a blank line before a multi-line statement", () => {
    check([], [
      {
        code: lines("const a = 1;", "const b = {", "  c: a,", "};"),
        output: lines("const a = 1;", "", "const b = {", "  c: a,", "};"),
      },
      {
        code: lines('import a from "a";', "const b = {", "  c: a,", "};"),
        output: lines(
          'import a from "a";',
          "",
          "const b = {",
          "  c: a,",
          "};",
        ),
      },
    ]);
  });

  it("keeps a comment with the statement it explains", () => {
    check(
      [lines("const a = 1;", "", "// Why.", "const b = {", "  c: a,", "};")],
      [
        {
          code: lines(
            "const a = 1;",
            "// Why.",
            "const b = {",
            "  c: a,",
            "};",
          ),
          output: lines(
            "const a = 1;",
            "",
            "// Why.",
            "const b = {",
            "  c: a,",
            "};",
          ),
        },
      ],
    );
  });

  it("leaves a trailing comment on the statement's own line", () => {
    check([lines("const a = {", "  b: 1,", "}; // Note.", "", "f(a);")], [
      {
        code: lines("const a = {", "  b: 1,", "}; // Note.", "f(a);"),
        output: lines("const a = {", "  b: 1,", "}; // Note.", "", "f(a);"),
      },
    ]);
  });

  it("leaves imports and function bodies alone", () => {
    check(
      [
        lines('import a from "a";', "import {", "  b,", '} from "b";'),
        lines(
          "const f = () => {",
          "  const a = {",
          "    b: 1,",
          "  };",
          "  return a;",
          "};",
        ),
      ],
      [],
    );
  });
});
