import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

type Source = Readonly<{ path: string; text: string }>;

const pnpmCommands = [
  "add",
  "audit",
  "exec",
  "install",
  "outdated",
  "view",
];

const listTracked = (patterns: readonly string[]) => {
  const output = execFileSync("git", ["ls-files", "--cached", ...patterns], {
    encoding: "utf8",
  });
  return output.split("\n").filter((path) => path !== "" && existsSync(path));
};

const readSource = (path: string): Source => {
  return { path, text: readFileSync(path, "utf8") };
};

// Tests are left out: this one holds the patterns it looks for.
const sources = listTracked(["*.md", "*.ts", "*.tsx", "*.mjs"])
  .filter((path) => !path.startsWith("tests/"))
  .map(readSource);

const docs = sources.filter(({ path }) => path.endsWith(".md"));

const findAll = (text: string, pattern: RegExp) => {
  return [...text.matchAll(pattern)].map((match) => match[1] ?? "");
};

const readDoc = (name: string) => {
  return docs.find(({ path }) => path === `docs/${name}.md`)?.text ?? "";
};

// A decision is a record of its time, so it may name what's gone since.
const currentDocs = docs.filter(({ path }) => path !== "docs/DECISIONS.md");

// A file the app makes while it runs, and a Next.js convention.
const otherFiles = ["keyframe-gap.json", "proxy.ts"];

// The docs name most files without their folder.
const trackedNames = listTracked([]).map((path) => basename(path));

const isKnownFile = (name: string) => {
  const names = [...trackedNames, ...otherFiles];
  return existsSync(name) || names.includes(basename(name));
};

const readHeadingNumbers = (text: string) => findAll(text, /^## (\d+)\. /gm);

// "MEDIA §5 and §7" names its doc once, and a line may break in between.
const sectionPattern = new RegExp(
  "(?:(?:docs/)?([A-Z][A-Z_]+)(?:\\.md)?`?[\\s/]+)?" +
  "(§\\d+(?:(?:, and |, | and | to )§\\d+)*)",
  "g",
);

// A bare "§5" means the doc it's in, or the one named last when the file has
// no numbered sections of its own, as in code.
const findMissingSections = ({ path, text }: Source) => {
  const ownName = basename(path, ".md");
  const hasOwnSections = readHeadingNumbers(readDoc(ownName)).length > 0;
  let lastNamed = ownName;
  return [...text.matchAll(sectionPattern)].flatMap((match) => {
    lastNamed = match[1] ?? lastNamed;
    const doc = match[1] ?? (hasOwnSections ? ownName : lastNamed);
    const headings = readHeadingNumbers(readDoc(doc));
    return findAll(match[2] ?? "", /§(\d+)/g)
      .filter((section) => !headings.includes(section))
      .map((section) => `${path}: ${doc} §${section}`);
  });
};

const decisionNumbers = readHeadingNumbers(readDoc("DECISIONS"));

const findMissingDecisions = ({ path, text }: Source) => {
  const isDecisions = path === "docs/DECISIONS.md";
  const pattern = isDecisions ? /(?<!issue )#(\d+)/g : /DECISIONS(?:\.md)?`? #(\d+)/g;
  return findAll(text, pattern)
    .filter((number) => !decisionNumbers.includes(number))
    .map((number) => `${path}: decision #${number}`);
};

describe("what the docs point to", () => {
  it("names only files that exist", () => {
    const missing = currentDocs.flatMap(({ path, text }) => {
      const pattern = /`([\w@./-]+\.(?:md|tsx?|mjs|json|ya?ml|svg))`/g;
      const names = findAll(text, pattern);
      return names
        .filter((name) => !isKnownFile(name))
        .map((name) => `${path}: ${name}`);
    });
    expect(missing).toEqual([]);
  });

  it("links only to files that exist", () => {
    const broken = docs.flatMap(({ path, text }) => {
      return findAll(text, /\]\((?!https?:|#)([^)\s#]+)[^)]*\)/g)
        .filter((link) => !existsSync(join(dirname(path), link)))
        .map((link) => `${path}: ${link}`);
    });
    expect(broken).toEqual([]);
  });

  it("names only commands that exist", () => {
    const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
    const known = [...Object.keys(scripts), ...pnpmCommands];
    const unknown = currentDocs.flatMap(({ path, text }) => {
      return findAll(text, /(?:`|^)pnpm ([\w:]+)/gm)
        .filter((command) => !known.includes(command))
        .map((command) => `${path}: pnpm ${command}`);
    });
    expect(unknown).toEqual([]);
  });

  it("points only to sections that exist, in docs and in code", () => {
    expect(sources.flatMap(findMissingSections)).toEqual([]);
  });

  it("points only to decisions that exist, in docs and in code", () => {
    expect(sources.flatMap(findMissingDecisions)).toEqual([]);
  });

  it("numbers the decisions in order", () => {
    const inOrder = decisionNumbers.map((_, index) => String(index + 1));
    expect(decisionNumbers).toEqual(inOrder);
  });
});
