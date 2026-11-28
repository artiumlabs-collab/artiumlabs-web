# AGENTS.md — ArtiumLabs v3.1

> **Archivo de instrucciones obligatorio para todos los agentes de IA y colaboradores humanos que trabajen en este repositorio.** Lee este documento completo antes de crear ramas, escribir código o generar migraciones SQL.

---

## 1. Contexto y Reglas de Negocio Inviolables

**ArtiumLabs** (`www.artiumlabs.lat`) es un ecosistema híbrido creativo-tecnológico (*Phygital Art, EdTech & Enterprise*) con sede en Cobán, Alta Verapaz, Guatemala.

### Reglas Fiscales y Comerciales (SAT Guatemala — No Negociables)
1. **Cero fondos de terceros:** El checkout de **Recurrente** de ArtiumLabs cobra **únicamente** ingresos 100% propios (tienda `/productos`, Kits NFC, paquetes de Créditos Artium de Q10, tarifas de certificación/transferencia de titularidad, suscripciones, cursos de Academy y servicios B2B).
2. **Prohibido construir capa fintech de terceros en Oleadas 0 a 3:** Nunca implementar billeteras internas de dinero de terceros (`user_wallets`), retenciones en garantía (*escrow*) ni dispersión de pagos a artistas (`payouts`). El pago del valor de la obra ocurre directo entre comprador y vendedor.
3. **Naturaleza legal de los Créditos Artium (`artium_credits`):**
   * Son saldo prepagado de consumo exclusivo dentro de `artiumlabs.lat` (`1 crédito = Q10.00`).
   * **No son reembolsables en efectivo**, **no son transferibles entre usuarios** y **se facturan al 100% con FEL al momento de la recarga** como *"Paquete de Créditos Digitales ArtiumLabs"*.
   * Nunca presentarlos como dinero electrónico, cuenta bancaria ni billetera de retiros.
4. **Redacción legal obligatoria en UI y cobros:** Describir siempre el arancel de traspaso como **"Servicio de certificación IDAR y transferencia de titularidad"** (o **"Créditos Artium"**). Nunca etiquetarlo como "comisión sobre venta de terceros".
5. **Límite SAT Consumidor Final:** En pedidos propios (`orders`), si `total_gtq >= 2500.00` es obligatorio recolectar y validar `billing_nit_or_cui` distinto de `'CF'`.
6. **Pago directo primero en Academy:** En `/academy`, el botón principal para alumnos externos siempre es **pago directo en Quetzales (Recurrente)**; pagar con `artium_credits` se muestra como opción secundaria solo si el usuario tiene saldo disponible.

### Ecosistema de Créditos Artium (`1 crédito = Q10.00`) y Candado de Propiedad
1. **Certificación IDAR (10% automático tipo tokens):** El creador nunca selecciona manualmente un tramo.
   * Si `price_gtq < 200`: `0 créditos` (Modo Vitrina gratuito; QR opcional por 1 crédito).
   * Si `price_gtq >= 200`: `required_credits = CEIL((price_gtq * 0.10) / 10.0)`.
   * Umbral de chip NFC físico incluido: **`price_gtq >= 800`**.
2. **Usos transversales de `artium_credits`:**
   * **Artesanos (`/artesanias`):** Vitrina básica gratis (`0 cr`), Vitrina Pro mensual (`5 cr`), destacado semanal en `featured_slots` (`2–3 cr`), etiquetas QR de origen (`1–2 cr`).
   * **Academy (`/academy`):** Desbloqueo opcional de micro-clases, recursos y cursos (`1+ cr`) junto al pago directo en Quetzales.
   * **Retención y mérito:** Bonos promocionales de bienvenida o voluntariado (`welcome_promo_grant`, `merit_volunteer_grant`) consumibles únicamente dentro de la plataforma.
3. **Congelamiento de precio anti-subdeclaración:** Al crear un registro en `ownership_transfers` (desde `deal_rooms` o Modo Feria), copiar `artworks.price_gtq` a `ownership_transfers.locked_price_gtq` y calcular `required_credits` en servidor. Imprimir `locked_price_gtq` como *Valor de Referencia Certificado* en el COA PDF y en `/idar/[code]`.
4. **Candado estricto de traspaso de propiedad:** El frontend nunca marca una obra como transferida ni activa un código IDAR. Una transferencia en `pending_fee_payment` solo se libera en servidor por una de tres vías:
   * **Webhook verificado de Recurrente** (`/api/webhooks/recurrente`) con firma válida e idempotencia (`recurrente_webhook_events`).
   * **Consumo atómico de Créditos Artium** mediante la función SQL `public.consume_credits_for_transfer(p_transfer_id)`.
   * **Aprobación manual en `/admin`** (Plan B transferencia bancaria) verificando `manual_payment_proof_path`.
