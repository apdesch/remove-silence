// The queue holds copies and exports together. Every job id starts with its
// upload's id, so deleting the upload can stop all of them; one copy per
// upload.
const copyJobId = (mediaId: string) => `${mediaId}:copy`;

export default copyJobId;
