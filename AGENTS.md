# AGENTS.md — ArtiumLabs Studio v3.1

Archivo de instrucciones obligatorio para todos los agentes de IA y colaboradores humanos que trabajen en este repositorio. Lee este documento completo antes de crear ramas, escribir código o generar migraciones SQL.

## 1. Contexto y Reglas de Negocio Inviolables

ArtiumLabs (`www.artiumlabs.lat`) es un ecosistema híbrido creativo-tecnológico (Phygital Art, EdTech & Enterprise) con sede en Cobán, Alta Verapaz, Guatemala.

### Reglas Fiscales y Comerciales (SAT Guatemala — No Negociables)
- **Cero fondos de terceros:** El checkout de Recurrente de ArtiumLabs cobra únicamente ingresos 100% propios (tienda `/productos`, Kits NFC, paquetes de Créditos Artium de Q10, tarifas de certificación/transferencia de titularidad, suscripciones, cursos de Academy y servicios B2B).
- **Prohibido construir capa fintech de terceros en Oleadas 0 a 3:** Nunca implementar billeteras internas de dinero de terceros (`user_wallets`), retenciones en garantía (`escrow`) ni dispersión de pagos a artistas (`payouts`). El pago del valor de la obra ocurre directo entre comprador y vendedor.
- **Naturaleza legal de los Créditos Artium (`artium_credits`):**
  - Son saldo prepagado de consumo exclusivo dentro de `artiumlabs.lat` (1 crédito = Q10.00).
  - No son reembolsables en efectivo, no son transferibles entre usuarios y se facturan al 100% con FEL al momento de la recarga como *"Paquete de Créditos Digitales ArtiumLabs"*.
  - Nunca presentarlos como dinero electrónico, cuenta bancaria ni billetera de retiros.
- **Redacción legal obligatoria en UI y cobros:** Describir siempre el arancel de traspaso como *"Servicio de certificación IDAR y transferencia de titularidad"* (o *"Créditos Artium"*). Nunca etiquetarlo como *"comisión sobre venta de terceros"*.
- **Límite SAT Consumidor Final:** En pedidos propios (`orders`), si `total_gtq >= 2500.00` es obligatorio recolectar y validar `buyer_tax_id` distinto de `'CF'`.
- **Pago directo primero en Academy:** En `/academy`, el botón principal para alumnos externos siempre es pago directo en Quetzales (Recurrente); pagar con `artium_credits` se muestra como opción secundaria solo si el usuario tiene saldo disponible.

### Ecosistema de Créditos Artium (1 crédito = Q10.00) y Candado de Propiedad
- **Certificación IDAR (10% automático tipo tokens):** El creador nunca selecciona manualmente un tramo.
  - Si `price_gtq < 200`: `0` créditos (Modo Vitrina gratuito; QR opcional por 1 crédito).
  - Si `price_gtq >= 200`: `required_credits = CEIL((price_gtq * 0.10) / 10.0)`.
  - Umbral de chip NFC físico incluido: `price_gtq >= 800`.
- **Usos transversales de `artium_credits`:**
  - **Artesanos (`/artesanias`):** Vitrina básica gratis (0 cr), Vitrina Pro mensual (5 cr), destacado semanal en `featured_slots` (2–3 cr), etiquetas QR de origen (1–2 cr).
  - **Academy (`/academy`):** Desbloqueo opcional de micro-clases, recursos y cursos (1+ cr) junto al pago directo en Quetzales.
  - **Retención y mérito:** Bonos promocionales de bienvenida o voluntariado (`promo_bonus`, `welcome_promo_grant`, `merit_volunteer_grant`) consumibles únicamente dentro de la plataforma.
- **Congelamiento de precio anti-subdeclaración:** Al crear un registro en `ownership_transfers` (desde `deal_rooms` o Modo Feria), copiar `artworks.price_gtq` a `ownership_transfers.frozen_price_gtq` y calcular `required_credits` en servidor. Imprimir `frozen_price_gtq` como Valor de Referencia Certificado en el COA PDF y en `/idar/[code]`.
- **Candado estricto de traspaso de propiedad:** El frontend nunca marca una obra como transferida ni activa un código IDAR. Una transferencia en `awaiting_fee` / `awaiting_admin_bank_review` solo se libera en servidor mediante `public.complete_ownership_transfer(...)` por una de tres vías:
  1. Webhook verificado de Recurrente (`/api/webhooks/recurrente`) con firma válida e idempotencia (`recurrente_webhook_events`).
  2. Consumo atómico de Créditos Artium ejecutado dentro de `public.complete_ownership_transfer(...)` (y `public.consume_artium_credits(...)` para otros consumos de créditos).
  3. Aprobación manual en `/admin` (Plan B transferencia bancaria) verificando `ownership_transfers.bank_transfer_proof_url` (ruta relativa en el bucket privado `transfer-proofs`).