5. **Ciclo de vida de chips NFC pre-codificados (`idar_codes`):**
   * Estados: `in_stock` -> `assigned_to_artist` -> `linked` -> `active` (o `revoked`).
   * Si alguien escanea `/idar/[code]` en estado `in_stock`, `assigned_to_artist` o `linked`, **nunca mostrar un certificado oficial válido**; mostrar pantalla neutral de *"Etiqueta ArtiumLabs pendiente de activación"*.
   * Vincular un chip físico a una obra en `/studio` exige validar el PIN de 6 dígitos (`activation_pin_hash`) en servidor y verificar que el chip pertenezca al artista asignado.

---

## 2. Stack Tecnológico Oficial y Reutilización de Infraestructura

* **Framework:** Next.js 15 (App Router), React 19, TypeScript en modo `strict`.
* **Estilos y UI:** Tailwind CSS + `shadcn/ui` + `lucide-react`.
* **Base de datos y Auth:** Supabase (PostgreSQL + Auth + Storage + Realtime) usando `@supabase/ssr`.
* **Hosting y GitHub:** Se reutiliza el repositorio de GitHub y el proyecto actual de Vercel (`artiumlabs.lat`). El código legado queda preservado en la rama `archive/v2-legacy`; todo desarrollo v3.1 corre sobre ramas derivadas de la base limpia de Oleada 0 con *Preview Deployments* en Vercel antes de tocar `main`.
* **Medios estáticos pesados (videos Hero, PDFs, imágenes grandes):** Cloudflare R2 (`S3-compatible`). **No subir videos a Supabase Storage.**
* **Videos de Academy:** YouTube oculto en arranque / Bunny Stream (embebido con *Domain Lock*) en Oleada 3.
* **Pagos propios:** **Recurrente API** (Webhooks verificados + Sandbox `TEST` + CLI/MCP + Facturación automática FEL).
* **Suite AR/Creativa existente (`/academy/herramientas/*`):** Las micro-apps con dependencias de **Firebase** conservan sus conexiones aisladas dentro de sus propios módulos sin contaminar el núcleo de Supabase.

---

## 3. Estructura de Carpetas Obligatoria

Organizar el código por *Route Groups* para aislar layouts sin duplicar lógica:

```text
src/
├── app/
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
│   ├── layout/                   # Navbar (7 secciones), ThemeToggle, Footer
│   ├── cards/                    # ActionCard (botones siempre visibles), SwipeCard (Oleada 2)
│   └── features/                 # Componentes por dominio (idar, feria, credits, featured, checkout)
├── lib/
│   ├── supabase/                 # client.ts, server.ts, middleware.ts, admin.ts (solo server)
│   ├── recurrente/               # Cliente tipado, verificación firma webhook, helpers metadata
│   ├── r2/                       # Helpers de URLs públicas / firmadas de Cloudflare R2
│   └── utils/                    # Cálculo créditos 10%, contraste WCAG 60-30-10, formateo GTQ/USD
└── types/
    └── database.types.ts         # Tipos generados automáticamente desde Supabase
supabase/
└── migrations/                   # Migraciones SQL secuenciales (0001_..., 0002_...)
```

---

## 4. Sistema de Diseño y Reglas de UX (Lujo Funcional)

1. **Doble tema obligatorio (`Design Tokens`):**
   * **Obsidian Dark (predeterminado en galerías):** Fondo `#050505`, superficie `#111111`, borde `#242424`, texto `#F5F5F0`, acento dorado `#C5A059`.
   * **Porcelain Light:** Fondo `#F9F9F7`, superficie `#FFFFFF`, borde `#E5E2DC`, texto `#141414`, acento bronce `#9A7B40`.
   * Prohibido usar colores hexadecimales arbitrarios sueltos en componentes; usar siempre tokens CSS / clases de Tailwind configuradas.
2. **Accesibilidad y conversión en tarjetas (`ActionCard`):**
   * Toda tarjeta **debe mostrar botones visibles y clicables** (*Ver ficha*, *Solicitar adquisición*, *Añadir al carrito*, *Tutorial*).
   * **Prohibido** ocultar acciones primarias detrás de gestos de "mantener presionado 1 segundo". `SwipeCard` es únicamente un atajo progresivo en vista inmersiva de `/arte` (Oleada 2) y nunca reemplaza los botones.
