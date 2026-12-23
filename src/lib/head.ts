/** Head tags for an in-app screen. Signed-in screens are not for search engines. */
export function pageHead(title: string, description: string) {
  const full = `${title} — Yıldızım`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
