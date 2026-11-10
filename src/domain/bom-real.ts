// Carga de materias primas y BOM reales (T2.7, T2.9, ADR-0012) con lo que entregó la fábrica («Costos generales» del
// detalle de costos de mayo 2026 y su tabla de materiales por puerta, respondida el 09-11-2026): solo nombres, unidades
// y usos por puerta, ningún monto. La madera de cada puerta sale de las pulgadas del catálogo (iguales en las cuatro
// maderas). Idempotente: no pisa materias primas ni asociaciones existentes; en el BOM real general de un modelo solo
// fija los usos declarados (versión nueva, conserva el factor de la madera y las demás líneas) y los BOM por medida se
// recalculan desde él; los de demostración se reemplazan.
import { and, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import type { Tx } from "@/db/conexion";
import { articulo, madera, modelo } from "@/db/esquema/catalogo";
import { bom, bomLinea, maderaInsumo, materiaPrima } from "@/db/esquema/produccion";
import type { Actor, Origen } from "./auditoria";
import { asociarMaderaInsumo, definirBom } from "./bom";
import { crearMateriaPrima } from "./materias-primas";

/** Insumos que la fábrica compra y controla, con su unidad (`unidad.codigo`). */
export const INSUMOS_REALES: { nombre: string; unidad: string }[] = [
  { nombre: "Lija orbital grano 80", unidad: "un" },
  { nombre: "Lija de banda industrial grano 100 (lijadora nueva)", unidad: "un" },
  { nombre: "Lija de banda industrial grano 80 (lijadora nueva)", unidad: "un" },
  { nombre: "Lija de banda industrial grano 100 (lijadora antigua)", unidad: "un" },
  { nombre: "Lija de banda industrial grano 80 (lijadora antigua)", unidad: "un" },
  { nombre: "Lija de banda manual grano 80", unidad: "un" },
  { nombre: "Retape (balde 14 L)", unidad: "un" },
  { nombre: "Film (rollo)", unidad: "un" },
  { nombre: "Pegamento en barra", unidad: "kg" },
  { nombre: "Silicona en barra", unidad: "un" },
  { nombre: "Adhesivo rápido (botella 1 kg)", unidad: "un" },
  { nombre: "Adhesivo Titebond", unidad: "kg" },
  { nombre: "Tarugo 12 × 80 mm", unidad: "un" },
  { nombre: "Madera oregón 2x4 en 4,00 m", unidad: "pulg" },
  { nombre: "Madera oregón 2x5 en 4,00 m", unidad: "pulg" },
  { nombre: "Madera oregón 2x6 en 4,00 m", unidad: "pulg" },
  { nombre: "Pulgadas de raulí", unidad: "pulg" },
  { nombre: "Pulgadas de lenga", unidad: "pulg" },
  { nombre: "Pulgadas de mara", unidad: "pulg" },
  { nombre: "Pulgadas de pino oregón", unidad: "pulg" },
];

/** De qué materia prima se descuenta la madera de la puerta, por código de madera. */
export const MADERA_INSUMO_REAL: Record<string, string> = {
  R: "Pulgadas de raulí", L: "Pulgadas de lenga", M: "Pulgadas de mara", O: "Pulgadas de pino oregón",
};

/**
 * Usos por puerta de medida estándar (hasta 1,00 × 2,00) que declaró la fábrica («1 lija cada 100 puertas»…). Las dos
 * lijas de la lijadora nueva se usan juntas; el tambor de cola (Titebond) trae 235 kg y rinde 800 puertas. Pendiente
 * (T2.9): fresas, plato de la orbital y barra de pegamento.
 */
export const USO_POR_PUERTA: { nombre: string; cantidad: number }[] = [
  { nombre: "Lija orbital grano 80", cantidad: 1 / 20 },
  { nombre: "Lija de banda industrial grano 100 (lijadora nueva)", cantidad: 1 / 100 },
  { nombre: "Lija de banda industrial grano 80 (lijadora nueva)", cantidad: 1 / 100 },
  { nombre: "Silicona en barra", cantidad: 1 / 30 },
  { nombre: "Film (rollo)", cantidad: 1 / 10 },
  { nombre: "Tarugo 12 × 80 mm", cantidad: 12 },
  { nombre: "Retape (balde 14 L)", cantidad: 1 / 140 },
  { nombre: "Adhesivo rápido (botella 1 kg)", cantidad: 1 / 15 },
  { nombre: "Adhesivo Titebond", cantidad: 235 / 800 },
];

/**
 * Los accesorios gastan lo proporcional a una puerta según sus pulgadas: uso × pulgadas del accesorio ÷ 7 (las pulgadas
 * promedio de una puerta del catálogo), en un BOM por medida. Su lija industrial es la de la lijadora antigua, con los
 * dos granos juntos; las puertas solo pasan por la nueva.
 */
export const PULGADAS_PUERTA_REFERENCIA = 7;
export const USO_POR_ACCESORIO_EQUIVALENTE: { nombre: string; cantidad: number }[] = [
  { nombre: "Lija orbital grano 80", cantidad: 1 / 20 },
  { nombre: "Lija de banda industrial grano 100 (lijadora antigua)", cantidad: 1 / 50 },
  { nombre: "Lija de banda industrial grano 80 (lijadora antigua)", cantidad: 1 / 50 },
  { nombre: "Retape (balde 14 L)", cantidad: 1 / 140 },
  { nombre: "Film (rollo)", cantidad: 1 / 10 },
];

/**
 * Una puerta sobre medida gasta el exceso proporcional: los insumos de su receta general (más la lija de banda manual,
 * que solo se usa en puertas grandes) × sus pulgadas ÷ las de la misma puerta llevada a la medida estándar (ancho hasta
 * el 5, «1,00 a 1,05», y alto A, 2,00), en un BOM por medida.
 */
export const USO_SOLO_SOBRE_MEDIDA: { nombre: string; cantidad: number }[] = [{ nombre: "Lija de banda manual grano 80", cantidad: 1 / 10 }];
const ANCHO_ESTANDAR = 5;
const ALTO_ESTANDAR = "A";

/** Medida estándar con que se compara una puerta de la grilla, o null si ya es estándar o no es de la grilla. */
export function estandarDe(ancho: string, alto: string) {
  if (!/^[1-9]$/.test(ancho) || !/^[A-G]$/.test(alto) || (Number(ancho) <= ANCHO_ESTANDAR && alto === ALTO_ESTANDAR)) return null;
  return { ancho: String(Math.min(Number(ancho), ANCHO_ESTANDAR)), alto: ALTO_ESTANDAR };
}

/** Usos que salen de la receta general: la lija de banda manual solo se usa en puertas grandes (sobre medida). */
export const RETIRADOS_DE_LA_PUERTA = ["Lija de banda manual grano 80"];

type Linea = { materiaPrimaId: string | null; maderaPuerta: boolean; cantidad: number };
type Uso = { materiaPrimaId: string; cantidad: number };
type Quien = { actor: Actor & { id: string }; origen: Origen };
type Resultado = "creado" | "actualizado" | "conservado";

const iguales = (a: Linea[], b: Linea[]) =>
  a.length === b.length && a.every((l, i) => l.materiaPrimaId === b[i].materiaPrimaId && l.maderaPuerta === b[i].maderaPuerta && l.cantidad === b[i].cantidad);
const comoLinea = (u: Uso): Linea => ({ ...u, maderaPuerta: false });
const aLinea = (l: { materiaPrimaId: string | null; maderaPuerta: boolean; cantidad: number | string }): Linea =>
  ({ materiaPrimaId: l.materiaPrimaId, maderaPuerta: l.maderaPuerta, cantidad: Number(l.cantidad) });
// Tres decimales, como el stock y el editor (auditoría H-13): así ninguna línea consume menos de 0,001 y bloquea un
// cierre. Una que redondeada queda en cero (el retape de una pilastra delgada) no se carga.
const redondear = (n: number) => Number(n.toFixed(3));

/** Fija los usos declarados sobre una receta existente: cambia o agrega esas líneas, quita las retiradas y deja el resto. */
function conUsosDeclarados(antes: Linea[], usos: Uso[], retirados: Set<string>) {
  const despues = antes.filter((l) => !l.materiaPrimaId || !retirados.has(l.materiaPrimaId)).map((l) => ({ ...l }));
  for (const u of usos) {
    const linea = despues.find((l) => l.materiaPrimaId === u.materiaPrimaId);
    if (linea) linea.cantidad = u.cantidad; else despues.push(comoLinea(u));
  }
  return despues;
}

/** Ids de materias primas por nombre, sin distinguir mayúsculas (mismo criterio que crearMateriaPrima). */
async function idsPorNombre(tx: Tx) {
  return new Map((await tx.select({ id: materiaPrima.id, nombre: materiaPrima.nombre }).from(materiaPrima)).map((m) => [m.nombre.toLowerCase(), m.id]));
}

/** Nueva versión real de la receta (general o de una medida) si cambia respecto de la vigente real `antes`. */
async function fijar(tx: Tx, mo: { codigo: string }, medida: { ancho: string; alto: string } | null, antes: Linea[] | null, lineas: Linea[], q: Quien): Promise<Resultado> {
  if (antes && iguales(antes, lineas)) return "conservado";
  await definirBom(tx, { modeloCodigo: mo.codigo, anchoCodigo: medida?.ancho, altoCodigo: medida?.alto, origen: "real", lineas }, q.actor, q.origen);
  return antes ? "actualizado" : "creado";
}

/**
 * Recalcula las recetas por medida de un modelo desde su receta general real (ADR-0012): una puerta sobre medida es la
 * general con cada insumo × su factor de exceso, más la lija de banda manual; un accesorio es la general más sus usos
 * proporcionales a una puerta. Las pulgadas son iguales en las cuatro maderas. Una puerta estándar no tiene receta propia.
 */
async function recalcularMedidas(tx: Tx, mo: { id: string; codigo: string; familia: string }, general: Linea[], ids: Map<string, string>, q: Quien) {
  const usosDe = (lista: { nombre: string; cantidad: number }[], escala: number): Uso[] =>
    lista.map((u) => ({ materiaPrimaId: ids.get(u.nombre.toLowerCase())!, cantidad: redondear(u.cantidad * escala) })).filter((u) => u.cantidad > 0);
  const medidas = await tx.selectDistinct({ ancho: articulo.anchoCodigo, alto: articulo.altoCodigo, pulgadas: articulo.pulgadas })
    .from(articulo).where(and(eq(articulo.modeloId, mo.id), eq(articulo.fueraCatalogo, false), isNotNull(articulo.pulgadas)));
  const pulgadas = new Map(medidas.map((m) => [`${m.ancho}|${m.alto}`, m.pulgadas!]));
  // Recetas por medida vigentes del modelo, de una vez (una puerta tiene ~58 medidas sobre la estándar).
  const vigentes = (await tx.execute<{ id: string; ancho: string; alto: string; origen: string }>(sql`
    SELECT DISTINCT ON (ancho_codigo, alto_codigo) id, ancho_codigo AS ancho, alto_codigo AS alto, origen FROM bom
    WHERE modelo_id = ${mo.id} AND ancho_codigo IS NOT NULL ORDER BY ancho_codigo, alto_codigo, vigente_desde DESC`)).rows
    .filter((b) => b.origen === "real");
  const lineasVigentes = vigentes.length ? await tx.select().from(bomLinea).where(inArray(bomLinea.bomId, vigentes.map((b) => b.id))) : [];
  const antesDe = (m: { ancho: string; alto: string }) => {
    const b = vigentes.find((v) => v.ancho === m.ancho && v.alto === m.alto);
    return b ? lineasVigentes.filter((l) => l.bomId === b.id).map(aLinea) : null;
  };

  const resultados: Resultado[] = [];
  for (const m of medidas) {
    let propios: Uso[], base: Linea[];
    if (mo.familia === "puerta") {
      const estandar = estandarDe(m.ancho, m.alto);
      const ref = estandar && pulgadas.get(`${estandar.ancho}|${estandar.alto}`);
      if (!ref) continue; // estándar, o sin la medida con que compararla: vale la receta general
      const factor = m.pulgadas! / ref;
      propios = usosDe(USO_SOLO_SOBRE_MEDIDA, factor);
      base = general.map((l) => (l.maderaPuerta ? { ...l } : { ...l, cantidad: redondear(l.cantidad * factor) })).filter((l) => l.cantidad > 0);
    } else {
      propios = usosDe(USO_POR_ACCESORIO_EQUIVALENTE, m.pulgadas! / PULGADAS_PUERTA_REFERENCIA);
      base = general;
    }
    const lineas = [...base.filter((l) => !propios.some((u) => u.materiaPrimaId === l.materiaPrimaId)), ...propios.map(comoLinea)];
    resultados.push(await fijar(tx, mo, m, antesDe(m), lineas, q));
  }
  return resultados;
}

/**
 * Tras un cambio en la receta general real de esos modelos (editor o «aplicar a varias recetas»), lleva el cambio a sus
 * recetas por medida. Sin los insumos reales cargados (`cargar-bom-real`) no hace nada.
 */
export async function recalcularMedidasDe(tx: Tx, codigos: string[], actor: Actor & { id: string }, origen: Origen) {
  const ids = await idsPorNombre(tx);
  if ([...USO_SOLO_SOBRE_MEDIDA, ...USO_POR_ACCESORIO_EQUIVALENTE].some((u) => !ids.has(u.nombre.toLowerCase()))) return 0;
  let n = 0;
  for (const codigo of new Set(codigos.map((c) => c.toUpperCase()))) {
    const [mo] = await tx.select().from(modelo).where(and(eq(modelo.codigo, codigo), eq(modelo.fueraCatalogo, false)));
    if (!mo) continue;
    const [general] = await tx.select({ id: bom.id, origen: bom.origen }).from(bom)
      .where(and(eq(bom.modeloId, mo.id), isNull(bom.anchoCodigo), isNull(bom.altoCodigo))).orderBy(desc(bom.vigenteDesde)).limit(1);
    if (general?.origen !== "real") continue;
    const lineas = (await tx.select().from(bomLinea).where(eq(bomLinea.bomId, general.id))).map(aLinea);
    n += (await recalcularMedidas(tx, mo, lineas, ids, { actor, origen })).filter((r) => r !== "conservado").length;
  }
  return n;
}

export async function cargarBomReal(tx: Tx, actor: Actor & { id: string }, origen: Origen) {
  const informe = { insumosCreados: 0, maderasAsociadas: 0, bomsCreados: 0, bomsActualizados: 0, bomsConservados: 0 };
  const contar = (r: Resultado) => { informe[r === "creado" ? "bomsCreados" : r === "actualizado" ? "bomsActualizados" : "bomsConservados"]++; };
  const q = { actor, origen };

  const ids = await idsPorNombre(tx);
  const id = (nombre: string) => ids.get(nombre.toLowerCase())!;
  for (const i of INSUMOS_REALES) {
    if (ids.has(i.nombre.toLowerCase())) continue;
    const creada = await crearMateriaPrima(tx, { nombre: i.nombre, unidadCodigo: i.unidad }, actor, origen);
    ids.set(i.nombre.toLowerCase(), creada.id);
    informe.insumosCreados++;
  }

  const asociadas = new Set((await tx.select({ id: maderaInsumo.maderaId }).from(maderaInsumo)).map((m) => m.id));
  for (const m of await tx.select().from(madera)) {
    const nombre = MADERA_INSUMO_REAL[m.codigo];
    if (!nombre || asociadas.has(m.id)) continue;
    await asociarMaderaInsumo(tx, m.codigo, id(nombre), actor, origen);
    informe.maderasAsociadas++;
  }

  const usos = USO_POR_PUERTA.map((u) => ({ materiaPrimaId: id(u.nombre), cantidad: redondear(u.cantidad) }));
  const retirados = new Set(RETIRADOS_DE_LA_PUERTA.map(id));
  const lineaMadera = { materiaPrimaId: null, maderaPuerta: true, cantidad: 1 };
  // Lo que está fuera de catálogo (mamparas, de segunda… de la carga de inventario, ADR-0018) no tiene pulgadas ni
  // receta: sin BOM, su orden se cierra registrando el consumo a mano (REQ-MP-4.2).
  for (const mo of await tx.select().from(modelo).where(eq(modelo.fueraCatalogo, false))) {
    const puerta = mo.familia === "puerta";
    const declarados = puerta ? usos : [];
    const [ultimo] = await tx.select({ id: bom.id, origen: bom.origen }).from(bom)
      .where(and(eq(bom.modeloId, mo.id), isNull(bom.anchoCodigo), isNull(bom.altoCodigo))).orderBy(desc(bom.vigenteDesde)).limit(1);
    const antes = ultimo?.origen === "real" ? (await tx.select().from(bomLinea).where(eq(bomLinea.bomId, ultimo.id))).map(aLinea) : null;
    // Accesorio: la receta general queda con la madera (vale para una medida sin pulgadas).
    const general = antes ? conUsosDeclarados(antes, declarados, puerta ? retirados : new Set()) : [lineaMadera, ...declarados.map(comoLinea)];
    contar(await fijar(tx, mo, null, antes, general, q));
    for (const r of await recalcularMedidas(tx, mo, general, ids, q)) contar(r);
  }
  return informe;
}
