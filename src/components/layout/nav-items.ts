export const NAV_ITEMS = [
  { id: "arte", label: "Arte", href: "/arte" },
  { id: "empresas", label: "Empresas", href: "/empresas" },
  { id: "productos", label: "Productos", href: "/productos" },
  { id: "academy", label: "Academy", href: "/academy" },
] as const;

export type NavItem = (typeof NAV_ITEMS)[number];
