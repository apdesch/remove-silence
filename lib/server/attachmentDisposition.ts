// Saves the response as a file. Old clients read the plain name, with
// anything outside printable ASCII (or a quote) replaced; others read the
// exact UTF-8 name (RFC 6266).
const attachmentDisposition = (fileName: string) => {
  const plain = fileName.replace(/[^\x20-\x7e]|["\\]/g, "_");
  const exact = encodeURIComponent(fileName);
  return `attachment; filename="${plain}"; filename*=UTF-8''${exact}`;
};

export default attachmentDisposition;
