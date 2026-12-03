---
name: flow
description: Draw a Mermaid chart of a user flow, data flow or architecture, current or proposed, in the docs' style. Never changes the project. Use when the user asks for a flowchart or diagram, types /flow, or /design needs one.
argument-hint: <what to chart, e.g. "the upload flow with the no-audio popup">
---

# Draw a flow

**This skill never changes the project's code or docs.** The chart goes in chat (or into an issue draft); putting it
in a doc is a separate, approved commit.

## 1. Pick the chart

- **User flow:** what a person does and sees, step by step (`flowchart TD`), like SYSTEM_DESIGN's main flow.
- **Data flow or pipeline:** what moves between browser, server, ffmpeg and workers (`flowchart LR`).
- **Exchange over time:** requests and responses between parts (`sequenceDiagram`).
- **Before and after:** for a proposed change, two charts, "How it works now" and "Proposal".

Read only the code or doc section the chart describes, so every box is true.

## 2. Draw it

- Short labels in plain words; `<br/>` for a line break; quote labels with punctuation (`["Short error, e.g.<br/>'No
  audio'"]`).
- **No HTML entities or tags other than `<br/>`:** `&lt;video&gt;` decodes to a tag GitHub strips, leaving an empty
  box. Write "video element" instead.
- Decisions as `{Question?}` with labeled arrows (`-- No -->`); start and end as `([…])`; stores as `[(…)]`.
- Real names where they help (`storeUpload`, `/api/media/:id/pcm`), in backticks only outside the chart.
- At most about 15 boxes; split a bigger flow into two charts.
- No colors or `classDef`; the docs' charts are plain.

## 3. Check and close

- Read the chart back against the code or the proposal: every box exists, every arrow happens.
- Show it in a `mermaid` code block, with one line on what it shows.
- Ask whether to change it, add it to an issue, or put it in a doc (which follows `/commit`).
