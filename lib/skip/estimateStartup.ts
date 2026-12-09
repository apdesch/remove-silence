const longestStartup = 0.15;

// How long the standby player takes to start, in seconds, averaged with
// what was expected so one slow start doesn't upset the next skip.
const estimateStartup = (expected: number, measured: number) => {
  return Math.min(Math.max((expected + measured) / 2, 0), longestStartup);
};

export default estimateStartup;