- **Ciclo de vida de chips NFC pre-codificados (`idar_codes`):**
  - Estados: `in_stock -> assigned_to_artist -> linked -> active` (o `revoked`).
  - Si alguien escanea `/idar/[code]` (o el alias retrocompatible `/verify/[code]`) en estado `in_stock`, `assigned_to_artist` o `linked`, nunca mostrar un certificado oficial válido; mostrar pantalla neutral de *"Etiqueta ArtiumLabs pendiente de activación"*.
  - Vincular un chip físico a una obra en `/studio` exige validar el PIN de 6 dígitos (`activation_pin_hash`) en servidor y verificar que el chip pertenezca al artista asignado.

---

## 2. Stack Tecnológico Oficial y Reutilización de Infraestructura

- **Framework:** Next.js 15 (App Router), React 19, TypeScript en modo `strict`.
- **Estilos y UI:** Tailwind CSS v4 + shadcn/ui + `lucide-react`.
- **Base de datos y Auth:** Supabase (PostgreSQL + Auth + Storage + Realtime) usando `@supabase/ssr`.
- **Hosting y GitHub:** Se reutiliza el repositorio de GitHub y el proyecto actual de Vercel (`artiumlabs.lat`). El código legado queda preservado en la rama `archive/v2-legacy`; todo desarrollo v3.1 corre sobre ramas derivadas de la base limpia de Oleada 0 con Preview Deployments en Vercel antes de tocar `main`.
- **Medios estáticos pesados (videos Hero, PDFs pesados, imágenes grandes):** Cloudflare R2 (S3-compatible). Prohibido subir videos a Supabase Storage.
- **Videos de Academy:** YouTube oculto en arranque / Bunny Stream (embebido con Domain Lock) en Oleada 3.
- **Pagos propios:** Recurrente API (Webhooks verificados + Sandbox TEST + CLI/MCP + Facturación automática FEL).
- **Suite AR/Creativa existente (`/academy/herramientas/*`):** Las micro-apps con dependencias de Firebase conservan sus conexiones aisladas dentro de sus propios módulos sin contaminar el núcleo de Supabase.

---

## 3. Estructura de Carpetas Obligatoria

Organizar el código por Route Groups para aislar layouts sin duplicar lógica:

```text
src/
├── app/
│   ├── fonts/                    # Fuentes locales .woff2 (next/font/local)
│   ├── (public)/                 # Portada (/), /planes-y-privacidad, /blog, /comunidad
│   │   ├── page.tsx
│   │   ├── planes-y-privacidad/
│   │   ├── idar/[code]/          # Verificador público NFC/QR (SSR + Open Graph)
│   │   └── reclamar/[token]/     # Flujo rápido Modo Feria (reclamo por token)
│   ├── (catalog)/                # /arte, /artesanias, /productos, /empresas
│   │   ├── arte/
│   │   │   ├── page.tsx
│   │   │   ├── [slug]/page.tsx   # Ficha de obra SSR con Open Graph para WhatsApp
│   │   │   └── artistas/[slug]/  # Muro del artista con paleta 60-30-10
│   │   ├── artesanias/
│   │   ├── productos/
│   │   └── empresas/
│   ├── (academy)/                # /academy y /academy/herramientas/* (Oleada 3)
│   ├── (dashboard)/              # Portales privados protegidos por middleware y rol
│   │   ├── boveda/               # Coleccionista: obras, COA PDF, listar en reventa
│   │   ├── studio/               # Creador: alta obras, vinculación NFC por PIN, Modo Feria, Créditos Artium
│   │   └── admin/                # Dirección: featured_slots, lotes NFC, comprobantes bancarios, auditoría
│   └── api/
│       └── webhooks/
│           └── recurrente/route.ts  # Webhook idempotente (orders, credit_pack, ownership_transfer)
├── components/
│   ├── ui/                       # Componentes base shadcn/ui
│   ├── layout/                   # Navbar (4 pilares + marca a /), NavLinks, MobileMenu, ThemeToggle, Footer
│   ├── cards/                    # ActionCard (botones siempre visibles), SwipeCard (Oleada 2)
│   └── features/                 # Componentes por dominio (idar, feria, credits, featured, checkout)
├── lib/
│   ├── supabase/                 # client.ts, server.ts, middleware.ts, env.ts, admin.ts (solo server)
│   ├── storage/                  # buckets.ts, paths.ts, magic-bytes.ts, signed-url.ts (solo server)
│   ├── recurrente/               # Cliente tipado, verificación firma webhook, helpers metadata
│   ├── r2/                       # Helpers de URLs públicas / firmadas de Cloudflare R2
│   └── utils/                    # Cálculo créditos 10%, contraste WCAG 60-30-10, formateo GTQ/USD
└── types/
    └── database.types.ts         # Tipos sincronizados con migraciones 0001–0005
supabase/
├── migrations/                   # Migraciones SQL secuenciales (0001_..., 0002_...)
│   └── _rollback/                # Scripts de rollback manuales
└── tests/                        # Suites SQL transaccionales (BEGIN ... ROLLBACK)
```

