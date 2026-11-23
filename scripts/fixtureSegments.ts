type Segment = Readonly<{ kind: "tone" | "silence"; seconds: number }>;

const fixtureSegments: readonly Segment[] = [
  { kind: "tone", seconds: 2 },
  { kind: "silence", seconds: 1.5 },
  { kind: "tone", seconds: 3 },
  { kind: "silence", seconds: 0.4 },
  { kind: "tone", seconds: 2 },
  { kind: "silence", seconds: 2 },
];

export type { Segment };
export default fixtureSegments;
