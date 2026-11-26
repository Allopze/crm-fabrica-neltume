# TASKS.md — Plan de implementación

Formato: `- [ ] ID (min) Tarea · Refs · Test · Dep · [P]` (paralelizable). Cada tarea dura ≤ 90 min. Al final de cada fase hay un **checkpoint de revisión humana**: me detengo y espero tu OK. "Test" nombra la prueba de TESTING.md que la valida. Ninguna tarea se da por terminada sin `npm test` verde (AGENTS.md).

## Fase UI — Prototipo navegable (pedido por el usuario antes de la Fase 0)

Solo interfaz con datos simulados (precios ficticios, nunca los del Excel); sin BD, auth ni IA reales. Valida UX.md antes de construir la lógica; sus pantallas se reutilizan en la Fase 1.

- [x] TU.1 (60) Proyecto Next.js + Tailwind, sistema de diseño (tokens, tipografías, componentes base) · UX §2 · `npm run build` y `npm run lint` verdes · —
- [x] TU.2 (75) Shell (navegación lateral, barra superior), login y panel de inicio · UX §1 · revisión visual · TU.1
- [x] TU.3 (90) Cotizador: nueva, revisión lado a lado (pantalla clave), aprobada y vista del PDF · UX §3 · revisión visual · TU.2
- [x] TU.4 (90) Stock, materias primas, producción y BOM · UX §1, §4 · revisión visual · TU.2 · [P]
- [x] TU.5 (75) Pedidos, precios e importación, clientes, administración y auditoría · UX §1 · revisión visual · TU.2 · [P]

**Checkpoint UI:** recorrido del prototipo contigo. Espero tu OK antes de la Fase 0.

## Fase 0 — Esqueleto que camina

- [x] T0.1 (60) Proyecto Next.js + TS con npm, estructura de AGENTS.md, ESLint y versiones fijadas con lockfile · ADR-0005 · `npm run lint` y `npm run build` verdes · — 
- [x] T0.2 (45) Vitest y Playwright (`workers:1`, `fullyParallel:false`); `npm test` = lint → unit → integración → e2e, con un test trivial por nivel · TESTING §1 · `npm test` verde · T0.1
- [x] T0.3 (75) Dockerfile multi-target (`app`, `worker`) y `docker-compose.yml` con db, app, worker, proxy, tunnel, backup y redes internas; `.env.example` descrito sin valores · DESIGN §4, SECURITY §6 · chequeo "sin puertos 0.0.0.0" · T0.1 · [P]
- [x] T0.4 (45) Entorno local sobre Postgres instalado: `npm run db:setup` (roles y BD), `npm run dev` (migra + semilla + app) y recreación de las BD de test al inicio de `npm test` · TESTING §4 · `npm test` contra Postgres local · T0.2
- [x] T0.5 (75) Drizzle y migración base: `permiso`, `rol`, `rol_permiso`, `usuario`, `sesion`, `intento_login`, `audit_log`, `idempotencia`; triggers solo-INSERT y grants del rol de la app · REQ-ADM-3.3 · I `audit.trigger` · T0.4
- [x] T0.6 (45) Semilla de los 18 permisos y del rol `administrador`; `npm run crear-admin` (contraseña por consola) · REQ-ADM-2.2 · I `usuarios.semilla` · T0.5
- [x] T0.7 (90) Sesiones propias en BD (ADR-0005), argon2id, sesión de 8 h, logout, límite de 5 intentos/15 min y auditoría de login · REQ-ADM-1.1–1.3, SECURITY T7 · I `auth.login` · T0.6
- [x] T0.8 (75) `conPermiso` y `publico`, CSRF, formato de error único, `correlacion_id` y 404 ante falta de lectura · REQ-ADM-2.2, 2.3, API §1–2 · I `politica` · T0.7
- [x] T0.9 (60) `registrarAuditoria` en la misma transacción, incluidas las denegaciones · REQ-ADM-3.1, 3.5 · I `audit.denegaciones` · T0.8
- [x] T0.10 (45) Middleware de `Idempotency-Key` (24 h, 422 si el cuerpo es distinto) · API §1 · I `idempotencia` · T0.8 · [P]
- [x] T0.11 (45) Logger JSON con redacción de cabeceras y datos de cliente · SECURITY T5 · U `logger` · T0.1 · [P]
- [x] T0.12 (60) Chequeos estructurales: rutas con `conPermiso`, sin `/webhooks`, archivos ≤ 500 líneas, escaneo de secretos, puertos de Compose · AGENTS, SECURITY §2, REQ-NFR-7 · I `estructura` · T0.8
- [x] T0.13 (60) Usuarios y roles: API y UI (crear, desactivar, permisos, último admin) · REQ-ADM-2.1–2.4 · I `usuarios` · T0.9
- [x] T0.14 (75) Layout, navegación, login y estados comunes (vacío, carga, error, sin permiso, sin conexión, conflicto) · UX §1–2, REQ-NFR-6 · E `02-login-roles` (parcial) · T0.7 · [P]
- [x] T0.15 (45) Caddyfile, `/salud`, healthchecks y runbook de túnel + Cloudflare Access (sin secretos) · SECURITY §6, DESIGN §5 · I `salud` · T0.3 · [P]

**Checkpoint F0:** `docker compose up -d` levanta todo, el login funciona, una denegación se audita y `npm test` está verde. Espero tu OK.

## Fase 1 — Demo (todas las historias P1)

### Catálogo, precios e importación
- [x] T1.1 (60) Migración del catálogo: `modelo`, `madera`, `rango_ancho`, `alto`, `tipo_puerta`, `articulo`, `bodega`, `parametro`, `feriado` · DATA-MODEL §2 · I `migraciones` · T0.5
- [x] T1.2 (45) Migración de precios: `lista_precio`, `precio`, `recargo_tipo` · REQ-COT-1.1 · I `migraciones` · T1.1
- [x] T1.3 (60) Fixtures `cotizador-mini.xlsx` y `-v2` (anónimos, 1 fila inválida) · TESTING §4 · usados por E 01 y 10 · — · [P]
- [x] T1.4 (75) Importador, parte 1: lectura y mapeo de `Categorias` con normalización de tildes · REQ-STK-1.4, DESIGN C3 · U `importar.mapeo` · T1.1, T1.3
- [x] T1.5 (90) Importador, parte 2: `Precio` → artículos y lista versionada, rechazos por fila, idempotencia por hash, recargos al 0 % · REQ-STK-1.1–1.3, REQ-COT-1.1 · I `importacion` · T1.2, T1.4
- [x] T1.6 (60) POST `/importaciones` y UI de importación con informe · REQ-STK-1.1, 1.5 · E `01-seed-importacion` · T1.5
- [x] T1.7 (60) `formato.cl`: CLP, números y fechas · REQ-STK-2.3, REQ-NFR-9 · U `formato.cl` · T0.1 · [P]
- [x] T1.8 (60) `precios.calcular`: unitario redondeado, línea, subtotal, descuento, IVA y total · REQ-COT-1.2, 1.3, 2.2 · U `precios.calcular` · T1.2 · [P]
- [x] T1.9 (45) Días hábiles con `feriado` y cálculo de vigencia · REQ-COT-6.4 · U `vigencia.dias-habiles` · T1.1 · [P]
- [x] T1.10 (75) API y UI de listas de precio: versiones, edición que crea versión, recargos, `costos.ver` · REQ-COT-1.1, 1.4, 1.5 · I `listas-precio` · T1.8

### Stock de puertas
- [x] T1.11 (60) Migración `movimiento`: trigger inmutable, CHECKs y vista `v_stock` · ADR-0002, REQ-STK-5.3 · I `movimiento.trigger` · T1.1
- [x] T1.12 (45) Dominio de stock: existencia, reservado, disponible y regla de no negativo · REQ-STK-2.1, 4.2 · U `stock.calculo` · T1.11
- [x] T1.13 (75) API de entradas, salidas y ajustes con idempotencia · REQ-STK-3.x, 4.x, 5.x · I `movimientos.*` · T1.12, T0.10
- [x] T1.14 (75) UI de consulta de stock con filtros, detalle con movimientos y formularios · REQ-STK-2.x · E `05-stock-movimientos` · T1.13, T1.7

### Materias primas y producción
- [x] T1.15 (45) Migración `unidad`, `materia_prima`, `bom`, `bom_linea`, `orden_produccion`, `orden_linea` · DATA-MODEL §2 · I `migraciones` · T1.11
- [x] T1.16 (75) API y UI de materias primas y recepción · REQ-MP-1.x, 2.x · E `03-materias-primas-recepcion` · T1.15 · [P]
- [x] T1.17 (60) API y UI de BOM con vigencia y origen; semilla de 3 BOM demo · REQ-MP-3.x · I `bom` · T1.15 · [P]
- [x] T1.18 (90) Órdenes: crear y cerrar (consumo + entrada atómica e idempotente; sin BOM o faltantes → 409) · REQ-MP-4.x · I `produccion.cierre` · T1.17, T1.13
- [x] T1.19 (60) UI de órdenes con vista previa de consumos y etiqueta DEMO · REQ-MP-4.1 · E `04-produccion-entrada` · T1.18

### Clientes
- [x] T1.20 (75) Migración, validación de RUT, API y UI de clientes · REQ-COT-9.x · U `rut`, I `clientes` · T0.9 · [P]

