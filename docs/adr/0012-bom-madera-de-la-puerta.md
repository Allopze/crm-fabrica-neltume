# ADR-0012 — BOM con «madera de la puerta»

**Estado:** aceptado (opción A, aprobada por el usuario, 06-10-2026) · **Refs:** REQ-MP-3.1, 3.4, 3.5, 4.1, 4.2 · TASKS T2.7 · DATA-MODEL §2

## Contexto
El BOM era por modelo (y opcionalmente por medida), sin madera. Una Neltume en raulí y una en lenga usaban la misma receta, así que descontaban la misma tabla. El insumo principal, la madera, quedaba mal.

Al revisar los datos se vio que el Excel del cotizador ya trae las **pulgadas por artículo** (las 8.316 puertas y los accesorios) y que son **idénticas en las cuatro maderas**: en los 2.079 grupos de mismo modelo, ancho y alto no hay una sola diferencia. Lo que cambia la madera es el insumo, no la cantidad.

## Decisión (opción A)
- **Línea especial en el BOM:** una `bom_linea` puede ser la «madera de la puerta» (`madera_puerta`, sin `materia_prima_id`). Su `cantidad` es un **factor** sobre las pulgadas del artículo; 1 = tal cual, y permite ajustar la merma.
- **Asociación de cada madera:** `madera_insumo` dice de qué materia prima se descuenta cada madera (raulí → «Pulgadas de raulí», …). Se edita en Producción con `mp.editar` y queda auditada.
- **Al cerrar una orden,** por cada artículo se descuenta `pulgadas del artículo × factor × cantidad` de la materia prima de su madera. Si falta la asociación o el artículo no tiene pulgadas, el cierre se rechaza con `BOM_INCOMPLETO` (409) e indica qué falta; nunca se completa en silencio.
- **Carga inicial (T2.7):** `scripts/cargar-bom-real.mts` (lógica en `src/domain/bom-real.ts`) carga lo que entregó la fábrica, solo nombres, unidades y usos, sin montos:
  - las materias primas reales;
  - las cuatro asociaciones de madera;
  - un BOM real por modelo:
    - puertas: madera × 1 más los usos declarados;
    - accesorios: solo la madera.
  
  Es idempotente. En el BOM real de una puerta que ya existe solo fija los usos declarados (cambia o agrega esas líneas y quita las retiradas) en una versión nueva; conserva el factor de la madera y las demás líneas. Las versiones anteriores y lo que ya descontaron no cambian.
- **Usos por puerta declarados (T2.9, tabla de la fábrica respondida el 09-11-2026),** para la medida estándar (hasta 1,00 × 2,00):

  | Insumo | Uso por puerta |
  |---|---|
  | Lija orbital grano 80 | 1/20 |
  | Lija de banda industrial grano 80 y grano 100 (lijadora nueva; se usan juntas) | 1/100 cada una |
  | Silicona en barra (unidad) | 1/30 |
  | Film (rollo) | 1/10 |
  | Tarugo 12 × 80 mm | 12 |
  | Retape (balde 14 L) | 1/140 |
  | Adhesivo rápido (botella 1 kg) | 1/15 |
  | Adhesivo Titebond (kg; el tambor de cola trae 235 kg y rinde 800 puertas) | 0,294 |

  La lija de banda manual grano 80 sale de la receta general: solo se usa en puertas grandes. Las puertas solo pasan por la lijadora nueva.
- **Accesorios (10-11-2026):** gastan lo proporcional a una puerta según sus pulgadas: uso × pulgadas del accesorio ÷ 7 (las pulgadas promedio de una puerta del catálogo). Se carga un BOM por medida (las pulgadas no cambian con la madera) sobre la receta general del modelo, que queda solo con la madera. Usos equivalentes por puerta: lija orbital 1/20, lija industrial de la lijadora antigua grano 80 y grano 100 (juntas) 1/50 cada una, retape 1/140 y film 1/10. Las cantidades se cargan con 3 decimales, la precisión del stock y del editor (auditoría H-13): ninguna línea consume menos de 0,001 por unidad y bloquea un cierre; una que redondeada queda en cero (el retape de una pilastra delgada) no se carga. El redondeo pierde poco: el retape de una puerta queda en 0,007 (1/140 = 0,00714).
- **Puertas sobre medida (10-11-2026):** gastan el exceso proporcional. Estándar = ancho hasta el 5 («1,00 a 1,05») y alto A (2,00); toda otra medida de la grilla tiene un BOM por medida: la receta general con cada insumo × pulgadas de la puerta ÷ pulgadas de la misma puerta llevada a la medida estándar (el ancho baja a 5 si se pasa y el alto queda en A; Fuy 9G: 10,75 ÷ 6 = 1,79), más la lija de banda manual a 1/10 × ese factor. La madera no se escala: ya sale de las pulgadas del artículo.
- **Las recetas por medida se calculan desde la general.** Al cambiar la receta general real de un modelo (editor, «aplicar a varias recetas» o la carga) se recalculan en la misma transacción sus recetas por medida, como versiones nuevas auditadas; editar una a mano no tiene sentido y Producción las muestra solo como un conteo bajo la receta general.
