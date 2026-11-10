# RUNBOOK.md — Operación

Pasos para levantar y operar el sistema. Nunca escribas secretos en este archivo ni en el repositorio: las claves de IA van en `.env.worker.local` durante desarrollo y en `.env` de producción, ambos ignorados por git.

## 1. Desarrollo local (sin Docker)

Requisitos: Node 24 (`.nvmrc`) y PostgreSQL local (Postgres.app en `localhost:5432`).

1. `npm install`
2. `cp .env.example .env.local` y completa la configuración de BD:
   - `DATABASE_ADMIN_URL`: superusuario local (Postgres.app: `postgres://<tu-usuario>@localhost:5432/postgres`).
   - `DATABASE_URL_OWNER`: `postgres://neltume_owner:<clave>@localhost:5432/neltume_dev`.
   - `DATABASE_URL`: `postgres://neltume_app:<clave>@localhost:5432/neltume_dev`.
   - Claves aleatorias: `openssl rand -hex 18`.
3. `cp .env.worker.example .env.worker.local` y pega `CMD_API_KEY`, la API key de Command Code. No la pongas en `.env.local`; el worker y `eval:ia` leen `.env.worker.local`.
4. `npm run db:setup`: crea los roles (dueño, app, `neltume_worker`, el rol con permisos mínimos del worker de IA, ADR-0017, `neltume_compras`, el del servicio de compras desde Chipax, ADR-0021, y `neltume_enlace`, el del servicio de enlace con la tienda, ADR-0024) y las bases `neltume_dev`, `neltume_test` y `neltume_e2e`. Es idempotente; vuelve a correrlo si actualizas desde una versión sin el rol del worker. En desarrollo la clave del worker se deriva de `DATABASE_URL` si no defines `DATABASE_URL_WORKER`.
5. `npm run crear-admin`: primer usuario. La contraseña se pide por consola.
6. `npm run dev`: migra la BD y levanta la app en `http://localhost:3000`, el worker y el servicio de enlace con la tienda (§9). El worker carga las claves y actualiza los catálogos. Si agregas o cambias claves en `.env.worker.local` después de iniciarlo, reinicia `npm run dev` para que el worker las vuelva a cargar.
7. En **Ajustes de IA**, elige el modelo de Command Code.
8. `npm run eval:ia`: en la terminal, elige el número del modelo en la tabla del catálogo de Command Code, ordenada por costo estimado por llamada (4.000 tokens de entrada y 400 de salida, menor primero), con tarifas y estimación. Usa la clave de `.env.worker.local` y no cambia el modelo activo. También acepta `--modelo <id>` y `--ids 1,17,34` para un diagnóstico breve; el informe guarda los hashes de prompt, casos y pipeline y no sobrescribe otro. Usa casos sintéticos; el worker debe haber actualizado el catálogo. Llama al servicio real y puede consumir cuota.

Pruebas: `npm test` (lint → typecheck → unit → integración → E2E). Siempre se corre completo. Recrea `neltume_test` y `neltume_e2e` y usa el Chrome instalado.

## 2. Producción (Docker Compose)