### Cotizador
- [x] T1.21 (60) Migración `cotizacion`, `cotizacion_item`, `trabajo_ia`, `llamada_ia` y trigger de solo lectura tras aprobar · DATA-MODEL §2 · I `cotizacion.inmutable` · T1.2
- [x] T1.22 (60) `src/ai`: interfaz, esquema Zod estricto y `redaccion` (RUT, correo, teléfono, URL) · REQ-COT-2.8, 2.9, REQ-NFR-5 · U `esquema`, `redaccion` · T0.1 · [P]
- [x] T1.23 (45) Doble del LLM y `ia-respuestas.json` (válido, dudas, timeout, 500, inválido, sin ZDR, injection) · AI §5, TESTING §2 · U `doble` · T1.22
- [x] T1.24 (90) Proveedor Command Code: chat/completions con herramienta forzada, `x-cmd-zdr`, timeout, reintentos y costo · ADR-0001 · U con HTTP simulado · T1.22
- [x] T1.25 (45) `normalizar` y `mapear` (exacto, `por_confirmar`, `a_pedido` con referencia superior) · REQ-COT-2.3–2.5 · U `mapear` · T1.1 · [P]
- [x] T1.26 (90) Worker: cola con SKIP LOCKED, estados, reintentos, recuperación tras 60 s, topes de costo y registro en `llamada_ia` · ADR-0006, REQ-COT-2.7 · I `worker.reintentos` · T1.21, T1.23, T1.25
- [x] T1.27 (60) API de interpretaciones (202, límite 429, texto ≤ 4.000) y GET de cotización con avisos de stock · REQ-COT-2.1, 2.2, 2.6, 2.10 · I `interpretacion`, `interpretacion.privacidad` · T1.26, T1.12
- [x] T1.28 (75) UI nueva cotización con polling, estado `ia_fallida` y "Cotizar a mano" · REQ-COT-2.7 · E `13-ia-caida-manual` · T1.27, T0.14
- [x] T1.29 (90) UI de revisión lado a lado con resaltado del texto fuente, alertas e ítems `por_confirmar`/`a_pedido` · REQ-COT-3.1, UX §3 · E `06-cotizacion-lenguaje-natural` · T1.28
- [x] T1.30 (75) API de ítems (agregar, editar, eliminar, fijar precio `a_pedido`) con versión optimista y recálculo auditado · REQ-COT-3.2–3.4 · I `cotizacion.items` · T1.27, T1.8
- [x] T1.31 (60) Cotización manual (API y UI) con el mismo cálculo · REQ-COT-5.x · U igualdad IA/manual · T1.30
- [x] T1.32 (60) Aprobar: bloqueo si hay pendientes, congelado, vigencia y aprobador · REQ-COT-4.1, 4.4, 4.5, 6.1, 6.2, 6.5 · I `aprobar` · T1.30, T1.9
- [x] T1.33 (90) PDF de cotización (logo, totales, vigencia, "flete aparte") · ADR-0004, REQ-COT-4.2, 4.3, 4.5 · U `pdf.contenido`, I `pdf` · T1.32
- [x] T1.34 (45) Banner de lista desactualizada y "Recalcular" · REQ-COT-6.3 · E `10-precios-congelados` · T1.30, T1.10

### Pedidos y reservas
- [x] T1.35 (45) Migración `nota_pedido` y `pedido_item` · DATA-MODEL §2 · I `migraciones` · T1.21
- [x] T1.36 (90) Dominio y API de pedidos: crear desde una cotización aprobada y vigente, reservar lo disponible, marcar faltante, cancelar y liberar · REQ-STK-7.x, REQ-COT-8.x · U `reserva`, I `pedidos` · T1.35, T1.13, T1.32
- [x] T1.37 (75) UI de pedidos y PDF de nota de pedido · REQ-COT-8.1 · E `09-pedido-reserva` · T1.36, T1.33

### Auditoría, panel y E2E
- [x] T1.38 (60) API y UI de auditoría con filtros y paginación · REQ-ADM-3.2, 3.4 · E `14-auditoria` · T0.9 · [P]
- [x] T1.39 (45) Panel de inicio: borradores, alertas y pedidos con faltante · UX §1 · E 06 (navegación) · T1.36
- [x] T1.40 (90) E2E 01–05 encadenadas · TESTING §3 · `npm test` · T1.6, T1.14, T1.16, T1.19, T0.13
- [x] T1.41 (90) E2E 06–10 encadenadas · TESTING §3 · `npm test` · T1.29–T1.37
- [x] T1.42 (90) E2E 11–14 (otro rol, injection, IA caída, auditoría) · TESTING §3 · `npm test` · T1.41
- [x] T1.43 (60) Guion de demo, clientes ficticios, recargos configurados y Excel real importado en el entorno de demo · SPEC §2 · prueba manual guiada · T1.42

**Checkpoint F1 (demo):** recorrido completo del guion delante tuyo y `npm test` verde. Espero tu OK antes de presentarlo a las encargadas.

## Fase 2 — Puesta en producción (P1 + requisitos no funcionales)

- [x] T2.1 (75) `eval/casos.json` (24 casos de AI.md) y `npm run eval:ia` con informe · AI §6, REQ-NFR-1, 2 · el propio informe · T1.24
- [x] T2.2 (90) Correr la evaluación con 2–3 modelos de `/models`, fijar `CMD_MODEL` y actualizar ADR-0001 · ADR-0001 · criterio de AI §6 · T2.1
- [x] T2.3 (75) Servicio `backup` con copia externa y runbook de restauración probado · REQ-NFR-4 · prueba de restauración · T0.3
- [x] T2.4 (60) Pantalla de métricas de IA y alerta al 80 % del tope · DESIGN §5, SECURITY T4 · I `metricas` · T1.26 · [P]
- [ ] T2.5 (90) Despliegue en el hosting: túnel real sin Access (ADR-0010), regla de limitación del login en Cloudflare y verificación de exposición · SECURITY §6, REQ-NFR-3 · chequeo externo de puertos · T0.15
- [x] T2.6 (45) Prueba de volumen: importar ~8.800 filas en ≤ 60 s y consulta en ≤ 1 s · REQ-NFR-8 · I `importacion.volumen` · T1.5 · [P]
- [x] T2.8 (45) Quitar Caddy: encabezados en `next.config.ts`, límite de cuerpo por ruta en `conPermiso`/`publico`, túnel directo a la app · ADR-0011, SECURITY §2 · I `salud` · T0.15
- [x] T2.7 (90) BOM reales: «madera de la puerta» (opción A, ADR-0012) y carga inicial de lo entregado por Producción (`scripts/cargar-bom-real.mts`) · REQ-MP-3.1, 3.4, 3.5 · I `produccion` · T1.17
- [ ] T2.11 (60) Copia de respaldo fuera del servidor (hoy `BACKUP_DESTINO_EXTERNO` apunta al mismo host) y prueba de restauración con el respaldo real de producción · REQ-NFR-4 · `restaurar-prueba.sh` en el servidor · T2.5 · pendiente por decisión del usuario (auditoría 07-10-2026, H-02)
- [ ] T2.9 (30) Completar el BOM con la fábrica · REQ-MP-2.1, 3.1, 6.2 · I `produccion` · T2.7 · cargados los usos por puerta estándar de su tabla (09-11-2026) y los proporcionales de accesorios y puertas sobre medida (10-11-2026, ADR-0012). Falta: qué pulgadas valen (factor de la madera), barra de pegamento, si fresas, plato y afilado llevan stock, stock inicial (conteo) y mínimos
- [x] T2.10 (90) Producción y materias primas usables para cargar el BOM real: editar receta precargada, aplicar a varias recetas, confirmar cierre, conteo de existencias, cantidades fraccionarias y contraste AA de `tinta-tenue` y `ambar` · REQ-MP-3.6, UX §4 · I `produccion`, E 04 · T2.7

**Checkpoint F2:** producción con datos reales, evaluación aprobada y restauración probada. Espero tu OK.

## Fase 3 — P2

- [x] T3.1 (60) Mínimos y alertas de stock de puertas · REQ-STK-6.x · I `stock.alertas` · — · [P]
- [x] T3.2 (45) UI de ajuste de materias primas · REQ-MP-5.x · I `mp.ajuste` · — · [P]
- [x] T3.3 (45) Alertas de reposición de materias primas · REQ-MP-6.x · I `mp.alertas` · — · [P]
- [x] T3.4 (75) Descuento manual con motivo, en el servidor e ignorado si viene del texto o de la IA · REQ-COT-7.x · I `descuento`, E 12 · —
- [x] T3.5 (60) Historial y búsqueda de cotizaciones, paginado y con anti-IDOR · REQ-COT-10.x · I `cotizaciones.lista` · — · [P]

**Checkpoint F3.**

## Fase 4 — P3

Entrada por correo o mensajería: fuera de alcance (ADR-0003). Antes de planificar tareas exige un ADR nuevo, que el cotizador interno pase la evaluación de AI.md y tu aprobación.

Estado (06-10-2026): **descartada**. ADR-0007 (entrada por correo, Gmail) fue rechazado porque la empresa no usa Google Workspace; el único canal sigue siendo la webapp (ADR-0003).

## Fase 5 — Lo útil del cotizador de la tienda (`referencia/`)

Aprobada el 06-10-2026. La tienda le envía a la fábrica notas de pedido en PDF con los mismos códigos; sus piezas probadas (feriados, correcciones del Excel, alias, verificación de cifras, accesorios) se portan aquí. Precio a la tienda: venta de la lista vigente sin recargo (NC-12).

### A — Base
- [x] T5.1 (60) Feriados de Chile calculados por ley + adicionales editables · REQ-COT-6.6 · U `feriados`, I `feriados` · — · [P]
- [x] T5.2 (60) Marca real (logo oficial y datos de la empresa) en web y PDF · REQ-COT-4.2 · U `pdf.contenido` · — · [P]
- [x] T5.3 (60) Importador que corrige filas inconsistentes por dos hipótesis · REQ-STK-1.6 · U `importar.mapeo`, I `importacion`, E 01 · — · [P]

