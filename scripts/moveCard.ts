import { execFileSync } from "node:child_process";

type StatusOption = Readonly<{ id: string; name: string }>;
type StatusField = Readonly<{ id: string; options: readonly StatusOption[] }>;

// The project board (TOOLING); a card is added first if it isn't there.
const boardNumber = "1";
const columns = [
  "Backlog",
  "Ready",
  "Up next",
  "In progress",
  "In review",
  "Done",
];

const runGh = (args: readonly string[]) => {
  return execFileSync("gh", [...args], { encoding: "utf8" }).trim();
};

const readJson = (args: readonly string[]): unknown => {
  return JSON.parse(runGh([...args, "--format", "json"]));
};

const isStatusField = (value: unknown): value is StatusField => {
  return typeof value === "object" && value !== null &&
    Reflect.get(value, "name") === "Status" &&
    Array.isArray(Reflect.get(value, "options"));
};

const readStatusField = () => {
  const args = ["project", "field-list", boardNumber, "--owner", "@me"];
  const list = readJson(args);
  const fields: unknown = Reflect.get(Object(list), "fields");
  const found = Array.isArray(fields) ? fields.find(isStatusField) : null;
  if (!found) throw new Error("The board has no Status field.");
  return found;
};

const readProjectId = () => {
  const project = readJson(["project", "view", boardNumber, "--owner", "@me"]);
  return String(Reflect.get(Object(project), "id"));
};

const addCard = (issueUrl: string) => {
  const args = ["project", "item-add", boardNumber, "--owner", "@me"];
  const item = readJson([...args, "--url", issueUrl]);
  return String(Reflect.get(Object(item), "id"));
};

const moveCard = (issue: string, column: string) => {
  if (!/^\d+$/.test(issue) || !columns.includes(column)) {
    console.error(`Usage: pnpm card <issue> "${columns.join('" | "')}"`);
    return 1;
  }
  const field = readStatusField();
  const option = field.options.find((choice) => choice.name === column);
  if (!option) throw new Error(`The board has no "${column}" column.`);
  const url = runGh(["issue", "view", issue, "--json", "url", "-q", ".url"]);
  runGh([
    "project", "item-edit",
    "--project-id", readProjectId(),
    "--id", addCard(url),
    "--field-id", field.id,
    "--single-select-option-id", option.id,
  ]);
  console.log(`#${issue} → ${column}`);
  return 0;
};

const [issueNumber = "", columnName = ""] = process.argv.slice(2);

if (import.meta.main) process.exitCode = moveCard(issueNumber, columnName);

