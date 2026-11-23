// Fire and forget: the old upload's folder is only temp data, and the
// startup sweep removes anything a failed delete leaves behind.
const deleteMedia = (id: string) => {
  fetch(`/api/media/${id}`, { method: "DELETE" }).catch(() => undefined);
};

export default deleteMedia;