### B — Pedidos
- [x] T5.4 (90) Ciclo del pedido: producción, completar reserva, lista y despacho · REQ-STK-4.4, 7.5, REQ-COT-8.5 · I `pedidos.ciclo` · —
- [x] T5.5 (120) Pedido directo desde el PDF de la nota de la tienda · REQ-COT-8.6–8.9, ADR-0008 · U `nota-tienda`, I `pedido-directo`, E 15 · T5.4

### C — IA
- [x] T5.6 (60) Alias de modelos (seguros y posibles) · REQ-COT-2.11 · U `mapear`, I `alias` · —
- [x] T5.7 (45) Medidas en m/cm/mm y vano/hoja · REQ-COT-2.12 · U `mapear` · —
- [x] T5.8 (90) Accesorios: marcos, piezas T y molduras · REQ-COT-2.13, REQ-STK-1.4 · U `mapear`, E 16 · T5.7
- [x] T5.9 (75) Verificación de cifras y cobertura del pedido · REQ-COT-2.14 · U `anclaje` · T5.7
- [x] T5.10 (60) Evaluación ampliada con los casos reales de la tienda · AI §6 · el propio informe · T5.6–T5.9
- [x] T5.11 (60) Anclaje por línea (modelo, madera y medidas), corrección de omisiones e ítems no verificados · REQ-COT-2.15 · U `anclaje`, I `worker` · T5.9

**Checkpoint F5:** flujo PDF de la tienda → pedido → producir faltante → lista → despacho, evaluación en verde y `npm test` verde. Espero tu OK. **OK del usuario: 06-10-2026.**

## Fase 6 — Ajustes de IA (aprobada el 06-10-2026; ADR-0009)

- [x] T6.1 Catálogos autenticados Command Code/Groq, tarifas públicas y límites Free con caché y fecha · REQ-ADM-4.2, 4.3 · U/I `catalogo-ia` · ADR-0009
- [x] T6.2 Claves independientes en entorno privado de worker (`.env.worker.local` en dev, Compose en producción); catálogo y CLI las leen sin pasarlas a Next.js · REQ-ADM-4.1 · U/I `clave-ia` · T6.1
- [x] T6.3 API protegida con `config.editar`, sin aceptar claves, auditoría sin secretos, ZDR Groq, 401/403 · REQ-ADM-4.1, 4.3 · I `ajustes-ia` · T6.2
- [x] T6.4 Pantalla de Ajustes con proveedor/modelo, instrucciones para `.env.worker.local`, precios Command Code, límites Free Groq, fecha y confirmación ZDR · UX · E `17-ajustes-ia` · T6.1–T6.3
- [x] T6.5 Adaptador Groq con herramienta forzada, esquema Zod, errores y `Retry-After` acotado · REQ-ADM-4.2 · U HTTP simulado · T1.22
- [x] T6.6 Captura de configuración al tomar cada trabajo, activación inmediata y doble determinista en la suite · REQ-ADM-4.1 · U/I `worker-config-ia` · T6.1–T6.5
- [x] T6.7 Selector interactivo de proveedor y modelo en `eval:ia`, con precio Command Code o límites Free Groq · AI §6 · revisión manual · T6.1–T6.6

**Checkpoint F6:** definir claves en el entorno del worker, comprobar que la app y auditoría no las reciben, cambiar proveedor/modelo desde Ajustes, verificar que el siguiente trabajo usa la nueva configuración y elegir proveedor/modelo en `eval:ia`. Suite completa según el contrato del proyecto. La evaluación real queda informativa, no como bloqueo de activación. Tras este checkpoint me detengo para revisión. **OK del usuario: 06-10-2026.**

## Fase 7 — Precisión de la IA (pedida el 07-10-2026; comparación con `referencia/`)

El informe de Qwen3.7-Flash (06-10-2026) dio 38 % en accesorios: la IA leía bien los marcos, pero los llenaba de dudas que el prompt no descartaba. T7.1–T7.4 alinean el código con AI.md §2, §4 y §6, sin cambiar decisiones; T7.5 cambia una (ADR-0013, aprobado el 07-10-2026).

- [x] T7.1 (60) Prompt con secciones y largos de cada accesorio, la lista de lo que NO es duda y 4 ejemplos (claro, accesorio, ambiguo, malicioso) que no repiten el set de evaluación · REQ-COT-2.13, AI §4 · U `prompt` · —
- [x] T7.2 (30) Anclaje: una madera que el pedido no nombra en ninguna parte queda en duda · REQ-COT-2.14 · U `anclaje` · —
- [x] T7.3 (30) Reintento tras una salida inválida con el motivo para el modelo (ruta y regla, sin valores) · AI §2, §5 · U `reintentos`, `prompt` · —
- [x] T7.4 (60) `eval:ia --generados N --semilla S`: pedidos generados desde el catálogo, con lo esperado del mapeo determinista · AI §6 · U `casos-generados` · T7.1
- [x] T7.5 (90) Correcciones deterministas y dudas que no bloquean (aprobado el 07-10-2026) · ADR-0013, REQ-COT-2.15, 2.16 · U `correcciones`, `anclaje` · T7.1–T7.4
- [x] T7.6 Conservar grupos por destino omitidos, medir extras/cantidades pendientes y comparar solo modelos autorizados · ADR-0014, REQ-COT-2.14/2.15 · U `anclaje`, `revision`, `evaluacion`; `eval:ia` fijo y generado · T7.5

**Checkpoint F7:** `npm test` verde, `eval:ia` (set fijo y generado) con el modelo activo comparado con el informe del 06-10-2026, con T7.5 incluido. Espero tu OK.

## Fase 8 — Pulido de la interfaz (pedida el 07-10-2026; crítica de diseño en `.impeccable/critique/`)

Refina la interfaz existente sin cambiar requisitos ni API: solo lecturas nuevas en el dominio (nota de pedido de una cotización, vigencia configurada, número del documento de un movimiento, filtros de precios). UX.md §1, §3 y §4 describen el resultado.

- [x] T8.1 Cantidad escribible en la revisión, hora de aprobación, enlace cotización ↔ nota de pedido, vigencia configurada en la confirmación, solo lectura al aprobar, Aprobar fijo al pie, una columna sin texto del cliente y Ctrl + Enter para interpretar · REQ-COT-3.1, 6.1, 6.4, 8.3 · E 06 · —
- [x] T8.2 Un solo formato de número («N.º») y estados coherentes: aceptada con pedido cancelado, «Falta/Faltan», despachada sin «reservadas», «por confirmar» e «IA no disponible» en todas partes · REQ-COT-10, REQ-STK-7 · E 04, 06, 09 · —
- [x] T8.3 Color: aviso de stock neutro, ámbar solo para lo que bloquea, rojo solo para el faltante real, cierre bloqueado con enlace para resolverlo · REQ-COT-2.6, REQ-MP-4.1 · — · —
- [x] T8.4 Textos: auditoría legible (etiquetas, pares campo–valor, formato chileno, agrupación por operación), referencias de movimientos con número y enlace, sin claves de permiso ni jerga de configuración · REQ-ADM-3.2, REQ-STK-2 · U `auditoria-texto`, E 14 · —
- [x] T8.5 Estructura: Producción en pestañas, Materias primas con búsqueda, filtro «bajo el mínimo» y «Recibir» por fila, Precios con filtros y la tabla primero, cabeceras sin antetítulo · REQ-MP-2, 3, REQ-COT-1 · E 03, 04 · —
- [x] T8.6 Accesibilidad: placeholders y etiquetas de la barra lateral en AA, objetivos táctiles, columnas clave visibles en celular, selector de archivo en español · REQ-NFR-6 · E 01, 15 · —

**Checkpoint F8:** `npm test` verde y recorrido de las pantallas en PC y celular. Espero tu OK.

## Fase 9 — Correcciones de la auditoría: bloqueantes (pedida el 07-10-2026)

La auditoría integral del 07-10-2026 dejó el proyecto «apto solo con bloqueantes corregidos». Esta fase corrige los hallazgos que bloquean producción; decisiones en ADR-0016. H-02 (copia fuera del host) queda en T2.11.

- [x] T9.0 Decisiones en documentos: ítem no verificable bloquea y denegaciones anónimas agregadas · ADR-0016, REQ-COT-2.9, 2.14, 2.15, REQ-ADM-3.5 · — · —
- [x] T9.1 (H-01) Respaldo que falla de verdad: cada respaldo corre en su propio proceso con `set -e`, se verifica con `pg_restore --list`, no poda ni marca `ultimo-ok` si falla; healthcheck del servicio · REQ-NFR-4 · I `backup` · —
- [x] T9.2 (H-03) Enmascarado de RUT, correo y teléfono en cualquier formato y de toda secuencia de ≥ 7 dígitos, compartido con los logs · REQ-COT-2.9, REQ-NFR-5 · U `datos-personales`, I `worker` · —
- [x] T9.3 (H-04) Un ítem cuya frase no está tal cual en el pedido queda por confirmar · REQ-COT-2.14, 2.15, ADR-0016 · U `anclaje`, I `worker` · —
- [x] T9.4 (H-05) Un monto no respalda cantidades ni medidas · REQ-COT-2.14, AGENTS regla 1 · U `anclaje` · —
- [x] T9.5 (H-06) Idempotencia con reserva de clave (por método y ruta) y reintentos del navegador con la misma clave; límite de 20 interpretaciones por hora atómico · REQ-STK-3.3, REQ-MP-2.3, REQ-NFR-6, SECURITY T4 · I `idempotencia`, `interpretacion` · —
- [x] T9.6 (H-07) Bloqueo de login atómico por correo e IP · REQ-ADM-1.2, SECURITY T7 · I `auth.login` · —
- [x] T9.7 (H-08) Denegaciones anónimas agregadas por IP en `audit_log` · REQ-ADM-3.5, ADR-0016 · I `audit.denegaciones` · —
- [x] T9.8 (H-11) `.dockerignore` sin respaldos, `referencia/` ni Excel · AGENTS regla 10 · I `compose` · —

