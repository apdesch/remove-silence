---
name: design
description: Hold a design discussion for a proposed feature or change, like a product designer - the problem, options with trade-offs, scope and spec checks, then a flow and a mockup, ending with an issue draft. Never changes the project. Use when the user proposes a feature or types /design.
argument-hint: <the feature or change to design>
---

# Design a feature

**This skill never changes the project's code, docs or dependencies.** It ends by asking; anything agreed becomes an
issue (`/backlog`) or goes through the normal flow, only after the user says to continue.

## 1. Understand

- Restate the idea in one or two sentences, in the user's words.
- **The problem:** what's hard or impossible today, and for whom (a podcaster, a video editor, someone on a phone).
- **How it works now:** read only what's needed: the DESIGN_SPEC section, the component or `lib/` module, the
  related DECISIONS entries and open issues.
- Ask at most two questions, only when the answer changes the design.

## 2. Check fit

- **Scope:** the app finds and removes silence (DECISIONS #104). Say so plainly if the idea is outside it.
- **Rules it touches:** exact timing, fail gracefully (DESIGN_SPEC §13), spacing and controls (§5, §8), responsive
  layout (§7), keyboard shortcuts (§11), localhost-only security.
- **Size** on the version scale: patch, minor or major; and which milestone it fits.

## 3. Options

- Two or three ways to do it, each with what it looks like, what it costs (files, risk, performance) and what it
  rules out. Include "don't build it" when that's honest.
- **Recommend one,** with the reason. The user decides.

## 4. Show it

For the chosen option:
- a chart with `/flow` when it changes a flow
- a mockup with `/mockup` when it changes the screen, at desktop and phone widths

## 5. Close

- Draft the issue in `/backlog`'s format (Summary, Problem, Proposal, Work needed, Risks, Rules, Acceptance
  criteria, Open questions), with the flow and mockup in it.
- Ask whether to file it, change it or drop it. File nothing until the user says so.
