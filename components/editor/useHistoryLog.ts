import { useEffect } from "react";

import type { History } from "@/lib/history/createHistory";

const isDevelopment = process.env.NODE_ENV === "development";

const useHistoryLog = <Snapshot>(history: History<Snapshot>) => {
  useEffect(() => {
    if (!isDevelopment) return;
    const stack = [...history.past, history.present, ...history.future];
    const index = history.past.length;
    console.log("[undo history]", { snapshot: history.present, stack, index });
  }, [history]);
};

export default useHistoryLog;