1. En el servidor: `cp .env.example .env` y completa las variables de BD y despliegue, además de `CMD_API_KEY`. Compose entrega esa clave solo a `worker`. Si el `.env` trae `GROQ_API_KEY` de una versión anterior, se puede borrar: Groq se retiró (ADR-0022) y, si estaba activo, hay que elegir un modelo de Command Code en Ajustes. `DATABASE_URL_OWNER`, `DATABASE_URL` y `DATABASE_URL_WORKER` (usuario `neltume_worker`, clave propia; ADR-0017) apuntan a `@db:5432/neltume`.
2. `docker compose up -d --build`. El servicio `migrar` crea los roles y la base, aplica las migraciones y termina; luego arranca `app`.
3. Primer usuario: `docker compose run --rm -it migrar npx tsx scripts/crear-admin.mts`.
   - Lista de precios (si no se sube desde Precios → Importar): `docker compose run --rm -T -v /ruta/cotizador.xlsx:/tmp/cotizador.xlsx:ro migrar npx tsx scripts/importar-excel.mts /tmp/cotizador.xlsx`. Idempotente; audita a nombre del primer administrador y no imprime costos ni precios. Va **antes** de cargar el inventario: sin catálogo, toda puerta quedaría fuera de catálogo.
   - BOM reales (idempotente; se repite cuando cambian los usos declarados: en las puertas solo fija esos usos en una versión nueva y conserva lo demás): `docker compose run --rm migrar npx tsx scripts/cargar-bom-real.mts`. En desarrollo: `npx tsx --env-file-if-exists=.env.local scripts/cargar-bom-real.mts` (ADR-0012).
   - Inventario de la fábrica (una vez, al pasar de la planilla a la app; ADR-0018): primero `--simular` y revisar el informe con la fábrica, después sin él. El Excel no va en la imagen: se monta solo para esa corrida, `docker compose run --rm -v /ruta/INVENTARIO.xlsx:/tmp/inventario.xlsx:ro migrar npx tsx scripts/cargar-inventario.mts /tmp/inventario.xlsx --simular`. En desarrollo: `npm run cargar-inventario -- datos/INVENTARIO.xlsx --simular`. Es idempotente (no repite puertas ni historial); se detiene si ya hay puertas en stock que no vienen de la planilla, salvo `--agregar`. Las filas sin código propio solo entran en la primera carga. Desde ese día la planilla deja de usarse.
4. Prueba de conexión con la tienda: `COMPOSE_PROFILES=ia,chipax,tienda` y, en el `.env`, `DATABASE_URL_ENLACE` y `ENLACE_TIENDA_URL` (§9).
5. Cotizador con IA: `docker compose --profile ia up -d worker` (o `COMPOSE_PROFILES=ia` en `.env`, que usa `npm run deploy`). Los cambios de proveedor/modelo en Ajustes rigen desde el siguiente trabajo; al rotar API keys, reinicia el worker.
6. Verifica la exposición:
   - `docker compose ps` no debe mostrar puertos publicados.
   - En el host, `ss -tlnp` no debe mostrar 5432 ni 3000 en `0.0.0.0`.

Despliegue desde el equipo de desarrollo: `npm run deploy` (`scripts/deploy.sh`). **El `.env` de producción es el del servidor** (`/server/crm_fabrica_puertas/.env`): se edita ahí y el deploy **nunca lo sobrescribe** (24-10-2026). El script verifica que exista y que su `DATABASE_URL` y `DATABASE_URL_WORKER` apunten a `@db:5432`, y avisa si queda un `.env` en la raíz del repo (dentro del repo, `next dev` lo cargaría y `next build` lo copiaría a `.next/standalone`, auditoría H-15). Solo en la primera instalación, si el servidor aún no tiene `.env`, sube una vez la copia local de `~/.config/neltume/produccion.env` (u otra ruta con `DEPLOY_ENV_FILE`), con permisos 600. Requiere SSH al host `server` (alias de `~/.ssh/config`; otro con `DEPLOY_HOST`) y `rsync` en ambos extremos. Sube por rsync lo que versiona git a `/server/crm_fabrica_puertas`, borra allí el código obsoleto (conserva `.env`, `respaldos-externos/` y `datos/`) y ejecuta `docker compose up -d --build --remove-orphans`. Otro destino: `DEPLOY_HOST=… DEPLOY_DIR=… npm run deploy`. Un cambio en el `.env` se aplica con `docker compose up -d` en el servidor (o con el siguiente deploy). El primer usuario y los BOM reales (paso 3) siguen siendo manuales.

Acceso administrativo a la BD, solo desde el host: `docker compose -f docker-compose.yml -f docker-compose.admin.yml up -d db`. Expone `127.0.0.1:5432`. Ciérralo al terminar.

## 3. Cloudflare Tunnel (sin Access, ADR-0010)

