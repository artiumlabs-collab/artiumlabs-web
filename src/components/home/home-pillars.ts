export interface HomeHeroMedia {
  src: string;
  width: number;
  height: number;
  alt: string;
  coordinates: string;
}

export interface HomePillarImage {
  src: string;
  width: number;
  height: number;
  alt: string;
  objectPositionClass?: string;
}

export type HomePillarId = "arte" | "empresas" | "productos" | "academy";

export type HomePillarLayoutVariant =
  | "gallery-wide"
  | "architectural-split"
  | "lab-offset"
  | "atelier-frame";

export interface HomePillar {
  index: string;
  total: string;
  id: HomePillarId;
  anchorId: string;
  roomCode: string;
  discipline: string;
  title: string;
  description: string;
  statusLabel: "Próximamente";
  layoutVariant: HomePillarLayoutVariant;
  /** Campo opcional listo para conectar fotografía real del taller u obras más adelante. */
  image?: HomePillarImage;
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
  coordinates: "15.47° N · 90.37° W · Alta Verapaz",
};

export const ECOSYSTEM_PILLARS: readonly HomePillar[] = [
  {
    index: "01",
    total: "04",
    id: "arte",
    anchorId: "pilar-arte",
    roomCode: "IDAR · 01",
    discipline: "Colección & Oficio",
    title: "Arte",
    description:
      "Integrará obras originales y piezas de oficio con certificación física-digital IDAR y consulta pública de trazabilidad.",
    statusLabel: "Próximamente",
    layoutVariant: "gallery-wide",
  },
  {
    index: "02",
    total: "04",
    id: "empresas",
    anchorId: "pilar-empresas",
    roomCode: "IDAR · 02",
    discipline: "Espacio & Marca",
    title: "Empresas",
    description:
      "Reunirá programas de curaduría espacial, instalaciones interactivas y experiencias diseñadas a medida para instituciones y marcas.",
    statusLabel: "Próximamente",
    layoutVariant: "architectural-split",
  },
  {
    index: "03",
    total: "04",
    id: "productos",
    anchorId: "pilar-productos",
    roomCode: "IDAR · 03",
    discipline: "Instrumentos & Ediciones",
    title: "Productos",
    description:
      "Ofrecerá kits NFC pre-codificados, objetos de taller y ediciones propias de Artiumlabs con respaldo directo del estudio.",
    statusLabel: "Próximamente",
    layoutVariant: "lab-offset",
  },
  {
    index: "04",
    total: "04",
    id: "academy",
    anchorId: "pilar-academy",
    roomCode: "IDAR · 04",
    discipline: "Formación & Laboratorio",
    title: "Academy",
    description:
      "Abrirá cursos, talleres prácticos y herramientas experimentales para artistas, artesanos y creadores contemporáneos.",
    statusLabel: "Próximamente",
    layoutVariant: "atelier-frame",
  },
] as const;

export const STUDIO_PRINCIPLES: readonly StudioPrinciple[] = [
  {
    code: "IDAR",
    title: "Autenticidad verificable",
    detail:
      "Prepararemos un registro físico-digital con código único para que cada obra cuente con historial público de procedencia y consulta directa.",
  },
  {
    code: "CURADURÍA",
    title: "Contemplación en dos atmósferas",
    detail:
      "Dos ambientes editoriales —cámara oscura de museo y papel claro de laboratorio— concebidos para apreciar cada pieza con calma y legibilidad.",
  },
  {
    code: "TRANSPARENCIA",
    title: "Acuerdo directo entre partes",
    detail:
      "La plataforma ofrecerá el Servicio de certificación IDAR y transferencia de titularidad, manteniendo el acuerdo de la obra directamente entre creador y coleccionista.",
  },
] as const;
