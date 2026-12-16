export function extractHomeAnchorId(href: string): string | null {
  if (!href.startsWith("/#") || href.length <= 2) {
    return null;
  }
  return href.slice(2);
}

export function isActiveRoute(
  href: string,
  pathname: string,
  activeSection: string,
): boolean {
  const anchorId = extractHomeAnchorId(href);
  if (anchorId !== null) {
    return pathname === "/" && activeSection === anchorId;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