1. Cloudflare Zero Trust → Networks → Tunnels → crear un túnel de tipo *cloudflared*. Copia el token a `TUNNEL_TOKEN` en `.env`.
2. En el túnel, agrega un *Public hostname*. Por ejemplo, `fabrica.<dominio>` → servicio `http://app:3000` (sin proxy intermedio, ADR-0011). Es la única ruta de entrada.
3. No se usa Cloudflare Access: la webapp queda pública y su login es la barrera. **Obligatorio** antes de abrir el acceso: en el dominio, Security → WAF → *Rate limiting rules*, una regla para `POST /api/v1/sesion` (por ejemplo, 20 peticiones por minuto por IP → bloquear 10 min) y otra para `/api/v1/*` sin la cookie `neltume_sesion` (por ejemplo, 120 por minuto por IP). Complementan el bloqueo propio del login y la auditoría agregada de denegaciones anónimas (SECURITY T7, ADR-0016).
4. Comprueba desde fuera de la red:
   - `https://fabrica.<dominio>` muestra el login de la app.
   - `curl -s https://fabrica.<dominio>/api/v1/salud` responde `{"estado":"ok"}` y nada más.
   - `curl -s -o /dev/null -w "%{http_code}" https://fabrica.<dominio>/api/v1/cotizaciones` responde `401` (sin sesión no hay datos).
   - Ningún puerto del host está abierto hacia internet (§2).

## 4. Salud, logs y respaldos

- Salud: `GET /api/v1/salud` responde `ok`, o `degradado` (503) si la BD no responde. Lo usan los healthchecks.
- Logs: JSON en stdout (`docker compose logs app`), con datos sensibles redactados. Cada error lleva su `correlacion_id`, que también se ve en pantalla y en `audit_log`.
- Respaldos: el servicio `backup` hace `pg_dump` diario a las 02:00 en el volumen `backups` (30 días) y lo copia a `BACKUP_DESTINO_EXTERNO`, verificando el checksum. `backups/ultimo-ok` guarda la fecha del último respaldo completo.
  - Respaldo manual (antes de un cambio riesgoso): `docker compose exec backup sh /backup.sh --una-vez`.
  - Revisar: `docker compose ps` muestra `backup` como *healthy*; queda *unhealthy* si no hubo un respaldo verificado en 26 h (el volcado se valida con `pg_restore --list`; un respaldo fallido no poda los anteriores ni actualiza `ultimo-ok`). `docker compose logs backup` no debe tener líneas `"nivel":"error"` (por ejemplo, destino externo sin montar).
- Prueba de restauración (mensual; meta < 2 h, pérdida máxima 24 h, REQ-NFR-4): `docker compose exec backup sh /restaurar-prueba.sh` restaura el último respaldo en una BD temporal, verifica checksum y conteos, informa el tiempo y la borra. Para probar la copia externa: `sh /restaurar-prueba.sh /externo/<archivo>.dump`. Anota fecha y resultado en el registro de abajo.
- Restaurar de verdad (desastre): detener `app` y `worker`; `docker compose exec backup pg_restore --clean --if-exists --no-owner --role=<usuario de DATABASE_URL_OWNER> -d neltume /backups/<archivo>.dump` (así las tablas siguen siendo del owner y las migraciones futuras funcionan); volver a correr `migrar` (reaplica permisos) y levantar todo.
- En desarrollo, con Postgres.app: exporta `PGHOST`, `PGUSER`, `PGPASSWORD` del superusuario, `PGDATABASE=neltume_dev`, `BACKUP_DIR` y `BACKUP_EXTERNO_DIR`, y corre los mismos scripts con `sh scripts/…`.

| Fecha | Respaldo | Resultado | Tiempo |
|---|---|---|---|
| 06-10-2026 | Local (dev, Postgres 18) con copia externa simulada | Checksum y conteos OK; copia alterada rechazada | < 1 s |

## 5. Incidentes frecuentes

| Síntoma | Causa probable | Acción |
|---|---|---|
| `npm run dev` dice "No se pudo migrar" | PostgreSQL apagado o falta `db:setup` | Abre Postgres.app y ejecuta `npm run db:setup` |
| Login responde "Demasiados intentos" | 5 fallos en 15 min (por correo o IP) | Esperar 15 min; queda auditado |
| La app no arranca en producción | `migrar` falló | `docker compose logs migrar` |
| Un usuario quedó sin acceso | Desactivado o rol sin permisos | Otro administrador lo reactiva en Usuarios y permisos |
| «Falta el abono» o «Falta pagar el saldo» bloquea producir o despachar | La nota exige pago (ADR-0020) | Registrar el pago en la ficha, o la excepción con motivo; el % de abono es el parámetro `abono_pct` (50): `UPDATE parametro SET valor = '40' WHERE clave = 'abono_pct'` |
| Un pago se registró mal | Los pagos no se editan ni se borran | «Revertir» con motivo en la ficha y registrar el correcto |

