// GitHub's API returns at most 100 items a page; each page names the cursor
// for the next, until the last page names none.
const readAllPages = <Page>(
  readPage: (cursor: string | null) => Page,
  nextCursor: (page: Page) => string | null,
) => {
  const pages: Page[] = [];
  let cursor: string | null = null;
  do {
    const page = readPage(cursor);
    pages.push(page);
    cursor = nextCursor(page);
  } while (cursor !== null);
  return pages;
};

export default readAllPages;
