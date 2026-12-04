import { describe, expect, it } from "vitest";

import toXml from "@/lib/export/nle/toXml";

describe("toXml", () => {
  it("writes nested elements, two spaces per level", () => {
    const xml = toXml({
      name: "xmeml",
      attributes: { version: 4 },
      children: [
        { name: "name", children: "interview-cut" },
        { name: "file", attributes: { id: "file-1" } },
      ],
    }, "xmeml");
    expect(xml).toBe([
      "<?xml version=\"1.0\" encoding=\"UTF-8\"?>",
      "<!DOCTYPE xmeml>",
      "<xmeml version=\"4\">",
      "  <name>interview-cut</name>",
      "  <file id=\"file-1\"/>",
      "</xmeml>",
      "",
    ].join("\n"));
  });

  it("escapes names with &, < and quotes", () => {
    const xml = toXml({
      name: "clip",
      attributes: { name: "Q&A \"take\"" },
      children: "Tom & Jerry <final>",
    });
    expect(xml).toContain("<clip name=\"Q&amp;A &quot;take&quot;\">");
    expect(xml).toContain("Tom &amp; Jerry &lt;final&gt;</clip>");
  });
});
