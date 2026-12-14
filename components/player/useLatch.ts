import { useState } from "react";

// True from the first render where value is true, and true after that.
const useLatch = (value: boolean) => {
  const [isLatched, setIsLatched] = useState(value);
  // Set during render, React's pattern for state derived from props: the
  // extra render happens before anything is painted.
  if (value && !isLatched) setIsLatched(true);
  return value || isLatched;
};

export default useLatch;