**Actualizaciones** (la app está expuesta sin Access): revisar mensualmente `npm audit --omit=dev` y los avisos de seguridad de Next.js; aplicar los parches de seguridad sin esperar al ciclo mensual. Al revisar un aviso, importa si el paquete va a producción y si el código vulnerable es alcanzable (p. ej., `uuid` dentro de `exceljs` no recibe `buf`); no apliques el «fix» que propone `npm audit` cuando es un downgrade mayor. En el mismo ciclo, renueva los digests de las imágenes de `docker-compose.yml` y la base del `Dockerfile` (`docker buildx imagetools inspect <imagen>`).

## 6. Demo: preparación y guion (T1.43)

**Preparar** (una vez, en el entorno de demo; idempotente):
1. `npm run crear-admin` si la base está vacía.
2. `npm run demo:preparar`: migra, importa `datos/Cotizador Puertas Neltume.Co-rev-4E.xlsx` (lista v1), crea 3 clientes ficticios, materias primas y BOM de ejemplo (NEL, MOL, ANC, marcados *demo*), recepciones y stock inicial: 2 NEL-R-4-B, 4 LIC-L-4-B, 6 ANC-O-3-A y 1 MOL-L-4-B. No imprime precios ni costos.
3. Ajustes de IA: activa el proveedor elegido; para pruebas deterministas sin un proveedor activo, usa `LLM_PROVEEDOR=doble` (reconoce los textos de `tests/fixtures/ia-respuestas.json`).
4. `npm run dev` y abre `http://localhost:3000`.

**Guion** (unos 20 minutos; cada paso cita lo que demuestra):

| # | Pantalla | Acción | Qué mostrar |
|---|---|---|---|
| 1 | Login → Panel | Ingresar | Borradores, alertas bajo mínimo y pedidos con faltante (UX §1) |
| 2 | Ajustes de IA | Elegir el modelo de Command Code; la clave está en el entorno del worker | Catálogo y tarifas tienen fecha (REQ-ADM-4.x) |
| 3 | Precios | Ver la lista v1 y el informe de importación; fijar recargos por tipo | 29 filas rechazadas con motivo; cada cambio crea una versión nueva (REQ-COT-1.x) |
| 4 | Stock → NEL-R-4-B | Ver existencia 2; registrar un ajuste sin motivo y luego con motivo | Movimientos inmutables; el ajuste exige motivo (REQ-STK-5) |
| 5 | Materias primas → Producción | Recepción de cola; orden de 2 MOL-L-4-B y cerrarla | Consume insumos según el BOM *demo* y suma puertas (REQ-MP-2–4) |
| 6 | Cotizaciones → Desde texto | Cliente: Constructora Los Alerces. Texto: «Necesito cotizar 3 puertas Neltume en raulí de 90x210, 2 de roble con chapa y 2 Toltén raulí de 87x215» | Aviso «disponible 2 · faltan 1», roble *por confirmar*, Toltén *a pedido*; «Ver lo que recibió la IA» (REQ-COT-2) |
| 7 | Revisión | Quitar el roble; en Toltén «Usar referencia» y «Fijar precio» | Nada se completa en silencio; el precio a pedido lo fija una persona (REQ-COT-2.5, 3) |
| 8 | Revisión | Aprobar y descargar el PDF | Precios congelados, vigencia de 10 días hábiles, «flete aparte» (REQ-COT-4, 6) |
| 9 | Convertir en pedido | Transporte: «Camión propio»; confirmar; PDF de la nota | Reserva 2, faltante 1 visible; stock disponible 0 (REQ-STK-7, REQ-COT-8) |
| 10 | Cotizar a mano | 1 LIC-L-4-B para Ferretería Puyehue | Mismo cálculo que con IA (REQ-COT-5) |
| 11 | Precios | Editar el precio de NEL-R-4-B | La cotización aprobada no cambia; un borrador ofrece «Recalcular» (REQ-COT-6.2, 6.3) |
| 12 | Auditoría | Filtrar por actor y por resultado | Quién hizo qué y cuándo, con antes/después (REQ-ADM-3) |

Si la IA no responde, el borrador queda en «IA no disponible» con el texto guardado y el botón «Cotizar a mano» (REQ-COT-2.7). Con el doble determinista, el texto «simular IA caída» lo provoca.

