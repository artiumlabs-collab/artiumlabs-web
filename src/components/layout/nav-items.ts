export const NAV_ITEMS = [
  { id: "arte", label: "Arte", href: "/#pilar-arte" },
  { id: "empresas", label: "Empresas", href: "/#pilar-empresas" },
  { id: "productos", label: "Productos", href: "/#pilar-productos" },
  { id: "academy", label: "Academy", href: "/#pilar-academy" },
] as const;

export type NavItem = (typeof NAV_ITEMS)[number];
