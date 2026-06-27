export async function waitForBody(): Promise<HTMLElement> {
  if (document.body) return document.body;

  return new Promise<HTMLElement>((resolve) => {
    const observer = new MutationObserver(() => {
      const body = document.body;
      if (!body) return;

      observer.disconnect();
      resolve(body);
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  });
}
