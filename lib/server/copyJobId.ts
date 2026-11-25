// The queue holds copies and exports together; a copy is keyed by its
// upload, one copy per upload.
const copyJobId = (mediaId: string) => `copy:${mediaId}`;

export default copyJobId;
