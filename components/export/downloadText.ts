// Saves text the page made itself (an editor timeline) as a file.
const downloadText = (fileName: string, text: string, type: string) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  // The click has started the download; the URL isn't needed after it.
  setTimeout(() => URL.revokeObjectURL(url), 0);
};

export default downloadText;
