"use client";

import type { ReactNode } from "react";
import { catchError, type ErrorInfo } from "next/error";

type SectionFallbackProps = { name: string };
type SectionFallbackRenderer = (
  props: SectionFallbackProps,
  errorInfo: ErrorInfo
) => ReactNode;

const SectionFallback: SectionFallbackRenderer = ({ name }, { retry }) => (
  <div
    role="alert"
    className="flex flex-col items-center gap-3 text-sm text-foreground"
  >
    <p>Something went wrong in the {name}.</p>
    <button
      type="button"
      onClick={() => retry()}
      className="rounded-md border border-border px-3 py-1.5 hover:bg-muted"
    >
      Try again
    </button>
  </div>
);

const SectionBoundary = catchError(SectionFallback);

export default SectionBoundary;