## 7. Compras desde Chipax (ADR-0021)

Las facturas de compra de los proveedores habilitados suben el stock de materias primas. El servicio `compras` es el único que tiene las credenciales de Chipax y se conecta con el rol `neltume_compras`, que solo puede registrar recepciones de materias primas.

**Credenciales:** en Chipax, con la cuenta de la empresa, ir a Ajustes → Credenciales API (`app.chipax.com/secret_keys`) y copiar `app_id` y `secret_key`. Nunca van en el repositorio, en `.env.local` ni en la app.

**Desarrollo:**
1. `npm run db:setup` (una vez): crea el rol `neltume_compras`.
2. `cp .env.compras.example .env.compras.local` y completa `CHIPAX_APP_ID` y `CHIPAX_SECRET_KEY`.
3. `npm run compras:probar [días]`: valida las credenciales y que se pueden leer facturas y su XML. Solo imprime conteos (facturas por tipo, líneas de detalle), nunca RUT, montos ni el token.
4. `npm run dev`: con `.env.compras.local` presente, también arranca el servicio (`npm run compras` lo arranca solo).

**Producción:**
1. En el `.env` del servidor, completa:
   - `DATABASE_URL_COMPRAS` (`postgres://neltume_compras:<clave>@db:5432/neltume`, obligatoria en Compose);
   - `CHIPAX_APP_ID` y `CHIPAX_SECRET_KEY`;
   - `chipax` en `COMPOSE_PROFILES` (por ejemplo, `ia,chipax`).
2. `docker compose up -d` (el servicio `migrar` crea el rol y sus permisos) y revisa `docker compose logs compras`.

**Operación** (Materias primas → Compras (Chipax)):
- **Proveedores:** habilita por RUT a cada uno (la lista está en ADR-0021). Para encontrar el RUT, `npm run compras:proveedores -- "Ferretería Jaramillo" …` lo busca entre los emisores de las facturas de Chipax del último año (`--dias N` cambia la ventana); solo lee. Para habilitar varios por consola: `npx tsx --env-file-if-exists=.env.local scripts/habilitar-proveedores.mts "RUT=Nombre" …` (en producción, `docker compose run --rm -T migrar npx tsx scripts/habilitar-proveedores.mts …`); audita a nombre del primer administrador o de `--usuario correo`, y salta los ya habilitados. Solo se leen sus facturas emitidas desde ese día; lo anterior se recibió a mano.
- **Primeras facturas:** cada ítem nuevo queda «por asociar». Elige la materia prima y el factor («Asociar y recibir»), o «No es materia prima». Desde ahí, ese ítem entra solo.
- **Por revisar:** notas de crédito, una unidad distinta a la asociada o una materia prima inactiva. Si cambia el stock, se corrige con un ajuste con motivo.

**Diagnóstico:**

| Síntoma | Causa probable | Acción |
|---|---|---|
| «Sincronizar ahora» sigue pendiente varios minutos | El servicio `compras` no corre | `docker compose ps compras` y `docker compose logs compras`; revisa el perfil `chipax` |
| «Chipax rechazó las credenciales» | `app_id` o `secret_key` mal copiados o revocados | Generarlas de nuevo en Chipax y reiniciar `compras` |
| Facturas «XML pendiente» | Chipax aún no tiene el XML de esa factura (responde `xml_not_available`) | Normal por unos días: se reintenta en cada corrida. Si dura semanas, revisar en Chipax la sincronización de documentos recibidos (el 14-10-2026 las facturas de jul–sep 2026 no tenían XML) |
| Factura con aviso «Rechazada en Chipax después de recibirla» | El proveedor o el SII la rechazó | Revisar y, si no llegó el insumo, ajuste con motivo |

**Parámetros:**
- El intervalo de 30 min y la ventana de 45 días están en `parametro`. Por ejemplo: `UPDATE parametro SET valor = '15' WHERE clave = 'chipax_intervalo_min'`.
- Chipax permite un GET con filtros cada 5 s; el servicio espera entre páginas y respeta `Retry-After`.

## 8. Recepción automática de las notas de la tienda (ADR-0023)

