import type { Rule } from "eslint";

type Position = Readonly<{ line: number }>;

type Located = Readonly<{
  type: string;
  loc?: Readonly<{ start: Position; end: Position }> | null;
}>;

// simple-import-sort owns the spacing between imports.
const isImport = (node: Located) => node.type === "ImportDeclaration";

const isMultiline = (node: Located) => {
  return Boolean(node.loc && node.loc.end.line > node.loc.start.line);
};

const needsBlankLine = (previous: Located, next: Located) => {
  if (isImport(previous) && isImport(next)) return false;
  return isMultiline(previous) || isMultiline(next);
};

// The built-in padding rules also reach into function bodies, which keep
// their own spacing; this one looks only at a file's top level (#147).
const blankLineAroundMultiline: Rule.RuleModule = {
  meta: {
    type: "layout",
    fixable: "whitespace",
    docs: {
      description: "A blank line around each multi-line top-level statement",
    },
    messages: {
      missing:
        "Put a blank line between a multi-line top-level declaration " +
        "and its neighbor.",
    },
    schema: [],
  },
  create: (context) => {
    const { sourceCode } = context;
    return {
      Program: (program) => {
        for (const [index, next] of program.body.entries()) {
          const previous = program.body[index - 1];
          if (!previous?.loc || !next.loc) continue;
          if (!needsBlankLine(previous, next)) continue;
          const previousEnd = previous.loc.end.line;
          // A comment below the previous statement belongs to the next, so
          // the blank line goes above the comment.
          const comment = sourceCode.getCommentsBefore(next).find((each) => {
            return (each.loc?.start.line ?? 0) > previousEnd;
          });
          const top = comment?.loc?.start.line ?? next.loc.start.line;
          if (top !== previousEnd + 1) continue;
          const start = sourceCode.getIndexFromLoc({ line: top, column: 0 });
          context.report({
            node: next,
            messageId: "missing",
            fix: (fixer) => fixer.insertTextBeforeRange([start, start], "\n"),
          });
        }
      },
    };
  },
};

export default blankLineAroundMultiline;