- **Navegación principal (`Navbar`):** Expone exactamente **4 pilares** (`Arte` → `/arte`, `Empresas` → `/empresas`, `Productos` → `/productos`, `Academy` → `/academy`) más el enlace de marca (`ARTIUM / -LABS-`) hacia `/`. La sección `/artesanias` puede abrir la pestaña de artesanías dentro de `/arte` o mantener acceso directo coherente sin sobrecargar el Navbar.

---

## 4. Sistema de Diseño y Reglas de UX — ArtiumLabs (Museo + Laboratorio + Lujo)

### 4.1 Doble Tema Obligatorio y Persistencia de Preferencias
El sistema soporta dos modos curatoriales completos. **Prohibido usar colores hexadecimales sueltos en componentes `.tsx`**; todos los valores viven exclusivamente en `src/app/globals.css` y se consumen mediante tokens de Tailwind v4.

- **Persistencia de usuario:** El usuario puede alternar entre modo oscuro y modo claro en cualquier momento. La preferencia se guarda en `localStorage` (para visitantes) y se sincroniza en su perfil de base de datos (para usuarios autenticados), inyectando `data-theme="obsidian"` o `data-theme="porcelain"` en `<html>` antes de la hidratación para evitar parpadeos (FOUC).

#### A. Modo Oscuro (Predeterminado): Obsidian Gallery
Estética de cámara oscura de museo con telemetría de laboratorio.
- **60% Dominante:**
  - Fondo Obsidiana: `--artium-black: #05060A` (`bg-background`)
  - Superficie translúcida: `rgba(17, 19, 26, 0.72)` con desenfoque (`bg-surface`)
  - Borde óptico: `rgba(255, 255, 255, 0.09)` (`border-subtle`)
  - Texto Blanco Marfil: `--artium-ivory: #FAFAFC` (`text-foreground`)
- **30% Secundario (Atmósfera):**
  - Azul Eléctrico: `--artium-electric-blue: #0055FF` (`bg-electric` / `text-electric` / `border-electric`)
  - Resplandor cobalto ambiental: `rgba(0, 85, 255, 0.28)`
- **10% Acento Rebelde y Telemetría:**
  - Naranja Llama (CTAs principales): `--artium-orange: #FF5500` (`--flame` / `--flame-text`, `bg-flame` / `text-flame`)
  - Amarillo Solar (acentos curatoriales y degradados): `--artium-yellow: #FFD000` (`text-solar` / `border-solar`)
  - Verde Eléctrico NFC (sellos IDAR, criptografía y estado en vivo): `--artium-electric-green: #00FF66` (`--nfc` / `--nfc-text`, `text-nfc` / `bg-nfc`)

#### B. Modo Claro (Editorial): Porcelain Lab
Inspirado en papel de algodón de museo y precisión suiza, calibrado para mantener contraste WCAG AA sin perder el ADN eléctrico de la marca.
- **60% Dominante:**
  - Fondo Porcelana Cálida: `--artium-porcelain: #F7F7F5` (`bg-background`)
  - Superficie Cristal Puro: `#FFFFFF` con sombra difusa suave (`bg-surface`)
  - Borde Piedra Caliza: `#E4E2DC` (`border-subtle`)
  - Texto Tinta Obsidiana: `--artium-ink: #0A0B10` (`text-foreground`)
