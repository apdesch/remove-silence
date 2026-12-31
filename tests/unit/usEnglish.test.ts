import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Common British spellings, by how each begins. Words both kinds of English
// share, such as "dialogue", stay out.
const britishWords = [
  "colour",
  "behaviour",
  "favour",
  "neighbour",
  "honour",
  "centre",
  "centring",
  "grey",
  "cancelled",
  "cancelling",
  // Not the standard "aria-labelledby".
  "labelled(?!by)",
  "labelling",
  "modelled",
  "modelling",
  "travelled",
  "travelling",
  "analyse",
  "analysing",
  "catalogue",
  "licence",
  "defence",
  "artefact",
  "whilst",
];

// "organise" and its like, but not "exercise" or "otherwise".
const britishStems = [
  "custom",
  "final",
  "initial",
  "maxim",
  "minim",
  "normal",
  "optim",
  "organ",
  "recogn",
  "serial",
  "summar",
  "synchron",
  "visual",
];

// Also finds a word inside a name, such as "backgroundColour".
const pattern = new RegExp(
  `${britishWords.join("|")}|(?:${britishStems.join("|")})is(?:e|ing|ation)`,
  "gi",
);

const listFiles = () => {
  const output = execFileSync("git", ["ls-files", "--cached"], {
    encoding: "utf8",
  });
  const textFile = /\.(?:md|tsx?|mjs|css|json|ya?ml)$/;
  const skipped = ["pnpm-lock.yaml", "tests/unit/usEnglish.test.ts"];
  return output
    .split("\n")
    .filter((path) => textFile.test(path) && !skipped.includes(path))
    .filter((path) => existsSync(path));
};

describe("US English", () => {
  it("is used in every file", () => {
    const found = listFiles().flatMap((path) => {
      const lines = readFileSync(path, "utf8").split("\n");
      return lines.flatMap((line, index) => {
        const words = line.match(pattern) ?? [];
        return words.map((word) => `${path}:${index + 1} ${word}`);
      });
    });
    expect(found).toEqual([]);
  });
});
