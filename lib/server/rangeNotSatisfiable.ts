const rangeNotSatisfiable = (sizeBytes: number) => {
  const headers = { "Content-Range": `bytes */${sizeBytes}` };
  return new Response(null, { status: 416, headers });
};

export default rangeNotSatisfiable;