- **30% Secundario (Atmósfera):**
  - Azul Cobalto Profundo: `--artium-cobalt: #0044CC` (`bg-electric` / `text-electric` / `border-electric`)
  - Bruma cobalto ambiental: `rgba(0, 68, 204, 0.08)`
- **10% Acento Rebelde y Telemetría (calibrado para fondo claro):**
  - Naranja Bermellón (rellenos, CTAs y bordes): `--artium-vermilion: #E04300` (`--flame`, `bg-flame` / `border-flame`). Se conserva intacto para rellenos, degradados y bordes; no usar en texto pequeño sobre Porcelain (`3.94:1` sobre `#F7F7F5`, `4.22:1` sobre `#FFFFFF`).
  - Naranja Bermellón Texto WCAG AA: `--artium-vermilion-text: #C23A00` (`--flame-text`; **`5.02:1`** sobre `#F7F7F5` y **`5.39:1`** sobre `#FFFFFF`). En Porcelain, `text-flame` y todo texto pequeño de acento naranja deben usar `--flame-text` (o mapearse directamente a este token).
  - Oro Curatorial (texto/bordes) y Amarillo Solar (solo en fondos con texto `#0A0B10`): `#B8860B` / `#FFD000` (`text-solar` / `border-solar`)
  - Verde Esmeralda NFC (rellenos, sellos gráficos, LEDs y bordes): `--artium-emerald-nfc: #008A3E` (`--nfc`, `bg-nfc` / `border-nfc`), reservando `#00FF66` (`--nfc-led`) únicamente para indicadores LED activos con borde oscuro. No usar `#008A3E` en texto pequeño sobre Porcelain (`4.16:1` sobre `#F7F7F5`, `4.46:1` sobre `#FFFFFF`).
  - Verde Esmeralda NFC Texto WCAG AA: `--artium-emerald-nfc-text: #007A36` (`--nfc-text`; **`5.10:1`** sobre `#F7F7F5` y **`5.47:1`** sobre `#FFFFFF`). En Porcelain, `text-nfc` y todo texto pequeño de telemetría/verificación NFC deben usar `--nfc-text` (o mapearse directamente a este token).

| Token (Porcelain) | Hex | Contraste vs `#F7F7F5` | Contraste vs `#FFFFFF` | Uso permitido |
| :--- | :--- | :---: | :---: | :--- |
| `--nfc` | `#008A3E` | `4.16:1` | `4.46:1` | Rellenos, iconos/sellos grandes, LEDs y bordes |
| `--nfc-text` | `#007A36` | **`5.10:1`** | **`5.47:1`** | Texto pequeño (`text-nfc`), telemetría y etiquetas WCAG AA (`>= 4.8:1`) |
| `--flame` | `#E04300` | `3.94:1` | `4.22:1` | Rellenos, degradados CTA y bordes |
| `--flame-text` | `#C23A00` | **`5.02:1`** | **`5.39:1`** | Texto pequeño (`text-flame`), enlaces y avisos WCAG AA (`>= 4.8:1`) |

### 4.2 Sistema Tipográfico (`next/font/local` en `src/app/layout.tsx`)
Las 5 fuentes se sirven localmente desde `src/app/fonts/*.woff2` para garantizar builds determinísticos en Vercel sin llamadas externas a Google Fonts:
- **Base UI (`font-sans`):** Manrope (`--font-manrope`, pesos 300–700) — legibilidad limpia en interfaces y fichas.
- **Editorial Museo (`font-serif-museum`):** Playfair Display (`--font-playfair`, normal e itálica, pesos 400–700) — títulos de obras, nombres de artistas, enlaces principales del Navbar y citas curatoriales.
- **Display Laboratorio (`font-neo-display`):** Orbitron (`--font-orbitron`, pesos 500–800) — titulares tecnológicos, métricas y secciones de innovación.
- **Marca / Wordmark (`font-nasalization` / `--font-brand`):** Nasalization (`src/app/fonts/nasalization-regular.woff2`, `--font-nasalization`, peso 400; licencia comercial confirmada para `artiumlabs.lat`) — wordmark apilado `ARTIUM / -LABS-` en el Navbar.
- **Telemetría / Códigos IDAR (`font-mono-tech`):** Space Mono (`--font-space-mono`, pesos 400/700) — hashes criptográficos, precios, dimensiones, etiquetas NFC y controles técnicos (`ThemeToggle`, índices `01–04`).