**Checkpoint F9:** `npm test` completo verde, lint y build; enmascarado antes/después; `eval:ia` informativo con el modelo activo; la reproducción de la falla de respaldo ahora termina en error. Espero tu OK. **OK del usuario: 07-10-2026.** Pendiente informativo: `npm run eval:ia` con el modelo activo (efecto de ADR-0016 en O2).

## Fase 10 — Correcciones de la auditoría: fiabilidad y hardening (pedida el 07-10-2026)

Resto de los hallazgos de la auditoría del 07-10-2026; decisiones en ADR-0017.

- [x] T10.1 (H-09, H-10) Cola de IA: umbral de trabajo colgado configurable (180 s), trabajo que agotó sus intentos → `ia_fallida`, y solo escribe el intento dueño del trabajo · ADR-0006, REQ-COT-2.7 · I `worker` · —
- [x] T10.2 (H-12) Tope diario de llamadas al LLM, también sin costo informado (Groq) · SECURITY T4 · I `worker` · —
- [x] T10.3 (H-13) Insumo del BOM con hasta 3 decimales y consumo menor a 0,001 → `BOM_INCOMPLETO`, nunca 500 · REQ-MP-3.2, 4.1 · I `produccion` · —
- [x] T10.4 (H-14) Cambio de contraseña propia y restablecimiento por un administrador · REQ-ADM-1.4, 2.5 · I `claves` · —
- [x] T10.5 (H-15) `.env` de producción fuera del repo (`DEPLOY_ENV_FILE`) · SECURITY T5 · — · —
- [x] T10.6 (H-16) Imágenes de Compose y base del Dockerfile fijadas por digest · DESIGN §4 · I `compose` · —
- [x] T10.7 (M-01) Content-Security-Policy con nonce (`src/proxy.ts`) · SECURITY §2 · U `csp`, E (vigilancia de violaciones) · —
- [x] T10.8 (M-02) Rol de BD propio del worker y triggers de stock no negativo, notas cerradas y `llamada_ia` de solo inserción (migración 0018) · ADR-0017 · I `defensa-bd` · —
- [x] T10.9 (M-03) Criterio de revisión de `npm audit` y API.md al día con el código · RUNBOOK §5 · — · —

**Checkpoint F10:** `npm test` completo verde, lint y build; recorrido en el navegador sin violaciones de CSP; cambio de contraseña desde el menú. Antes de desplegar: mover el `.env` de producción fuera del repo y agregarle `DATABASE_URL_WORKER`. Espero tu OK.

## Fase 11 — Puertas con código e inventario de la fábrica (aprobada el 07-10-2026; ADR-0018)

Toda la planilla `datos/INVENTARIO.xlsx` entra a la app y deja de usarse: cada puerta con su código, ubicación y calidad; las que no calzan con la lista, como artículos fuera de catálogo; el historial de despachos para consulta.

- [x] T11.0 Decisiones en documentos: SPEC (REQ-STK-8, 9, 10), DATA-MODEL, ADR-0018, API, UX, TESTING y RUNBOOK · ADR-0018 · — · —
- [x] T11.1 (75) Migración 0019: `puerta`, `movimiento.puerta_id` (FK compuesta y CHECK ±1), `fuera_catalogo`, `despacho_historico` de solo inserción, `v_puerta`, secuencia de códigos, trigger de existencia/apartado por puerta y conversión del stock existente · REQ-STK-8.1, 10.3 · I `puertas.trigger` · —
- [x] T11.2 (90) Dominio: `registrarMovimientos` expande a una puerta por movimiento (códigos nuevos, elección indicada o las más antiguas no apartadas), apartar y liberar, edición auditada · REQ-STK-8.1–8.5 · U `puertas.normalizar`, I `puertas`, `movimiento.trigger` · T11.1
- [x] T11.3 (45) Fuera de catálogo invisible para la IA, el mapeo y la cotización manual; la importación de la lista lo devuelve al catálogo · REQ-STK-8.7, REQ-COT-2.4 · I `puertas` · T11.1 · [P]
- [x] T11.4 (75) API: entradas/salidas/ajustes con `puertas` y `ubicacion`, `/puertas` (lista, ficha, edición, apartar, liberar), `/despachos-historicos`, despacho de pedido y cierre de orden con códigos · REQ-STK-8.x, 10.2, 10.4, REQ-STK-4.4, REQ-MP-4.1 · I `puertas`, `pedidos-ciclo`, `produccion` · T11.2
- [x] T11.5 (90) Carga del inventario: mapeo puro de filas (U) y carga idempotente con informe (I), `npm run cargar-inventario` · REQ-STK-9.x, 10.1 · U `inventario.mapeo`, I `inventario.carga` · T11.2
- [x] T11.6 (90) UI: pestañas Artículos · Puertas · Historial en Stock, ficha de puerta con historia y acciones, puertas en la ficha del artículo, códigos en entrada/salida/ajuste, elección de puertas al despachar y códigos al cerrar una orden · REQ-STK-8.x, 10.2, UX §1, §4 · E `05-stock-movimientos`, `09-pedido-reserva` · T11.4
- [x] T11.7 (30) Carga real en desarrollo: simulada y luego cargada con OK del usuario (07-10-2026): 405 puertas, 192 de catálogo y 213 fuera, 73 apartadas; 5.842 despachos, 220 dudosos · REQ-STK-9.4 · el propio informe · T11.5

**Checkpoint F11:** `npm test` completo verde, lint y build; informe de la carga real simulada (conteos por destino y filas dudosas) revisado contigo; recorrido: buscar una puerta por código, moverla de ubicación, apartarla, despachar un pedido eligiendo puertas y ver la historia de una puerta despachada antes de la app. Espero tu OK.

## Fase 12 — Pagos y seguimiento de la nota de pedido (aprobada el 14-10-2026; ADR-0020)

El abono mínimo del 50 % habilita producir y el saldo pagado habilita despachar, con excepción auditada; el estado de pago se calcula a partir de pagos de solo inserción.

- [x] T12.0 Decisiones en documentos: SPEC (REQ-COT-8.10–8.16, NC-14), DATA-MODEL, ADR-0020, API, SECURITY, UX y TESTING · ADR-0020 · — · —
- [x] T12.1 (60) Migración: `pago_pedido` con trigger de solo inserción, `exige_pago` (false en las notas existentes), columnas de excepción, parámetro `abono_pct` y permiso `pagos.registrar` · DATA-MODEL · I `pedidos-pagos` (trigger) · T12.0
- [x] T12.2 (75) Dominio: estado de pago puro, registrar pago y reverso, excepción, compuertas en `pasarAProduccion` y `despachar`, cancelación con pagos anotados · REQ-COT-8.10–8.14 · U `pagos.estado`, I `pedidos-pagos` · T12.1
- [x] T12.3 (60) API: `/pagos`, `/pagos/:id/reverso`, `/excepcion-pago`, 409 `ABONO_PENDIENTE`/`SALDO_PENDIENTE`, filtros `estado` y `estadoPago`; 403 y auditoría por endpoint · API, SECURITY T2 · I `pedidos-pagos` · T12.2
- [x] T12.4 (90) UI: recuadro Pagos, botones con motivo del bloqueo y excepción, etiqueta de pago, historial de estados, atraso, filtros y conteos en la lista, avisos en el panel · REQ-COT-8.12, 8.15, UX · E 18 · T12.3
- [x] T12.5 (45) PDF: condición de pago en la cotización y pagado/saldo en la nota de pedido · REQ-COT-8.16 · U `pdf.contenido` · T12.2 · [P]
- [x] T12.6 (45) E2E `18-pagos-pedido` (auditoría de pagos dentro de la suite, porque 14 corre antes) y 15 con excepción de saldo para la tienda · TESTING §3 · E 15, 18 · T12.4

**Checkpoint F12:** `npm test` completo verde, lint y build; recorrido: producir bloqueado sin abono, abonar 50 %, producir, despachar bloqueado con saldo, pagar el saldo y despachar; excepción con motivo; pedido pagado completo de una vez; cancelación con abono anotado. Espero tu OK.

## Fase 13 — Compras desde Chipax (aprobada el 14-10-2026; ADR-0021)

Las facturas de compra de los proveedores habilitados registran solas la recepción de materias primas. Solo entran las líneas con mapeo exacto; lo demás queda por asociar o por revisar.

- [x] T13.0 Decisiones en documentos: SPEC (REQ-MP-7.x, NC-15), DATA-MODEL, ADR-0021, API, SECURITY (T10), DESIGN §4 y §10, UX y TESTING · ADR-0021 · — · —
- [x] T13.1 (60) Migración: `proveedor_compra`, `mapeo_item_compra`, `compra`, `compra_linea`, `sincronizacion_chipax`, parámetros y rol `neltume_compras` con trigger «solo recepciones de materias primas» · DATA-MODEL · I `compras-chipax` (rol) · T13.0
- [x] T13.2 (75) `src/compras/`: parser del DTE (U) y cliente de Chipax con límite, `Retry-After`, `410` y `xml_not_available`; Chipax simulado para pruebas · REQ-MP-7.1, 7.7 · U `compras.dte`, I `compras-chipax` · T13.1
- [x] T13.3 (90) Corrida: filtro por proveedor y habilitación, compra y líneas por factura, recepción por mapeo exacto con idempotencia, por asociar o por revisar, aviso de rechazada o anulada · REQ-MP-7.2–7.6 · U `compras.mapeo`, I `compras-chipax` · T13.2
- [x] T13.4 (60) Servicio `compras` (Compose, perfil `chipax`) y arranque en `npm run dev` si hay credenciales en `.env.compras.local`; `npm run compras:probar` para validar credenciales sin imprimir datos · REQ-MP-7.8 · I `compose` (credenciales solo en `compras`) · T13.3
- [x] T13.5 (60) API: compras, asociar o ignorar, proveedores, mapeos y sincronizar; 403 y auditoría por endpoint · REQ-MP-7.3, 7.9, 7.10 · I `compras-chipax` · T13.3
- [x] T13.6 (90) UI: pestaña Compras (Chipax) en Materias primas y aviso en Recepción · UX · E 19 · T13.5
- [x] T13.7 (30) RUNBOOK: credenciales de Chipax, perfil `chipax`, diagnóstico de corridas · — · — · T13.4

