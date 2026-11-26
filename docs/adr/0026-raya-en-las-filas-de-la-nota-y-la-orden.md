# ADR-0026 — Raya en vez del número de fila en la nota de pedido y la orden de trabajo de la fábrica

**Estado:** aceptado (26-11-2026). El usuario aprobó el alcance (nota de pedido y orden de trabajo) y el marcador (raya «–»). Implementado en la Fase 29; falta sincronizar el estándar compartido con la tienda (T29.2). · **Refs:** ADR-0025 (estilo común v1, §5 del estándar), REQ-COT-4.14, 4.15, ADR-0004

## Contexto
- El 18-11-2026 la tienda dejó de numerar las filas de su nota de pedido y de su orden de trabajo: la primera columna va sin título y cada fila lleva una raya `–` (U+2013, gris, rol `texto`). Motivo que da el texto compartido: en la fábrica los maestros leían el número de fila, pegado al producto, como la cantidad de puertas. Mergeado en la tienda en `e9252ad`.
- El estándar ya está copiado aquí (ccc0563) y deja la decisión abierta: «La fábrica decide si hace lo mismo en los documentos que imprime para el taller».
- Hoy los cuatro PDF de la fábrica numeran con la misma pieza (`TablaItems`, `comun.tsx`). La orden de trabajo tiene `N.º`, Producto, `Cant.`, `En stock`, `Por fabricar` y `Listo`: hasta cuatro números seguidos por fila.
- No tengo evidencia propia de que los maestros se confundan con los PDF de la fábrica: solo lo que dice el texto de la tienda. Lo debe confirmar el usuario.

## Propuesta (recomendada)
1. **Nota de pedido y orden de trabajo de la fábrica**, como las de la tienda: primera columna sin título, raya `–` en gris por fila, mismo ancho de columna (`COL.n`). Son las dos que llevan «Para fábrica» y la casilla «Listo».
2. **Cotización y prueba de conexión siguen numerando**, como el estándar ya dice para la tienda.
3. **Rótulo de las imágenes de referencia** en la nota y la orden: solo el nombre del producto, sin «Ítem n · ». La cotización de la fábrica no lleva imágenes.
4. Se actualiza la frase abierta del estándar (§5) en los dos repos.

## Decisiones del usuario (26-11-2026)
- **Alcance:** orden de trabajo y nota, igual que la tienda.
- **Marcador:** raya `–`, el mismo estándar en las dos apps. Se acepta que la orden de trabajo, que ya usa `—` (U+2014) para «ninguno» en `En stock` y `Por fabricar`, muestre dos rayas con significados distintos en una fila. Si molesta en la práctica, la celda vacía lo evita (cambio aparte).

## Efectos
- **Re-descargas:** los PDF no se guardan (ADR-0004), se generan desde datos congelados. Una orden o nota ya emitida que se descargue después saldrá sin número de fila, con el mismo contenido. Ningún texto del PDF cita un ítem por su número, salvo el rótulo de imágenes (punto 3).
- **Anclas:** el estándar no lista ninguna lectura de los PDF de la fábrica por la tienda (§8 es solo la nota de la tienda). No verifiqué el código de la tienda para confirmarlo.
- **Estándar compartido:** el cambio de la frase abierta toca `estilo-documentos-v1.md` en los dos repos. La rama `fix/nota-descuento-ancla-8` del cotizador también edita §8.2 de ese archivo: conviene sincronizar este cambio después de ella para no pisarla.

## Cambios si se aprueba
- **Código:** `TablaItems` en `comun.tsx` (opción de numerar; encabezado vacío y raya cuando no) y `gruposDeImagenes` en `contenido.ts` (rótulo sin número para nota y orden). `FilaTabla.n` se conserva como clave.
- **Tests:**
  - `conformidad.test.ts`: línea 212 (`N.º` solo en cotización y prueba; en nota y orden, columna sin título y una raya por fila) y líneas 236-237 (rótulos sin «Ítem n · »).
  - `contenido.test.ts`: líneas 120-121 y 182.
  - `integracion-tienda-flujo.test.ts`: líneas 143-144 (pasan a comprobar el nombre del producto del ítem con imágenes y la ausencia del que no las tiene).
- **Docs:** SPEC REQ-COT-4.14 (el rótulo) más un REQ nuevo para la raya, DESIGN §13 (línea 196), una tarea nueva en TASKS.md, el estándar §5 y su copia en el cotizador.
- **Verificación:** `npm test`, lint y build completos, y el test de denegación/auditoría no aplica (no hay endpoint nuevo).

## Alternativas
- **No cambiar:** los PDF de la fábrica siguen numerando; riesgo de la misma confusión si los maestros los usan.
- **Quitar la columna:** da más ancho al producto, pero se aparta del estándar común y de la tienda. Descartada por ahora.