### 4.3 Atmósfera, Superficies de Alto Impacto y Motor de Impresión (`src/app/globals.css`)
- **Atmósfera viva:** Textura de grano analógico SVG (`.noise-overlay` al 3% de opacidad), orbes difusos en movimiento lento (`.orb-float`) y luz radial reactiva al cursor (Azul Eléctrico + Naranja en oscuro; destello Cobalto sutil en claro).
- **Cristal curatorial y profundidad óptica:**
  - `.gallery-glass`: Paneles flotantes sobre obra real con `backdrop-filter: blur(16px) saturate(155%)` (`var(--glass-blur)`) y borde superior iluminado (`1px solid rgba(255,255,255,0.28)` en oscuro / sombra multicapa en claro), sin duplicar filtros SVG `feTurbulence` sobre `.noise-overlay`.
  - `.gallery-card-glass`: Tarjetas con elevación suave (`translateY(-4px)`) y resplandor de borde Naranja/Solar en `:hover`.
  - `.neo-dock`: Cápsula flotante de navegación y acciones rápidas con `backdrop-filter: blur(16px) saturate(155%)` (`var(--glass-blur)`), reflejo óptico CSS y efecto sutil en `:hover` respetando `prefers-reduced-motion`.
- **Acciones y controles:**
  - `.artium-cta-flame`: Botón degradado Naranja Llama → Amarillo Solar con texto Obsidiana (`#05060A`) y brillo especular en `:hover`.
  - `input[type="range"].artium-slider`: Deslizadores de precisión con riel iluminado.
  - Animaciones Mixelab: `.wave-motion` y `.bubble-1` a `.bubble-4` para el Matraz Alquímico interactivo.
- **Motor de impresión (`@media print`):** Hoja Carta vertical (`letter portrait`, margen 10mm), fondo blanco puro `#FFFFFF`, texto `#09090B`, sin `.noise-overlay` ni sombras, con `print-color-adjust: exact` para Certificados COA, diplomas y comprobantes.

### 4.4 Paleta Personalizable 60-30-10 del Artista (Exclusivo Verificados / Premium)
- **Control de acceso (Tier Gating):** Únicamente los artistas con cuenta Verificada o plan Premium tienen acceso en `/studio` al editor de paleta para personalizar cómo los visitantes ven su portafolio público. Los usuarios gratuitos heredan automáticamente el tema activo del visitante (Obsidian Gallery o Porcelain Lab).
- **Encapsulamiento estricto:** Las variables personalizadas (`--artist-primary`, `--artist-secondary`, `--artist-accent`) se inyectan exclusivamente en el contenedor raíz de `/arte/artistas/[slug]`. Nunca alteran el navbar global, el footer ni el resto de la plataforma.
- **Validación automática de accesibilidad:** Al guardar su paleta en `/studio`, el sistema calcula en tiempo real la relación de contraste WCAG AA (mínimo 4.5:1) entre fondo y texto. Si una combinación no cumple, se bloquea el guardado y se sugiere el tono ajustado más cercano.

### 4.5 Reglas de UX, Accesibilidad y Conversión
- **Botones de acción directa (`ActionCard`):** Toda tarjeta de obra, taller o producto debe mostrar sus CTAs principales siempre visibles y clicables (*Ver ficha*, *Solicitar adquisición*, *Añadir al carrito*, *Tutorial*).
- **Cero acciones ocultas:** Prohibido esconder acciones primarias detrás de gestos de "mantener presionado 1 segundo". `SwipeCard` es únicamente un atajo progresivo en la vista inmersiva de `/arte` (Oleada 2) y nunca reemplaza los botones visibles.
- **Transparencia de Créditos Artium en `/studio`:** Al editar el precio de una obra, la interfaz debe calcular y mostrar en tiempo real los Créditos Artium equivalentes (Q10 c/u) y el nivel de certificación desbloqueado automáticamente (QR vs. NFC incluido).