**Checkpoint F13:** `npm test` completo verde, lint y build; prueba con credenciales reales de Chipax en desarrollo (`npm run compras:probar` y una corrida sobre un proveedor de prueba) revisada contigo antes de habilitar proveedores reales. Espero tu OK.

## Fase 14 — Auditoría UI/UX (aprobada el 20-10-2026)

Correcciones de fidelidad, permisos y operabilidad detectadas en la auditoría de UI/UX; no cambia requisitos de negocio.

- [x] T14.0 Fechas y horas: helper único con `America/Santiago` para timestamps con zona; el motivo del conteo usa `hoySantiago()` · REQ-NFR-9, REQ-ADM-3.2 · U `formato.cl`
- [x] T14.1 Navegación por permisos: ítems del menú y CTA «Nueva cotización» filtrados por sesión; revisión sin callejones para aprobadores sin `clientes.ver` · REQ-ADM-2.2, UX §2 · E 11
- [x] T14.2 Selector de artículos como combobox accesible: teclado, `aria-activedescendant`, estados de búsqueda, sin resultados y error · REQ-COT-3.2, UX §3 · E 13
- [x] T14.3 Campos compartidos y objetivos táctiles ≥44 px en formularios y acciones icon-only · REQ-NFR-6, UX §1
- [x] T14.4 Errores de acción con `correlacion_id` copiable; `Aviso` como alerta cuando corresponde; tono de foco sobre la barra oscura · UX §2, WCAG
- [x] T14.5 Acciones destructivas con confirmación y manejo de error; consecuencias antes de cancelar un pedido o revertir un pago; fin de la preselección de la orden a cerrar y UI de anulación · REQ-STK-7.2, REQ-MP-4.1, UX §4
- [x] T14.6 Ficha de cliente con datos, cotizaciones y notas; enlaces desde la lista · REQ-COT-9.3, UX §1 · E 11
- [x] T14.7 Cotizador con IA caída: línea libre «por confirmar» dentro del borrador y texto conservado al pasar a manual · REQ-COT-2.7, 5.2 · I `cotizacion-edicion`
- [x] T14.8 Shell accesible: skip-link, foco atrapado en el cajón móvil, tablas con `scope`, esqueleto con reduced-motion y sondeo ligero de interpretación · UX §2, REQ-NFR-6
- [x] T14.9 Ajustes de IA sin nombres de archivos ni claves en la UI; confirmación de retención cero en lenguaje llano · UX §2
- [x] T14.10 Pulido de estados vacíos y paginación, panel «parte de turno» con colas deduplicadas, mapa de maderas de la UI y etiquetas de movimientos unificados, y E2E 20 de viewport 390 px sin scroll horizontal · UX §1, §2 · E 20
- [x] T14.11 Resto de errores de acción con `ErrorAccion`, foco de confirmaciones y `aria-describedby` del botón Aprobar · UX §2 · lint/typecheck

**Checkpoint F14:** `npm test` completo verde, lint y build; recorrido por teclado y en 390 px; fechas cerca de medianoche en Santiago; ficha de cliente; selector con flechas/Enter/Escape. Espero tu OK.


## Fase 15 — Sugerencias del texto del pedido (aprobada el 20-10-2026)

Sugerencias sin IA sobre el texto original del borrador; ninguna se aplica sin un clic y no se guardan.

- [x] T15.0 Decisiones en documentos: SPEC (REQ-COT-2.18–2.20), DESIGN §3 paso 9a, AI §1, UX §3 y API · — · — · —
- [x] T15.1 (45) Cliente por RUT, correo o teléfono del texto (patrones compartidos con el enmascarado), solo con `clientes.ver`; aceptar la sugerencia audita `clienteDetectadoPor`; RUT nuevo → crear cliente con él · REQ-COT-2.18 · U `plazo` (identificadores), I `cotizacion-pistas` · T15.0
- [x] T15.2 (30) Aviso de posible repetida: mismo texto, o mismo cliente con un artículo en común, en 14 días · REQ-COT-2.19 · I `cotizacion-pistas` · T15.0
- [x] T15.3 (45) Plazo pedido leído sin IA, en la revisión y al convertir en pedido; nunca fija la entrega comprometida · REQ-COT-2.20 · U `plazo`, I `cotizacion-pistas` · T15.0

**Checkpoint F15:** `npm test` completo verde, lint y build; recorrido: pegar un pedido con RUT y «para el viernes», asignar el cliente sugerido, repetir el pedido y ver el aviso. Espero tu OK.

## Fase 16 — Decisiones del 20-10-2026

- [x] T16.0 Vigencia de 10 días hábiles confirmada (AGENTS regla 4, SPEC S3) · REQ-COT-6.x
- [x] T16.1 ADR-0019 (fábrica y tienda en una sola app) rechazado; sigue ADR-0008
- [x] T16.2 La tienda no exige abono ni saldo: `exige_pago = false` para clientes tipo tienda, migración 0022 para sus notas abiertas, sin condición de pago en su PDF · REQ-COT-8.17, ADR-0020 §9 · U `pdf.contenido`, I `pedidos-pagos`, E 15
- [x] T16.3 Proveedores de Chipax definidos (ADR-0021) y `npm run compras:proveedores` para encontrar su RUT · REQ-MP-7.1
- [ ] T16.4 Habilitar los 9 proveedores por RUT (Agrícola Villarrica = Maderas Villarica SpA): hecho en desarrollo el 20-10-2026 con `scripts/habilitar-proveedores.mts`; falta producción, que necesita desplegar las fases 12–16 y las credenciales de Chipax en su `.env` · REQ-MP-7.1

**Checkpoint F16:** `npm test` completo verde, lint y build; una nota de la tienda se produce y despacha sin pagos. Espero tu OK.

## Fase 17 — Pulido de detalles (pedida el 21-10-2026; revisión de pantallas y PDF)

Terminación de la interfaz y del PDF detectada al recorrer las 34 pantallas en 1440 y 390 px; no cambia reglas de negocio.

- [x] T17.0 Decisiones en UX.md: cotización manual con resumen lateral, campo de fecha propio, código de soporte solo en errores inesperados, «En nota de pedido», movimientos de stock en panel lateral, filtros que se aplican solos, paginación con total · — · — · —
- [x] T17.1 (90) Componentes compartidos: confirmación «hecho» única, panel lateral, campo de fecha dd-mm-aaaa con calendario, selector con búsqueda y menú que no tapa, tablas con fila enlazada, sombra de desplazamiento y encabezado fijo, esqueleto de tabla, barras de desplazamiento y casillas con la paleta · REQ-NFR-6, REQ-NFR-9, UX §1–2 · U `fecha-campo` · T17.0
- [x] T17.2 (90) Revisión de cotización: resumen lateral fijo en la manual, tarjetas compactas con código, buscador con medida y aviso de más resultados, quitar con confirmación, total «—» sin ítems · REQ-COT-3.1, 3.2, UX §3 · E 07, 13 · T17.1
- [x] T17.3 (90) Stock: columnas que caben en 1440 px, orden por columna, filas compactas en celular, movimientos a ancho completo, ubicación y medida sin cortes, formulario de movimientos en panel lateral · REQ-STK-2.1–2.3, 8.6, REQ-NFR-6 · E 05, 20 · T17.1
- [x] T17.4 (60) PDF con las fuentes de la marca, RUT con puntos, número de página y nombre de archivo con la marca · REQ-COT-4.2, REQ-NFR-9 · U `pdf.contenido`, E 08 · —
- [x] T17.5 (60) Textos y formatos: maderas y modelos sin `capitalize`, mayúsculas importadas, US$ con coma, un solo vocabulario de origen y estado, punto final, tildes y rutas en auditoría, pagos de notas sin control · REQ-NFR-9, REQ-ADM-3.2, UX §2, §4 · U `formato.cl`, `auditoria-texto` · —
- [x] T17.6 (90) Listas: fila completa enlazada, filtros que se aplican solos, total y vuelta al inicio en la paginación, sincronizaciones sin cambios agrupadas en auditoría · REQ-COT-10.1, REQ-STK-2.2, REQ-ADM-3.2 · E 05, 14, 20 · T17.1
- [x] T17.7 (60) Estados y shell: esqueletos de tabla por ruta, código de soporte solo en errores inesperados, títulos de pestaña con el documento, atajo ⌘ en Mac, menú de usuario sin nombre cortado, 404 con la marca · UX §2 · E 02 · T17.1
- [x] T17.8 (45) Jerarquía y formularios: «Nueva cotización» del encabezado como acceso secundario, paneles que no se estiran, acciones destructivas con estilo de peligro, etiqueta «Calidad» encima del selector, materia prima sin preselección, zona de arrastre real al importar · UX §1, §4 · E 03, 05 · T17.1

