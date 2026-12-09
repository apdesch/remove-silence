import { z } from "zod";

import type { Card } from "./planBoard.ts";
import type { SprintDates } from "./sprintTiming.ts";

import readAllPages from "./readAllPages.ts";
import runGh from "./runGh.ts";
import sprintTiming from "./sprintTiming.ts";

type Option = Readonly<{ id: string; name: string }>;
type BoardItem = Readonly<{ itemId: string; title: string; card: Card }>;

type Sprint = Readonly<{
  id: string;
  title: string;
  startDate: string;
  duration: number;
}>;

type SprintField = Readonly<{ id: string; sprints: readonly Sprint[] }>;

type Board = Readonly<{
  projectId: string;
  statusFieldId: string;
  options: readonly Option[];
  sprintField: SprintField | null;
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
type RawSprintValue = Readonly<Partial<SprintDates>> | null;

type RawItem = Readonly<{
  id: string;
  status: Readonly<{ name?: string }> | null;
  sprint: RawSprintValue;
  content: ItemContent;
}>;

type RawSprintField = Readonly<{
  id?: string;
  configuration?: Readonly<{
    iterations: readonly Sprint[];
    completedIterations: readonly Sprint[];
  }>;
}>;

type RawProject = Readonly<{
  id: string;
  field: Readonly<{ id: string; options: readonly Option[] }>;
  sprintField: RawSprintField | null;
  items: Readonly<{
    pageInfo: Readonly<{ hasNextPage: boolean; endCursor: string | null }>;
    nodes: readonly RawItem[];
  }>;
}>;

// Items come back in the board's order, so each column keeps its own.
const boardQuery = `query($after: String) {
  viewer { projectV2(number: 1) {
    id
    field(name: "Status") {
      ... on ProjectV2SingleSelectField { id options { id name } }
    }
    sprintField: field(name: "Sprint") {
      ... on ProjectV2IterationField { id configuration {
        iterations { id title startDate duration }
        completedIterations { id title startDate duration }
      } }
    }
    items(first: 100, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes {
        id
        status: fieldValueByName(name: "Status") {
          ... on ProjectV2ItemFieldSingleSelectValue { name }
        }
        sprint: fieldValueByName(name: "Sprint") {
          ... on ProjectV2ItemFieldIterationValue { startDate duration }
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

const sprintSchema: z.ZodType<Sprint> = z.object({
  id: z.string(),
  title: z.string(),
  startDate: z.string(),
  duration: z.number(),
});

const itemSchema: z.ZodType<RawItem> = z.object({
  id: z.string(),
  status: z.object({ name: z.string().optional() }).nullable(),
  sprint: z.object({
    startDate: z.string().optional(),
    duration: z.number().optional(),
  }).nullable(),
  content: z.union([issueSchema, z.object({}).strict()]).nullable(),
});

const sprintFieldSchema: z.ZodType<RawSprintField> = z.object({
  id: z.string().optional(),
  configuration: z.object({
    iterations: z.array(sprintSchema),
    completedIterations: z.array(sprintSchema),
  }).optional(),
});

const projectSchema: z.ZodType<RawProject> = z.object({
  id: z.string(),
  field: z.object({ id: z.string(), options: z.array(optionSchema) }),
  sprintField: sprintFieldSchema.nullable(),
  items: z.object({
    pageInfo: z.object({
      hasNextPage: z.boolean(),
      endCursor: z.string().nullable(),
    }),
    nodes: z.array(itemSchema),
  }),
});

const responseSchema = z.object({
  data: z.object({ viewer: z.object({ projectV2: projectSchema }) }),
});

const isIssue = (content: ItemContent): content is RawIssue => {
  return content !== null && "number" in content;
};

// The local date, as the board's sprints count days.
const today = () => new Date().toLocaleDateString("en-CA");

const timingOf = (sprint: RawSprintValue) => {
  const { startDate, duration } = sprint ?? {};
  if (startDate === undefined || duration === undefined) return null;
  return sprintTiming({ startDate, duration }, today());
};

const readSprintField = (raw: RawSprintField | null): SprintField | null => {
  const { id, configuration } = raw ?? {};
  if (id === undefined || !configuration) return null;
  const { completedIterations, iterations } = configuration;
  return { id, sprints: [...completedIterations, ...iterations] };
};

const toBoardItem = (item: RawItem): BoardItem[] => {
  const issue = item.content;
  if (!isIssue(issue)) return [];
  const priority = issue.labels.nodes
    .map((label) => label.name)
    .find((name) => /^P[0-3]$/.test(name));
  const card: Card = {
    number: issue.number,
    column: item.status?.name ?? "Backlog",
    priority: priority ?? null,
    isClosed: issue.state === "CLOSED",
    hasBranch: issue.linkedBranches.totalCount > 0,
    hasOpenPullRequest: issue.closedByPullRequestsReferences.totalCount > 0,
    sprint: timingOf(item.sprint),
  };
  return [{ itemId: item.id, title: issue.title, card }];
};

const readPage = (cursor: string | null) => {
  const after = cursor === null ? [] : ["-f", `after=${cursor}`];
  const query = `query=${boardQuery}`;
  const raw = runGh(["api", "graphql", "-f", query, ...after]);
  return responseSchema.parse(JSON.parse(raw)).data.viewer.projectV2;
};

const nextCursor = (project: RawProject) => {
  const { hasNextPage, endCursor } = project.items.pageInfo;
  return hasNextPage ? endCursor : null;
};

// Every page repeats the project's fields; the first page's are used.
const readBoard = (): Board => {
  const pages = readAllPages(readPage, nextCursor);
  const [project] = pages;
  if (!project) throw new Error("The board couldn't be read.");

  return {
    projectId: project.id,
    statusFieldId: project.field.id,
    options: project.field.options,
    sprintField: readSprintField(project.sprintField),
    items: pages.flatMap((page) => page.items.nodes).flatMap(toBoardItem),
  };
};

export type { Board, Sprint };
export default readBoard;
