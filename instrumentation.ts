const register = async () => {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const startup = await import("@/lib/server/startupTasks");
    await startup.default();
  }
};

export { register };