**Checkpoint F17:** `npm test` completo verde, lint y build; recorrido en 1440 y 390 px de cotización manual, stock, nota de pedido y PDF. Espero tu OK.

## Fase 18 — Groq deja de ser proveedor de IA (pedida el 22-10-2026; ADR-0022)

- [x] T18.0 Decisión en documentos: ADR-0022, ADR-0009/0014/0015 anotados, SPEC (REQ-ADM-4.1, 4.3 retirado), AI, DESIGN, SECURITY, API, RUNBOOK, README, TESTING · REQ-ADM-4.x · — · —
- [x] T18.1 (60) Fuera el adaptador, el catálogo y los límites de Groq, su confirmación de retención cero y sus variables (Compose, `.env.example`, `.env.worker.example`, `npm run dev`, worker, `eval:ia`); una configuración guardada con Groq se lee como «sin proveedor» · REQ-ADM-4.1, 4.2 · I `ajustes-ia`, `compose`, `worker` · T18.0
- [x] T18.2 (30) Ajustes de IA solo con el modelo de Command Code y aviso si no hay modelo activo; E2E 17 contra un Command Code simulado que exige la clave y `x-cmd-zdr: 1` · REQ-ADM-4.2, UX §1 · E 17 · T18.1

**Checkpoint F18:** `npm test` completo verde, lint y build; en Ajustes de IA se elige un modelo de Command Code y una cotización desde texto lo usa. Antes de desplegar: si producción tenía Groq activo, elegir un modelo de Command Code en Ajustes; `GROQ_API_KEY` se puede borrar del `.env`. Espero tu OK.

## Fase 19 — Recepción automática de las notas de la tienda (aprobada el 24-10-2026; ADR-0023)

La tienda envía sola cada nota de Panguipulli por una API firmada. La nota entra pendiente al ciclo de siempre, con sus dos PDF y una orden de trabajo sin precios, y Bea no transcribe. El contrato lo comparten los dos repos (`docs/contratos/pedidos-tienda-v1.md`).

- [x] T19.0 Decisiones en documentos: ADR-0023 (D1–D5 por defecto), ADR-0003 y ADR-0008 anotados, AGENTS (canales de entrada), SPEC (REQ-COT-8.18–8.24, 8.9 enmendado, NC-16), API, SECURITY (permiso, T6, T11, §4, §6), DATA-MODEL, DESIGN §11, UX, TESTING, RUNBOOK §8, README · ADR-0023 · — · —
- [x] T19.1 (60) Migración 0023: `recepcion_tienda`, `documento_tienda` y `adjunto_tienda` (estas dos de solo inserción), `nota_pedido.revision_externa`/`reemplaza_id`/origen `tienda_api` y unicidad por revisión, `pedido_item.observacion`/`revisar`/`referencias`; permiso `pedidos.importes.ver`; usuario técnico inactivo · DATA-MODEL · I `integracion-tienda` (solo inserción), `usuarios-semilla` · T19.0
- [x] T19.2 (75) Dominio puro: firma y ventana, esquema estricto, PDF y adjuntos, líneas y medidas · REQ-COT-8.18, 8.19, 8.22 · U `integracion.*` · T19.1
- [x] T19.3 (90) `recibirMensaje` en una transacción: idempotencia, revisiones, anulaciones y `resolverRecepcion` · REQ-COT-8.20, 8.21 · I `integracion-tienda`, `integracion-tienda-flujo` · T19.2
- [x] T19.4 (60) Envoltura `integracion()`, rutas de pedidos y adjuntos, test estructural, auditoría de rechazos · REQ-COT-8.19, SECURITY T6 · I `integracion-tienda`, `estructura` · T19.3
- [x] T19.5 (75) `pedidos.importes.ver`: importes omitidos en API, lista, ficha, cliente y PDF; rutas de documentos y adjuntos · REQ-COT-8.24 · I `integracion-tienda-flujo` · T19.1
- [x] T19.6 (60) PDF «Orden de trabajo» para toda nota · REQ-COT-8.23 · U `pdf.orden-trabajo`, I `integracion-tienda-flujo` · T19.5
- [x] T19.7 (60) Ficha y lista: origen y revisión, documentos, observaciones, «Revisar», referencias, revisión pendiente con aplicar/descartar · UX · E 21 · T19.6
- [x] T19.8 (90) Pruebas de los 16 casos pedidos y E2E `21-recepcion-tienda` · TESTING §3, §5 · E 21 · T19.7
- [x] T19.9 (60) Lector de ADR-0008 para el formato «por fábrica» del 23-10-2026 (rechaza la nota de Santiago) · REQ-COT-8.6 · U lector «por fábrica» · —
- [x] T19.10 (30) `npm run integracion:enviar-prueba`, variables en Compose y `.env.example`, secreto fuera del worker y de compras · RUNBOOK §8 · I `compose` · T19.4
- [ ] T19.11 Puesta en marcha (fuera del código):
  - generar el secreto y configurarlo en ambos servidores;
  - el hostname público para la tienda;
  - la regla opcional de Cloudflare;
  - crear el perfil Producción para quien corresponda;
  - una muestra de la planilla de Bea para comparar con la orden de trabajo (ADR-0023 P1–P3) · RUNBOOK §8

- [x] T19.12 (30) Corrección en producción (24-10-2026): el build standalone no copiaba `pdf.worker.mjs` y pdfjs rechazaba todo PDF («el PDF está dañado»), tanto en la API de la tienda (422 `document_invalid`) como en la carga manual de ADR-0008. Ahora `pdf-texto.ts` importa el worker y lo entrega por `globalThis.pdfjsWorker`, y el `Dockerfile` no construye la imagen si falta · REQ-COT-8.6, 8.18 · build standalone + U lector · —

**Checkpoint F19:** `npm test` completo verde, lint y build. Recorrido: una nota firmada llega sola, aparece en «Notas de pedido» con sus dos documentos, el perfil Producción imprime la orden de trabajo sin ver importes, y una revisión sobre una nota en producción espera a una persona. Espero tu OK.

## Fase 20 — Nombre visible de la tienda (pedida el 24-10-2026; pendiente, después de pasar F19 a producción)

Las etiquetas que hoy dicen «la tienda» pasan a decir «Neltume.co». Se toma de un nombre visible configurable y no de los datos del cliente, porque esos solo se ven con `clientes.ver` (REQ-COT-9.3). No cambia el contrato, los datos ni la tienda. Lo ya guardado (motivos, observaciones, avisos, auditoría) queda tal cual.

- [ ] T20.0 Decisión en UX.md: nombre visible, alcance (textos de ADR-0008 y de la F19) y lo guardado que no se reescribe · UX · — · —
- [ ] T20.1 (90) `INTEGRACION_TIENDA_NOMBRE` (por omisión «la tienda») en Compose y `.env.example`, usado en lista, ficha, PDF, orden de trabajo, carga del PDF, avisos nuevos y textos de auditoría (unos 95 textos en unos 20 archivos) · REQ-COT-8.6, 8.18–8.24 · U `pdf.contenido`, I `integracion-tienda-flujo`, E 15, 21 · T20.0

**Checkpoint F20:** `npm test` completo verde, lint y build; con `INTEGRACION_TIENDA_NOMBRE=Neltume.co`, la lista, la ficha y los PDF dicen «Neltume.co». Espero tu OK.

## Fase 21 — Prueba de conexión con la tienda (aprobada el 25-10-2026; ADR-0024)

Un botón en Ajustes manda un PDF de prueba a la tienda y el de la tienda manda otro a la fábrica; cada lado lo ve en su pantalla. No crea pedidos ni mueve stock. El contrato lo comparten los dos repos (`docs/contratos/prueba-conexion-v1.md`) y la tienda implementa su lado en el suyo. Es independiente de la Fase 20; sus textos nuevos entran en el alcance de la F20.

- [x] T21.0 Decisiones en documentos: ADR-0024 (D1–D3 por defecto), AGENTS (canales), SPEC (REQ-ADM-5.1–5.4, NC-17), API, SECURITY (§6, T6, T12, matriz), DATA-MODEL, DESIGN §4, UX, TESTING, RUNBOOK, README, ADR-0023 anotado · ADR-0024 · — · —
- [x] T21.1 (60) Migración 0024: `prueba_conexion` y rol `neltume_enlace` con permisos mínimos (`db:setup`, `urlEnlace`, `aplicarPermisosEnlace`) · DATA-MODEL · I `defensa-bd`, `conexion-tienda` · T21.0
- [x] T21.2 (75) Dominio puro: mensaje, firma, PDF de prueba, validación del receptor y diagnóstico por código · REQ-ADM-5.1, 5.2 · U `conexion.mensaje`, `conexion.diagnostico`, `pdf.prueba-conexion` · T21.1
- [x] T21.3 (60) Ruta de recepción con `integracion()`: guardar, idempotencia, retención de 20, auditoría y rechazos · REQ-ADM-5.2, 5.3, SECURITY T6, T12 · I `conexion-tienda`, `estructura` · T21.2
- [x] T21.4 (75) Rutas de la app (solicitar y firmar, estado y lista, ver PDF) con `config.editar` · REQ-ADM-5.1, 5.3 · I `conexion-tienda` (403 y fila en `audit_log`) · T21.2
- [x] T21.5 (90) Servicio `enlace`: reenvía lo firmado solo a `ENLACE_TIENDA_URL` (plazo, sin redirecciones, respuesta acotada, `receiver` y `eventId`, vence lo viejo); Dockerfile, Compose (perfil `tienda`), `.env.example`, `dev.mts` · REQ-ADM-5.1, 5.4, SECURITY §6 · I `enlace-tienda` (tienda falsa: aceptada, 401, 404, 503, plazo, redirección, otra app), `compose` · T21.4
- [x] T21.6 (75) Pantalla «Conexión con la tienda» y su ítem de menú · UX · E 22 · T21.5
- [x] T21.7 (75) E2E `22-conexion-tienda` con una tienda falsa, y prueba cruzada en desarrollo con el repo de la tienda · TESTING §5 · E 22 · T21.6
- [ ] T21.8 Puesta en marcha (fuera del código; RUNBOOK §9):
  - en el `.env` del servidor: `ENLACE_TIENDA_URL=https://cotizador.puertasneltume.cl`, `DATABASE_URL_ENLACE` y `tienda` en `COMPOSE_PROFILES`; luego `docker compose up -d`;
  - que la tienda tenga desplegada su ruta y `cotizador.puertasneltume.cl` en su `NELTUME_HOSTS` (no está detrás de Cloudflare Access: confirmado el 25-10-2026);
  - la prueba cruzada en producción, apretando el botón en cada app (ADR-0024 P1–P3) · RUNBOOK

