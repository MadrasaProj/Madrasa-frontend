const ALLOWED_TAGS = new Set([
  "A", "B", "BLOCKQUOTE", "BR", "DIV", "EM", "H1", "H2", "H3", "H4", "H5", "H6",
  "I", "IMG", "LI", "OL", "P", "SPAN", "STRONG", "U", "UL",
]);
const REMOVE_WITH_CONTENT = new Set([
  "IFRAME", "OBJECT", "SCRIPT", "STYLE", "SVG", "MATH", "TEMPLATE", "VIDEO", "AUDIO",
]);

function isSafeUrl(value: string, image = false): boolean {
  const candidate = value.trim();
  if (!candidate) return false;
  // Reject control characters that can obscure URL parsing or filtering.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(candidate)) return false;
  if (image && /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/]+=*$/i.test(candidate)) return true;

  try {
    const base = typeof window === "undefined" ? "https://localhost/" : window.location.origin;
    const url = new URL(candidate, base);
    if (url.username || url.password) return false;
    if (image) return ["http:", "https:", "blob:"].includes(url.protocol);
    return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol);
  } catch {
    return false;
  }
}

/** Keep basic diary formatting while removing executable markup and unsafe URLs. */
export function sanitizeHtml(html: string | null | undefined): string {
  if (!html) return "";
  if (typeof DOMParser === "undefined") {
    return html.replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[char]!);
  }

  const document = new DOMParser().parseFromString(html, "text/html");
  for (const element of Array.from(document.body.querySelectorAll("*"))) {
    if (REMOVE_WITH_CONTENT.has(element.tagName)) {
      element.remove();
      continue;
    }
    if (!ALLOWED_TAGS.has(element.tagName)) {
      element.replaceWith(...Array.from(element.childNodes));
      continue;
    }

    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase();
      if (name === "class" && ["IMG", "A"].includes(element.tagName)) continue;
      if (element.tagName === "A" && name === "href" && isSafeUrl(attribute.value)) continue;
      if (element.tagName === "IMG" && ["src", "alt", "width", "height"].includes(name)) {
        if (name !== "src" || isSafeUrl(attribute.value, true)) continue;
      }
      element.removeAttribute(attribute.name);
    }

    if (element.tagName === "A" && element.getAttribute("target") === "_blank") {
      element.setAttribute("rel", "noopener noreferrer");
    }
    if (element.tagName === "IMG") {
      element.setAttribute("loading", "lazy");
      element.setAttribute("referrerpolicy", "no-referrer");
    }
  }
  return document.body.innerHTML;
}
