export interface HomeHeroMedia {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  coordinates: string;
}

export interface HomePillar {
  index: string;
  total: string;
  id: string;
  anchorId: string;
  title: string;
  tag: string;
  subtitle: string;
  description: string;
  highlights: readonly [string, string];
  statusLabel: string;
  image: {
    src: string;
    width: number;
    height: number;
    alt: string;
    objectPositionClass: string;
    plateLabel: string;
  };
  primaryCta: {
    label: string;
    href: string;
  };
  secondaryCta: {
    label: string;
    href: string;
  };
}

export interface StudioPrinciple {
  code: string;
  title: string;
  detail: string;
}

export const HOME_HERO_MEDIA: HomeHeroMedia = {
  src: "/images/home/hero.webp",
  width: 1920,
  height: 1283,
  alt: "Arroyo de aguas turquesa rodeado de helechos y follaje del bosque nuboso de Alta Verapaz bajo luz natural filtrada",
  caption: "Territorio de origen · Bosque nuboso de Alta Verapaz",
  coordinates: "15.47° N · 90.37° W",
};

export const ECOSYSTEM_PILLARS: readonly HomePillar[] = [
  {
    index: "01",
    total: "04",
    id: "arte",
    anchorId: "pilar-arte",
    title: "Arte",
    tag: "Phygital Art",
    subtitle: "Galería curatorial, artesanías y trazabilidad IDAR",
    description:
      "Obras originales y piezas de oficio con ficha verificable, cadena de custodia y certificación física-digital mediante QR y chip NFC.",
    highlights: ["Certificación IDAR · QR & NFC", "Cadena de custodia pública"],
    statusLabel: "Módulo en montaje · Oleada 1",
    image: {
      src: "/images/home/arte.webp",
      width: 1440,
      height: 1440,
      alt: "Pintura al óleo expresionista en tonos carmesí, ocre y azul cobalto con marco dorado clásico exhibida sobre muro de galería con placa museográfica",
      objectPositionClass: "object-center",
      plateLabel: "Sala 01 · Colección & Oficio",
    },
    primaryCta: {
      label: "Siguiente pilar: Empresas",
      href: "#pilar-empresas",
    },
    secondaryCta: {
      label: "Ver estándares IDAR",
      href: "#principios",
    },
  },
  {
    index: "02",
    total: "04",
    id: "empresas",
    anchorId: "pilar-empresas",
    title: "Empresas",
    tag: "Enterprise",
    subtitle: "Soluciones creativas y tecnología aplicada",
    description:
      "Proyectos curatoriales, instalaciones interactivas y experiencias digitales diseñadas para instituciones y organizaciones.",
    highlights: [
      "Curaduría institucional",
      "Instalaciones y arquitectura phygital",
    ],
    statusLabel: "Módulo en montaje · Oleada 2",
    image: {
      src: "/images/home/empresas.webp",
      width: 1440,
      height: 1440,
      alt: "Estudio multidisciplinario de ladrillo e iluminación natural donde conviven torno cerámico, pintura de caballete y mesa de diseño digital",
      objectPositionClass: "object-center",
      plateLabel: "Sala 02 · Estudio Aplicado",
    },
    primaryCta: {
      label: "Siguiente pilar: Productos",
      href: "#pilar-productos",
    },
    secondaryCta: {
      label: "Volver al inicio",
      href: "#inicio",
    },
  },
  {
    index: "03",
    total: "04",
    id: "productos",
    anchorId: "pilar-productos",
    title: "Productos",
    tag: "Estudio",
    subtitle: "Kits NFC, ediciones propias y equipamiento",
    description:
      "Instrumentos de certificación física, objetos de estudio y ediciones propias de Artiumlabs con respaldo directo.",
    highlights: ["Kits NFC pre-codificados", "Ediciones y útiles de taller"],
    statusLabel: "Módulo en montaje · Oleada 1",
    image: {
      src: "/images/home/productos.webp",
      width: 1440,
      height: 1440,
      alt: "Mesa de taller en madera con caja metálica de pigmentos, paleta de cerámica, espátula, pinceles atados, papel de algodón y cuaderno de dibujo a grafito",
      objectPositionClass: "object-center",
      plateLabel: "Sala 03 · Instrumentos & Ediciones",
    },
    primaryCta: {
      label: "Siguiente pilar: Academy",
      href: "#pilar-academy",
    },
    secondaryCta: {
      label: "Ver estándares IDAR",
      href: "#principios",
    },
  },
  {
    index: "04",
    total: "04",
    id: "academy",
    anchorId: "pilar-academy",
    title: "Academy",
    tag: "EdTech",
    subtitle: "Formación creativa y laboratorio experimental",
    description:
      "Cursos, talleres prácticos y herramientas creativas para artistas, artesanos y creadores contemporáneos.",
    highlights: ["Talleres y mentoría aplicada", "Laboratorio de herramientas"],
    statusLabel: "Módulo en montaje · Oleada 2/3",
    image: {
      src: "/images/home/academy.webp",
      width: 1440,
      height: 1440,
      alt: "Taller luminoso de formación artística con estudiantes pintando sobre mesa de madera y caballete mientras una docente revisa obras en el muro",
      objectPositionClass: "object-center",
      plateLabel: "Sala 04 · Formación & Laboratorio",
    },
    primaryCta: {
      label: "Explorar principios v3.1",
      href: "#principios",
    },
    secondaryCta: {
      label: "Volver al inicio",
      href: "#inicio",
    },
  },
] as const;

export const STUDIO_PRINCIPLES: readonly StudioPrinciple[] = [
  {
    code: "IDAR",
    title: "Autenticidad verificable",
    detail:
      "Certificación física-digital con código único y trazabilidad pública para cada obra registrada.",
  },
  {
    code: "60 · 30 · 10",
    title: "Curaduría Obsidian & Porcelain",
    detail:
      "Doble atmósfera calibrada a contraste WCAG AA para contemplar obra con precisión de laboratorio.",
  },
  {
    code: "SAT · GT",
    title: "Operación directa y transparente",
    detail:
      "Servicio de certificación IDAR y transferencia de titularidad sobre acuerdos directos entre partes.",
  },
] as const;