**Checkpoint F21:** `npm test` completo verde, lint y build. Recorrido: el botón de la fábrica deja el PDF en la pantalla de la tienda y el de la tienda lo deja en la de la fábrica; un fallo (secreto distinto, URL equivocada, servicio apagado) dice por qué; y nada de esto crea una nota ni mueve stock. Espero tu OK.

## Fase 22 — Lector tolerante de la nota de la tienda (aprobada el 25-10-2026; ADR-0025)

La tienda va a restilar sus PDF y no publica hasta que este lector esté desplegado y probado con sus PDF nuevos. Es la condición del orden de despliegue acordado con su agente. No cambia el aspecto de ningún PDF de la fábrica.

- [x] T22.0 Decisiones en documentos: ADR-0025 (parcialmente aprobado: F22), anotación en ADR-0008, SPEC (REQ-COT-8.6 ampliado), API y TESTING · ADR-0025 · — · —
- [x] T22.1 (90) Lector «por fábrica» tolerante: acepta «N.º» y «N°»; une fragmentos contiguos de una línea (el código en mono no lo parte); ignora las líneas de encabezado repetido (la que lleva «Cant.») al buscar descripción, cantidad y «Total»; tolerancia de la x de «Cant.» a 30 pt; una «Entrega comprometida» que no es fecha pasa a las observaciones como en la API (hoy se pierde sin aviso); las líneas sin «Referencia de catálogo» (pedidos especiales, «Por definir») hoy se omiten sin aviso: pasan a ítems «a pedido, revisar» como en la API o, como mínimo, a un aviso (hecho: el aviso; leerlas como «a pedido, revisar» queda pendiente de tu decisión) · REQ-COT-2.5, 8.6, 8.18 · U lector «por fábrica» y `nota-tienda-pdf` (PDF sintéticos de la tienda en `tests/fixtures/tienda/pdf`, estilo actual y nuevo, 1 y 4 páginas, sin datos reales) · T22.0
- [x] T22.2 Puesta en marcha (fuera del código): desplegada el 25-10-2026 (F22 y F23 en `origin/main`, 1c5f699; confirmado por el usuario); se avisó al agente de la tienda para que levante su condición · RUNBOOK

**Checkpoint F22:** `npm test` completo verde, lint y build; el lector lee igual las notas de la tienda del formato actual y del nuevo, también con encabezado repetido. Espero tu OK.

## Fase 23 — Estilo de documentos Neltume v1 (aprobada el 25-10-2026; ADR-0025)

Los cuatro PDF de la fábrica (cotización, nota de pedido, orden de trabajo y prueba de conexión) pasan al estándar acordado con la tienda. Independiente de la F22 en el despliegue. Una cotización o nota ya emitida se descarga con el estilo nuevo, con los mismos datos congelados. La regla de fechas de AGENTS.md se enmendó con tu aprobación (ADR-0025 D7); cada app conserva su logo, sus precios y lo que la diferencia (D9).

- [x] T23.0 Decisiones en documentos: SPEC (REQ-COT-4.2 con el encabezado y REQ nuevos del estilo), DESIGN (PDF), UX (fechas), TESTING, ADR-0004 anotado, los dos documentos compartidos revisados y copiados en `docs/contratos/`; la regla de fechas de AGENTS.md solo con tu instrucción directa · ADR-0025 · — · —
- [x] T23.1 (45) Tokens de los documentos: `estilo-documentos-tokens.json` como fuente de colores, márgenes y tamaños; el logo no cambia (el «PUERTAS NELTUME» actual, solo a la izquierda del encabezado) · ADR-0025 D2, D9 · U tokens · T23.0
- [x] T23.2 (90) `comun.tsx`: encabezado (tipo sobre número, meta en columnas), bloques de partes, tabla sin mayúsculas ni interletrado, totales, caja de observaciones, pie ≥ 7,5 pt y marcas de agua «ANULADA» y «PRUEBA» · REQ-COT-4.2 · U `pdf.contenido` · T23.1
- [x] T23.3 (75) `contenido.ts` y los cuatro renderizadores: fecha larga en el encabezado, «Por definir» en ítems «a pedido» sin precio, columnas más anchas, metadatos · REQ-COT-4.2, 8.1 · U `pdf.contenido` · T23.2
- [x] T23.4 (75) Prueba de conformidad con pdfjs sobre los cuatro PDF: fuentes, tamaño del pie, márgenes, colores, «Página N de M» y metadatos, contra los tokens · ADR-0025 D11 · U/I `pdf.conformidad` · T23.3
- [x] T23.5 Puesta en marcha (fuera del código): desplegada junto con la F22 el 25-10-2026 y avisada la tienda; queda la prueba de conexión cruzada en producción cuando la tienda publique su lado · RUNBOOK

**Checkpoint F23:** `npm test` completo verde, lint y build; los cuatro PDF se ven en el estilo nuevo y siguen en el contenido y formato chileno de siempre. Espero tu OK.

## Fase 24 — Cada app conserva sus colores (aprobada el 25-10-2026; ADR-0025 D2)

El estándar unificaba el acento en el verde de la tienda; el usuario decidió que cada app mantiene sus colores. Los PDF de la fábrica vuelven a su paleta y el resto del estilo (tipografías, márgenes, encabezado, pie) no cambia. Los dos colores que la fábrica nunca tuvo (fondo suave `#f2f3ec` y «ANULADA» `#aa1e1e`) se dejan como en el estándar.

- [x] T24.0 Decisiones en documentos: ADR-0025 D2, SPEC (REQ-COT-4.6), DESIGN §13 y TESTING; copia de los tokens por app y del estándar de la tienda (a6e205d) en `docs/contratos/` · ADR-0025 · — · —
- [x] T24.1 (45) `estilo.ts` lee `colores.fabrica`, el rótulo de la prueba de conexión usa el acento y la conformidad compara con esa paleta y rechaza cualquier color exclusivo de la tienda · REQ-COT-4.6 · U `pdf.conformidad` · T24.0
- [ ] T24.2 Puesta en marcha (fuera del código): desplegar; entregar a la tienda los cuatro PDF de muestra con su pedido de ejemplo · RUNBOOK

**Checkpoint F24:** `npm test` completo verde, lint y build; los cuatro PDF se ven con la paleta de la fábrica (acento terracota). Espero tu OK.

## Fase 25 — Documentos de la fábrica con el mismo formato de la tienda (aprobada el 25-10-2026; ADR-0025 D12)

Al comparar los documentos de las dos apps, los de la fábrica se veían mucho más simples: faltaban los dibujos de las puertas, la celda de producto, el bloque «Para fábrica» con firmas y las notas junto a los totales. El usuario pidió que la fábrica use el mismo formato y los mismos dibujos que la tienda, cada app con su logo, sus colores, sus precios y sus columnas. Los dibujos se usan en los mismos documentos que la tienda (a confirmar con ella).

- [x] T25.0 Decisiones en documentos: ADR-0025 D12, SPEC (REQ-COT-4.9 a 4.11), DESIGN §13, TESTING; la tabla, el plano y el bloque «Para fábrica» pasan a común en el estándar compartido (lo redacta la tienda y yo lo copio) · ADR-0025 · — · —
- [x] T25.1 (60) Dibujos: copia de los 35 dibujos y de `dibujos.json` de la tienda en `public/marca/dibujos`, lectura del manifiesto, esquema genérico de puerta y `dibujoDe(modelo, familia)` · REQ-COT-4.9 · U `pdf.dibujos` (cada archivo existe y mide lo que dice el manifiesto; el modelo se normaliza como en la tienda) · T25.0
- [x] T25.2 (75) Datos de cada línea: modelo, familia, ancho y alto pedidos (de la medida solicitada) y observación en cotización, nota y orden · REQ-COT-4.9, 4.10 · U `pdf.contenido`, I `cotizacion-pdf` y `pedido-pdf` · T25.1
- [x] T25.3 (90) Componentes: `Plano` (dibujo y cotas en mm), tabla común (N.º, plano o dibujo, celda de producto, Cant., importes y Listo), bloque «Para fábrica» con firmas, notas junto a los totales, encabezado solo con el logo y pie con los datos de la empresa · REQ-COT-4.10, 4.11 · U `pdf.conformidad` · T25.2
- [x] T25.4 (75) Los cuatro PDF con el formato común y su prueba de conformidad con pdfjs (planos, cotas, firmas, columnas, sin Helvetica) · REQ-COT-4.9 a 4.11 · U `pdf.conformidad` · T25.3
- [ ] T25.5 Puesta en marcha (fuera del código): desplegar; la tienda avisa si agrega un modelo nuevo (hay que copiarlo) · RUNBOOK
- [x] T25.6 (30) Pie como el de la tienda (decidido el 26-10-2026): sin filete, línea base a 6 mm del borde y la misma para los datos de la empresa y «Página n de m» (antes, 2,1 pt de diferencia); el cuerpo respeta el margen inferior de 17 mm; copia del estándar con la regla del pie · REQ-COT-4.6 · U `pdf.conformidad` (pie de una y de dos líneas) · T25.4