La tienda envía sola cada nota de pedido de Panguipulli a `POST /api/integrations/neltume/orders`, firmada con un secreto que comparten solo las dos apps. El contrato está en el repo de la tienda (`docs/integracion-fabrica.md`) y lo propio de la fábrica, en `docs/contratos/pedidos-tienda-v1.md`.

**Configurar (una vez):**
1. Genera el secreto: `openssl rand -base64 32`.
2. En la fábrica, en `/server/crm_fabrica_puertas/.env` (en desarrollo, en `.env.local`):
   - `INTEGRACION_TIENDA_SECRETO`: el secreto;
   - `INTEGRACION_TIENDA_CLIENTE_RUT`: el RUT del cliente de tipo tienda;
   - `INTEGRACION_TIENDA_FABRICA`: `PANGUIPULLI`.

   Luego `docker compose up -d`.
3. En la tienda: `NELTUME_FABRICA_PANGUIPULLI_URL` (el origen público de la fábrica, sin ruta) y `NELTUME_FABRICA_PANGUIPULLI_SECRETO` (el mismo secreto).
4. Prueba en desarrollo, sin la tienda: `npm run integracion:enviar-prueba` (solo hacia `http://localhost…`). Crea la nota de prueba N.º 9001 con datos inventados. Con la tienda: las dos apps usan el puerto 3000 en `npm run dev`, así que la tienda se levanta en el 3001 y su `NELTUME_FABRICA_PANGUIPULLI_URL` apunta a `http://localhost:3000`.
5. Opcional, recomendado: una regla de Cloudflare (WAF) que solo deje llegar a `/api/integrations/*` desde la IP de salida del servidor de la tienda.

**Rotar el secreto:**
1. Pon el actual en `INTEGRACION_TIENDA_SECRETO_ANTERIOR` y el nuevo en `INTEGRACION_TIENDA_SECRETO`, y reinicia la app.
2. Cambia el secreto en la tienda.
3. Cuando su bandeja quede al día, vacía `INTEGRACION_TIENDA_SECRETO_ANTERIOR` y reinicia.

**Diagnóstico:**

| Síntoma | Causa probable | Acción |
|---|---|---|
| La tienda recibe 503 `not_configured` | Falta el secreto, el RUT no es de un cliente tienda o no hay lista vigente | Revisar el `.env` y Clientes; la tienda reintenta sola |
| La tienda recibe 401 `invalid_signature` | Secretos distintos, reloj desfasado más de 5 min o cuerpo modificado en el camino | Comparar secretos; `timedatectl` en ambos servidores; en la fábrica, `docker compose logs app` muestra el motivo (`fuera_de_plazo`, `firma_invalida`) |
| Una nota no aparece | La tienda la rechazó por un 4xx o aún reintenta | En la tienda, `npm run integracion`; en la fábrica, Auditoría con recurso «API de la tienda» |
| «La tienda envió la revisión N» en una ficha | La nota ya estaba en curso | Una persona la aplica (cancela y crea la nueva) o la descarta, con motivo |
| Documento de producción «retenido» | Su texto trae montos en pesos | Imprimir la orden de trabajo de la fábrica; avisar a la tienda |

## 9. Prueba de conexión con la tienda (ADR-0024)

En **Configuración → Conexión con la tienda** (solo con `config.editar`), «Enviar PDF de prueba a la tienda» comprueba la conexión sin crear un pedido. La tienda tiene el mismo botón en sus Ajustes y el PDF de cada lado aparece en la lista del otro. El contrato, igual en los dos sentidos, está en `docs/contratos/prueba-conexion-v1.md`.

**Cómo funciona:** la app firma el PDF con `INTEGRACION_TIENDA_SECRETO` (el mismo de §8) y el servicio `enlace` lo envía a la tienda, porque la app no sale a internet. La tienda se lo manda de vuelta a la app por la ruta firmada `POST /api/integrations/neltume/connection-tests`, que ya está cubierta por la regla opcional de Cloudflare de §8.

**Configurar (producción, una vez):**
1. Si no lo hiciste en §8, el secreto: es el mismo que ya comparten las dos apps (`INTEGRACION_TIENDA_SECRETO` aquí y `NELTUME_FABRICA_PANGUIPULLI_SECRETO` en la tienda). No hay otro.
2. En `/server/crm_fabrica_puertas/.env`:
   - `ENLACE_TIENDA_URL=https://cotizador.puertasneltume.cl`: el origen de la tienda, sin ruta. Solo https;
   - `DATABASE_URL_ENLACE=postgres://neltume_enlace:<clave>@db:5432/neltume`, con una clave aleatoria (`openssl rand -hex 18`);
   - `tienda` en `COMPOSE_PROFILES` (por ejemplo, `ia,chipax,tienda`).