3. **Transparencia de Créditos Artium en `/studio`:**
   * Al editar el precio de una obra, mostrar en tiempo real el cálculo automático de Créditos Artium (Q10 c/u) y el nivel de certificación desbloqueado (QR vs. NFC incluido).
4. **Paleta 60-30-10 del artista:**
   * Encapsular en variables CSS (`--artist-primary`, `--artist-secondary`, `--artist-accent`) solo dentro del muro `/arte/artistas/[slug]` con validación WCAG AA (4.5:1 mínimo).
5. **Open Graph y SSR obligatorio:**
   * Las rutas `/arte/[slug]`, `/arte/artistas/[slug]`, `/idar/[code]` y `/productos/[slug]` deben exportar `generateMetadata()`. **Nunca usar enrutamiento por `#hash`.**
6. **Hero liviano:**
   * Renderizar primero imagen `poster` (WebP/AVIF) con `priority` y cargar el video corto (< 4 MB, `muted`, `playsInline`, desde Cloudflare R2) de forma diferida.

---

## 5. Reglas de Seguridad, Supabase y RLS (Crítico)

1. **RLS obligatorio en todas las tablas:** Ninguna migración SQL puede crear una tabla sin `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` y sus políticas explícitas en el mismo archivo.
2. **Sin recursión en políticas de `profiles`:** Usar siempre `public.is_admin()` y `public.has_role(text)` (`SECURITY DEFINER SET search_path = public`).
3. **Campos protegidos en `profiles`:** Los usuarios jamás pueden auto-asignarse `admin`, `instructor`, modificar `artium_credits`, `strikes_count` ni `is_verified`. Solo las funciones atómicas autorizadas (`consume_credits_for_transfer`, `consume_artium_credits`, `grant_artium_credits`) o un `admin` pueden alterar `artium_credits`.
4. **Secretos y llaves:**
   * Jamás commitear `.env`, `.env.local`, `SUPABASE_SERVICE_ROLE_KEY`, llaves privadas de Recurrente ni credenciales de R2.
   * Importar `src/lib/supabase/admin.ts` exclusivamente en Route Handlers / Server Actions del servidor. Nunca en componentes `"use client"`.
5. **Idempotencia en Webhooks de Recurrente (`/api/webhooks/recurrente`):**
   * Verificar firma criptográfica antes de leer el payload.
   * Insertar primero `event_id` en `public.recurrente_webhook_events` (`ON CONFLICT DO NOTHING`) antes de acreditar `artium_credits`, marcar `orders` como pagado o ejecutar traspasos en `ownership_transfers`.
6. **Datos sensibles (RENAS, KYC, boletas bancarias):**
   * Guardar exclusivamente en buckets privados de Supabase Storage con acceso vía Signed URLs de corta duración (60 segundos).

---

## 6. Flujo de Desarrollo, Ramas y Control de Oleadas

1. **Respetar estrictamente la oleada activa:** No construir módulos de Oleadas futuras mientras la Oleada actual no esté desplegada y probada.
2. **Flujo GitHub obligatorio:**
   * 1 tarea atómica = 1 *Issue* = 1 rama (`feat/...`, `fix/...`, `chore/...`, `db/...`) = 1 Pull Request.
   * Prohibido hacer `push` directo a `main`.
   * Todo PR debe pasar `npm run lint`, `tsc --noEmit` y `npm run build` sin errores.
3. **Archivos protegidos (requieren revisión humana explícita antes de mergear):**
   * `AGENTS.md`
   * `supabase/migrations/*`
   * `src/app/api/webhooks/recurrente/*`
   * `src/middleware.ts`
   * `src/lib/supabase/admin.ts`
4. **Entorno de pruebas de Recurrente:**
   * Desarrollar y probar siempre contra **Sandbox (`TEST`)** usando el CLI o servidor MCP de Recurrente.

---

## 7. Checklist Antes de Marcar una Tarea como Terminada

- [ ] TypeScript compila sin errores (`tsc --noEmit`) y sin abusar de `any`.
- [ ] Funciona correctamente en **Obsidian Dark** y **Porcelain Light**, en móvil (375px) y escritorio.
- [ ] Todos los botones de acción principales son visibles y accesibles por teclado.
- [ ] Si agrega o altera tablas SQL, incluye RLS, índices y actualización de `src/types/database.types.ts`.
- [ ] Ningún secreto, `activation_pin_hash`, `claim_token_hash` ni documento privado queda expuesto en respuestas públicas.