type XmlNode = Readonly<{
  name: string;
  attributes?: Readonly<Record<string, string | number>>;
  children?: readonly XmlNode[] | string | number;
}>;

// File names can hold &, <, > or quotes; editors read them back exactly.
const escapeXml = (text: string) => {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;");
};

const toAttributes = (node: XmlNode) => {
  const pairs = Object.entries(node.attributes ?? {});
  return pairs.map(([key, value]) => {
    return ` ${key}="${escapeXml(String(value))}"`;
  }).join("");
};

const toLines = (node: XmlNode, depth: number): string[] => {
  const pad = "  ".repeat(depth);
  const open = `${pad}<${node.name}${toAttributes(node)}`;
  const { children } = node;
  if (children === undefined) return [`${open}/>`];
  const text = escapeXml(String(children));
  if (typeof children !== "object") return [`${open}>${text}</${node.name}>`];
  const inner = children.flatMap((child) => toLines(child, depth + 1));
  return [`${open}>`, ...inner, `${pad}</${node.name}>`];
};

// Serializes an element tree, two spaces per level, with an XML
// declaration and an optional doctype.
const toXml = (root: XmlNode, doctype?: string) => {
  const head = ["<?xml version=\"1.0\" encoding=\"UTF-8\"?>"];
  if (doctype) head.push(`<!DOCTYPE ${doctype}>`);
  return [...head, ...toLines(root, 0), ""].join("\n");
};

export type { XmlNode };
export default toXml;
