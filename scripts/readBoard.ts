import { z } from "zod";

import type { Card } from "./planBoard.ts";

import runGh from "./runGh.ts";

type Option = Readonly<{ id: string; name: string }>;
type BoardItem = Readonly<{ itemId: string; title: string; card: Card }>;
type Board = Readonly<{
  projectId: string;
  statusFieldId: string;
  options: readonly Option[];
  items: readonly BoardItem[];
}>;
type RawIssue = Readonly<{
  number: number;
  title: string;
  state: string;
  labels: Readonly<{ nodes: readonly Readonly<{ name: string }>[] }>;
  linkedBranches: Readonly<{ totalCount: number }>;
  closedByPullRequestsReferences: Readonly<{ totalCount: number }>;
}>;
type OtherContent = Readonly<Record<string, never>>;
type ItemContent = RawIssue | OtherContent | null;
type RawItem = Readonly<{
  id: string;
  fieldValueByName: Readonly<{ name?: string }> | null;
  content: ItemContent;
}>;
type RawProject = Readonly<{
  id: string;
  field: Readonly<{ id: string; options: readonly Option[] }>;
  items: Readonly<{
    pageInfo: Readonly<{ hasNextPage: boolean }>;
    nodes: readonly RawItem[];
  }>;
}>;

// Items come back in the board's order, so each column keeps its own.
const boardQuery = `query {
  viewer { projectV2(number: 1) {
    id
    field(name: "Status") {
      ... on ProjectV2SingleSelectField { id options { id name } }
    }
    items(first: 100) {
      pageInfo { hasNextPage }
      nodes {
        id
        fieldValueByName(name: "Status") {
          ... on ProjectV2ItemFieldSingleSelectValue { name }
        }
        content { ... on Issue {
          number title state
          labels(first: 20) { nodes { name } }
          linkedBranches(first: 1) { totalCount }
          closedByPullRequestsReferences(first: 1) { totalCount }
        } }
      }
    }
  } }
}`;

const tooManyCards = "The board has over 100 cards; page through them.";

const optionSchema: z.ZodType<Option> = z.object({
  id: z.string(),
  name: z.string(),
});
const issueSchema: z.ZodType<RawIssue> = z.object({
  number: z.number(),
  title: z.string(),
  state: z.string(),
  labels: z.object({ nodes: z.array(z.object({ name: z.string() })) }),
  linkedBranches: z.object({ totalCount: z.number() }),
  closedByPullRequestsReferences: z.object({ totalCount: z.number() }),
});
const itemSchema: z.ZodType<RawItem> = z.object({
  id: z.string(),
  fieldValueByName: z.object({ name: z.string().optional() }).nullable(),
  content: z.union([issueSchema, z.object({}).strict()]).nullable(),
});
const projectSchema: z.ZodType<RawProject> = z.object({
  id: z.string(),
  field: z.object({ id: z.string(), options: z.array(optionSchema) }),
  items: z.object({
    pageInfo: z.object({ hasNextPage: z.boolean() }),
    nodes: z.array(itemSchema),
  }),
});
const responseSchema = z.object({
  data: z.object({ viewer: z.object({ projectV2: projectSchema }) }),
});

const isIssue = (content: ItemContent): content is RawIssue => {
  return content !== null && "number" in content;
};

const toBoardItem = (item: RawItem): BoardItem[] => {
  const issue = item.content;
  if (!isIssue(issue)) return [];
  const priority = issue.labels.nodes
    .map((label) => label.name)
    .find((name) => /^P[0-3]$/.test(name));
  const card: Card = {
    number: issue.number,
    column: item.fieldValueByName?.name ?? "Backlog",
    priority: priority ?? null,
    isClosed: issue.state === "CLOSED",
    hasBranch: issue.linkedBranches.totalCount > 0,
    hasOpenPullRequest: issue.closedByPullRequestsReferences.totalCount > 0,
  };
  return [{ itemId: item.id, title: issue.title, card }];
};

const readBoard = (): Board => {
  const raw = runGh(["api", "graphql", "-f", `query=${boardQuery}`]);
  const project = responseSchema.parse(JSON.parse(raw)).data.viewer.projectV2;
  if (project.items.pageInfo.hasNextPage) throw new Error(tooManyCards);

  return {
    projectId: project.id,
    statusFieldId: project.field.id,
    options: project.field.options,
    items: project.items.nodes.flatMap(toBoardItem),
  };
};

export type { Board };
export default readBoard;
