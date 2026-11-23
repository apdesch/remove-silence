import type { APIRequestContext } from "@playwright/test";

const fetchPcm = async (request: APIRequestContext, id: string) => {
  const response = await request.get(`/api/media/${id}/pcm`);
  const body = await response.body();
  const bytes = body.buffer.slice(
    body.byteOffset,
    body.byteOffset + body.byteLength,
  );
  return new Float32Array(bytes);
};

export default fetchPcm;