**Checkpoint F25:** `npm test` completo verde, lint y build; los PDF de la cotización, la nota y la orden se ven con el mismo formato que los de la tienda, con el dibujo de cada puerta y las cotas, en la paleta de la fábrica. Espero tu OK.

## Fase 26 — Feriados transparentes (pedida el 25-10-2026)

Los feriados adicionales editables solo llevaban a confusión: el usuario no debe configurar feriados. La vigencia cuenta los feriados de Chile calculados por ley; un feriado de ley puntual en día hábil (las elecciones son en domingo) se agrega en el código.

- [x] T26.1 (45) Sin pantalla, API ni tabla `feriado` (migración 0025); `feriadosDesde` puro en `feriados.ts` con `FERIADOS_UNICOS`; docs (SPEC REQ-COT-6.6 y NC-13, DESIGN, DATA-MODEL, API, UX) · REQ-COT-6.6 · U `feriados`, I `migraciones` · —

**Checkpoint F26:** `npm test` completo verde, lint y build; Administración ya no muestra Feriados y la vigencia sigue saltando los feriados legales.

## Fase 27 — La cotización muestra la medida exacta pedida (pedida el 26-10-2026; ADR-0025 D13)

La cotización imprimía el rango de la fila del catálogo («0,80 a 0,85 × 2,00 m») y la medida pedida solo se guardaba si el cliente decía «hoja» o «vano». El usuario pidió que muestre la medida exacta y que no diga «hoja» ni «vano» (la nota de pedido sí puede). La tienda ya lo resolvió igual en su app y lo escribió en el estándar compartido.

- [x] T27.1 (45) `mapear` guarda siempre la medida pedida de la puerta y la deja en la descripción, en metros («0,82 × 2,00 m»); `lib/medida.ts` con `lineaDeMedida` (la línea «Medida solicitada» solo si el título no la dice; el tipo, solo en la nota y la orden) · REQ-COT-2.12, REQ-COT-4.12 · U `mapear`, `lib.medida`, I `cotizacion-manual` · —
- [x] T27.2 (45) La cotización, la nota y la orden en PDF y las pantallas de cotización y pedido usan `lineaDeMedida`; el estándar compartido con la regla «Medida pedida» · REQ-COT-4.12 · U `pdf.contenido`, `pdf.conformidad` · T27.1
- [ ] T27.3 Puesta en marcha (fuera del código): desplegar; las cotizaciones aprobadas antes no cambian (su medida exacta no se guardó) · RUNBOOK

**Checkpoint F27:** `npm test` completo verde, lint y build; la cotización de una puerta de 0,82 × 2,00 m dice «0,82 × 2,00 m» y no «0,80 a 0,85», sin «hoja» ni «vano»; la nota y la orden lo conservan. Espero tu OK.

## Fase 28 — Sin dibujos del catálogo; imágenes de referencia por ítem (pedida el 26-10-2026; ADR-0025 D14, propuesta)

El usuario pidió quitar los dibujos automáticos del catálogo y mostrar en los documentos las imágenes que el cliente adjunta a cada ítem. La tienda redacta la regla en el estándar compartido (§5 «Sin dibujos del catálogo» y la sección «Imágenes de referencia»; el grupo `plano` sale de los tokens) y la fábrica la copia con su sha256. Los 35 PNG y `dibujos.json` no se borran.

- [x] T28.0 Decisiones en documentos: ADR-0025 D14, SPEC (REQ-COT-4.9 y 4.10 retirados, 4.13, 4.14 y 8.6), DESIGN §13, TESTING; copia del estándar y los tokens de la tienda (sha256 7eeb427c… y 44f608ec…, la versión con las imágenes en las observaciones; tokens `imagenesReferencia` en lugar de `plano`) · ADR-0025 · — · —
- [x] T28.1 (45) Sin dibujos: la tabla, la cotización, la nota y la orden sin columna «Plano», miniatura, cotas ni esquema genérico; la celda de producto sin sangría; `estilo.ts` sin el grupo `plano`; `plano.tsx` y el uso de `dibujos.ts` fuera (los archivos de `public/marca/dibujos` quedan) · REQ-COT-4.13 · U `pdf.conformidad` (ninguna imagen de dibujo en los cuatro PDF) · T28.0
- [x] T28.2 (60) `referencias.ts`: carga las imágenes de cada ítem desde `adjunto_tienda`, las reduce con `sharp` (dependencia directa) a 1000 px en JPEG 80, convierte WEBP y omite y nombra la ilegible; los PDF adjuntos se nombran en la celda · REQ-COT-4.14 · U `pdf.referencias` · T28.0
- [x] T28.3 (60) Imágenes en las observaciones de «Para fábrica» de la nota y la orden: grupos por ítem en el orden de la tabla con «Ítem n · producto» (gris, 7,3 pt), hasta 40 × 58 mm, 2 mm de separación, el grupo con `wrap={false}` y el recuadro que sigue en otra página; sin imágenes, sin grupo · REQ-COT-4.14 · U `pdf.conformidad` (1 foto, varias fotos en varias páginas, sin fotos), I `integracion-tienda-flujo` (orden con la foto de un ítem de catálogo) · T28.1, T28.2
- [x] T28.4 (30) Lector: rechaza con un error claro un PDF de más de 50 páginas en vez de leer las 20 primeras; fixtures con los PDF de muestra de la tienda (nota sin fotos, con 1 foto y con varias en varias páginas, y su orden) · REQ-COT-8.6 · U lector «por fábrica» · T28.0
- [x] T28.6 (30) Corrección encontrada en la fase: un PDF sin comas en Instrument Sans 400 dejaba la coma sin carácter en el caché de fontkit y en los PDF siguientes se copiaba como «$» o «)» (se veía bien); `prepararFuentes` crea antes todos los glifos con su código y `renderizarPdf` la llama siempre · REQ-COT-4.6 · U `pdf.fuentes` · T28.1
- [x] T28.7 (45) Tras la auditoría de la tienda (27-10-2026, aprobado por el usuario): el lector «por fábrica» toma la descripción desde el borde superior de la fila (la observación de 3+ líneas la dejaba a más de 20 pt de la cantidad), con la muestra 577 como regresión; `widthMm` también en marcos y molduras especiales («sección × ancho × largo mm» si falta `requested`); presupuesto de 4 MiB para las imágenes de un documento (`reducirAlPresupuesto`) y copia del estándar y los tokens (sha256 fd46e68a… y 7316714a…) · REQ-COT-4.14, REQ-COT-8.6 · U lector «por fábrica», `integracion.lineas`, `pdf.referencias` · T28.2, T28.4
- [x] T28.8 (30) El lector «por fábrica» ancla cada ítem por el código solo en gris (estándar §8.9, sha256 4cee3615…) y sigue leyendo la «Referencia de catálogo» de las notas anteriores; el formato se reconoce por «Precio fábrica» · REQ-COT-8.6 · U lector «por fábrica» (muestra 577 con el código solo) · T28.7
- [ ] T28.5 Puesta en marcha (fuera del código): desplegar la fábrica antes o junto con la tienda; las notas ya importadas se reimprimen sin dibujos y con sus fotos · RUNBOOK

**Checkpoint F28:** `npm test` completo verde, lint y build; ningún PDF lleva dibujos ni cotas; la nota y la orden de un pedido de la tienda con fotos las muestran en «Observaciones», agrupadas por ítem, y las notas de muestra de la tienda se leen igual que antes. Espero tu OK.

## Fase 29 — Raya en vez del número de fila en la nota y la orden (pedida el 26-11-2026; ADR-0026)

La tienda quitó el número de fila de su nota y su orden porque los maestros lo leían como la cantidad de puertas (18-11-2026). El usuario aprobó que la nota de pedido y la orden de trabajo de la fábrica hagan lo mismo (alcance: las dos; marcador: raya «–»). La cotización y la prueba de conexión siguen numerando.

- [x] T29.0 Decisiones en documentos: ADR-0026 (aceptado), SPEC (REQ-COT-4.14 ampliado y REQ-COT-4.15), DESIGN §13 · REQ-COT-4.14, 4.15 · — · —
- [x] T29.1 (30) `TablaItems` con `sinNumero` (encabezado vacío y «–» por fila, mismo ancho) en la nota y la orden; el rótulo de las imágenes de referencia, solo el nombre del producto · REQ-COT-4.14, 4.15 · U `conformidad.test.ts` (raya por fila, sin «N.º», gris, misma x de «Producto» que la cotización; rótulos de 7,3 pt en el orden de los ítems con fotos), `contenido.test.ts`; I `integracion-tienda-flujo.test.ts` (sin «Ítem n ·»: el nombre sale dos veces con imágenes y una sin ellas) · —
- [ ] T29.2 Estándar compartido (con el cotizador, después de su rama `fix/nota-descuento-ancla-8`): reemplazar la frase «La fábrica decide si hace lo mismo…» y las del rótulo de imágenes por la regla común, en los dos repositorios, byte a byte · RUNBOOK n/a

**Checkpoint F29:** `npm test` completo verde, lint y build; la nota y la orden de la fábrica no numeran sus filas y la cotización sí; las filas con fotos llevan el nombre del producto como rótulo. Una orden o nota ya emitida que se descargue después sale sin número de fila (los PDF se generan al descargar, ADR-0004). Espero tu OK.