### 4.6 Rendimiento, SEO y Arquitectura Técnica
- **Open Graph y SSR obligatorio:** Las rutas `/arte/[slug]`, `/arte/artistas/[slug]`, `/idar/[code]` y `/productos/[slug]` deben renderizarse en servidor y exportar `generateMetadata()` con metadatos dinámicos e imágenes Open Graph. Prohibido usar enrutamiento por `#hash`.
- **Hero liviano (LCP optimizado):** Renderizar primero una imagen poster en formato WebP/AVIF con atributo `priority` y cargar de forma diferida el video corto de fondo (menos de 4 MB, `muted`, `playsInline`, servido desde Cloudflare R2) solo tras la hidratación inicial y respetando `prefers-reduced-motion`.

---

## 5. Reglas de Seguridad, Supabase, RLS y Storage (Crítico)

### 5.1 Base de Datos, RLS, Vistas Públicas y Grants por Columna (`0001`–`0004`)
- **RLS obligatorio en todas las tablas:** Ninguna migración SQL puede crear una tabla sin `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` y sus políticas explícitas en el mismo archivo.
- **Sin recursión en políticas de `profiles`:** Usar siempre `public.is_admin()` y `public.has_role(text)` (`SECURITY DEFINER SET search_path = public`).
- **Vistas públicas obligatorias (prohibido `select('*')` en tablas base):** Toda página o endpoint público debe consultar las vistas `public_artworks`, `public_custody_chain`, `public_certifications`, `public_profiles` y `public_enterprise_tenants` con **columnas explícitas**. Nunca ejecutar `select('*')` ni lecturas anónimas contra las tablas base protegidas (`artworks`, `custody_chain`, `certifications`, `profiles`), porque las políticas RLS devuelven 0 filas sin error y provocan fallbacks silenciosos.
- **Grants por columna (`0003`, G1 y G9):** Las tablas `idar_codes` y `ownership_transfers` restringen `SELECT` por columna para proteger secretos (`activation_pin_hash`, `claim_token_hash`). En estas tablas, `select('*')` **falla con error `42501`** (no devuelve 0 filas); toda consulta debe listar columnas explícitas y cualquier columna nueva que necesiten clientes autenticados requiere su `GRANT SELECT (columna)` en migración.
- **Campos protegidos en `profiles`:** Los usuarios jamás pueden auto-asignarse `admin`, `instructor`, modificar `artium_credits`, `strikes_count` ni `is_verified_creator`. Solo las funciones atómicas autorizadas (`complete_ownership_transfer`, `consume_artium_credits`, `grant_artium_credits`) o un `admin` pueden alterar `artium_credits`.
- **Secretos y llaves:**
  - Jamás commitear `.env`, `.env.local`, `SUPABASE_SERVICE_ROLE_KEY`, llaves privadas de Recurrente ni credenciales de R2.
  - Importar `src/lib/supabase/admin.ts` exclusivamente en Route Handlers / Server Actions del servidor (con `import 'server-only'`). Nunca en componentes `"use client"`.
- **Idempotencia en Webhooks de Recurrente (`/api/webhooks/recurrente`):**
  - Verificar firma criptográfica antes de leer el payload.
  - Insertar primero `event_id` en `public.recurrente_webhook_events` (`ON CONFLICT DO NOTHING`) antes de acreditar `artium_credits`, marcar `orders` como pagado o ejecutar traspasos en `ownership_transfers`.

### 5.2 Contrato de Supabase Storage (`0005_storage.sql`)
- **Rutas relativas en BD (nunca Signed URLs):** Todas las columnas `*_url` asociadas a buckets privados (`certifications.coa_pdf_url`, `deal_messages.attachment_url`, `ownership_transfers.bank_transfer_proof_url`, `orders.fel_invoice_url` y documentos KYC) almacenan exclusivamente la **ruta relativa de Storage**, jamás una Signed URL.
- **Convención obligatoria de rutas por bucket:**
  - `avatars` (público, 5 MB, cubre avatar y `cover_url`): `{user_id}/avatar-*`, `{user_id}/cover-*`
  - `artworks` (público, 8 MB, canónico para obras, artesanías, proceso y premios): `{user_id}/...`
  - `artworks-media` (público, 8 MB) y `awards` (público, 2 MB): legado solo lectura por URL pública (sin listado ni escritura).
  - `kyc-documents` (privado, 10 MB): `{user_id}/dpi-front-{uuid}.{ext}` (nombres únicos con UUID) — **escribir siempre con `upsert: false`** para que reenvíos tras `rejected` no colisionen con `409` (buzón de solo escritura; sin `SELECT` para el dueño; lectura/borrado solo `admin`).
  - `course_content` (privado, 25 MB): `{course_id}/...` y `{course_id}/preview/...` (sin video).
  - `coa-pdfs` (privado, 5 MB, solo PDF): `{artwork_id}/coa-v{n}.pdf` (escritura solo servidor).
  - `deal-attachments` (privado, 10 MB): `{deal_room_id}/{uuid}.{ext}`
  - `transfer-proofs` (privado, 10 MB): `{transfer_id}/{uuid}.{ext}`
  - `order-invoices` (privado, 5 MB, PDF/XML): `{user_id}/...` (escritura solo servidor).