3. `docker compose up -d` (`migrar` crea el rol `neltume_enlace` con sus permisos) y revisa `docker compose logs enlace`: debe decir «servicio de enlace con la tienda iniciado» y el host de destino.
4. La tienda debe tener el hostname de la fábrica configurado y su ruta `connection-tests` desplegada. Su hostname (`cotizador.puertasneltume.cl`) debe figurar en su `NELTUME_HOSTS`; si no, responde 403.
5. Prueba: aprieta el botón en la fábrica y luego en la tienda. En cada pantalla debe aparecer el PDF del otro lado con el mismo código de 8 caracteres.

**Desarrollo (sin Docker):**
- `npm run db:setup` (una vez) crea el rol `neltume_enlace`. `npm run dev` levanta el servicio de enlace junto con la app.
- Su destino va en `.env.enlace.local` (copia `.env.enlace.example`): con la tienda en el puerto 3001, `ENLACE_TIENDA_URL=http://127.0.0.1:3001` (con `127.0.0.1` y no `localhost`: el `next dev` de la tienda escucha solo en IPv4). Sin él, las pruebas quedan «sin configurar».
- En la tienda, `NELTUME_FABRICA_PANGUIPULLI_URL=http://127.0.0.1:3000` y el mismo secreto que `INTEGRACION_TIENDA_SECRETO`.
- Un secreto desechable para probar entre dos equipos: pásalo por variables de entorno al arrancar cada app, sin escribirlo en archivos.

**Diagnóstico:** el texto sale en la propia pantalla (contrato §6). Qué mirar en cada caso:

| La pantalla dice | Causa probable | Acción |
|---|---|---|
| «Falta INTEGRACION_TIENDA_SECRETO en la app» (botón deshabilitado) | La app no tiene el secreto | Completarlo en el `.env` y reiniciar la app |
| «El servicio de enlace no responde» (la prueba sigue pendiente) | `enlace` no corre, o no puede conectarse a la BD | `docker compose ps enlace`, `docker compose logs enlace`; revisa el perfil `tienda` y `DATABASE_URL_ENLACE` |
| «Falta configurar ENLACE_TIENDA_URL en el servicio de enlace» o «debe ser https» | La URL falta, es http o trae ruta | Corregir `ENLACE_TIENDA_URL` (solo el origen) y reiniciar `enlace` |
| «No se pudo conectar con la tienda: no se encontró el servidor (DNS)» o «conexión rechazada» | El hostname no resuelve o la tienda está caída | Revisar la URL y que la tienda esté arriba |
| «sin respuesta en N ms» | La tienda no contestó en 15 s | Revisar la tienda y su túnel |
| «La tienda rechazó la firma» | Secretos distintos, o relojes desfasados más de 5 min | Comparar el secreto de las dos apps; `timedatectl` en ambos servidores |
| «La tienda rechazó el acceso (403)» | Su `NELTUME_HOSTS` no incluye el hostname, o hay un filtro de Cloudflare | Agregar el hostname a `NELTUME_HOSTS` de la tienda |
| «aún no tiene esta ruta» | La tienda no tiene desplegada la ruta de prueba | Desplegar la tienda |
| «redirección inesperada (¿Cloudflare Access?)» | Algo redirige la llamada (un login de Cloudflare Access, un cambio a otro dominio) | La tienda no está detrás de Access (confirmado el 25-10-2026): revisar la URL y el túnel |
| «Respondió otra aplicación» | La URL apunta a otra app | Corregir `ENLACE_TIENDA_URL` |
| «Aviso: el reloj de la tienda difiere N s» | Los relojes están desfasados (la firma solo vale ±300 s) | Sincronizar la hora de los servidores |

Una prueba recibida de la tienda no aparece: en la tienda, su pantalla dice por qué (el diagnóstico es el mismo); en la fábrica, **Auditoría** muestra los rechazos con el recurso «API de la tienda».