- **Espejo de límites y MIME (`0005` ↔ `src/lib/storage/buckets.ts`):** Los límites de tamaño y MIME permitidos (sin `image/svg+xml` ni `video/*`) definidos en `0005_storage.sql` deben mantenerse espejados en `src/lib/storage/buckets.ts` y actualizarse juntos. Para KYC y documentos privados, validar además *magic bytes* en servidor.
- **Contrato de Signed URLs (TTL fijo de 60 s):**
  - Usar el **cliente autenticado del usuario** (`src/lib/supabase/server.ts`, RLS como única fuente de verdad) cuando exista política `SELECT` en `storage.objects` para ese rol (`coa-pdfs`, `deal-attachments`, `transfer-proofs`, `order-invoices`, `course_content`).
  - Reservar `service_role` (`src/lib/supabase/admin.ts`) únicamente como excepción documentada cuando no exista `SELECT` para el rol llamante (p. ej. `kyc-documents` en flujos de sistema/admin o procesos internos), manteniendo un mapa explícito `bucket -> cliente` en `src/lib/storage/signed-url.ts`.
- **Riesgos conocidos para diseño de Oleada 1:**
  1. **Modo Feria con `fee_payer = 'buyer'`:** mientras `buyer_id IS NULL`, nadie puede subir comprobante en `transfer-proofs`; el pago/subida ocurre tras el reclamo o vía Créditos Artium.
  2. **Sin cuota acumulada por usuario en buckets públicos:** contemplar límites o contadores en servidor para cuentas `artist`/`artisan`.
  3. **Aserción anti-residuos en `storage.objects`:** cualquier migración futura que agregue políticas a `storage.objects` debe actualizar la lista de políticas permitidas en la aserción de verificación.

---

## 6. Flujo de Desarrollo, Ramas y Control de Oleadas

- **Respetar estrictamente la oleada activa:** No construir módulos de Oleadas futuras mientras la Oleada actual no esté desplegada y probada.
- **Flujo GitHub obligatorio:**
  - 1 tarea atómica = 1 Issue = 1 rama (`feat/...`, `fix/...`, `chore/...`, `db/...`, `docs/...`) = 1 Pull Request.
  - Prohibido hacer push directo a `main`.
  - Todo PR debe pasar `npm run lint`, `tsc --noEmit` y `npm run build` sin errores.
- **Archivos protegidos (requieren revisión humana explícita antes de mergear):**
  - `AGENTS.md`
  - `supabase/migrations/*`
  - `src/app/api/webhooks/recurrente/*`
  - `src/middleware.ts`
  - `src/lib/supabase/admin.ts`
  - `src/lib/storage/signed-url.ts`
  - `src/lib/recurrente/*`
- **Entorno de pruebas de Recurrente:**
  - Desarrollar y probar siempre contra Sandbox (`TEST`) usando el CLI o servidor MCP de Recurrente.

---

## 7. Checklist Antes de Marcar una Tarea como Terminada

- [ ] TypeScript compila sin errores (`tsc --noEmit`) y sin abusar de `any`.
- [ ] Funciona correctamente en Obsidian Dark y Porcelain Light, en móvil (`375px`) y escritorio.
- [ ] Todos los botones de acción principales son visibles y accesibles por teclado.
- [ ] Si agrega o altera tablas SQL, incluye RLS, índices y actualización de `src/types/database.types.ts`.
- [ ] En páginas públicas, verificado con rol `anon` que los datos provienen de las vistas `public_*` (columnas explícitas) y no caen silenciosamente en un fallback semilla.
- [ ] Ningún secreto, `activation_pin_hash`, `claim_token_hash` ni documento privado queda expuesto en respuestas públicas.
