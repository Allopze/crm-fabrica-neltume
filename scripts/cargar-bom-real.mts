// `npx tsx --env-file-if-exists=.env.local scripts/cargar-bom-real.mts` (en producción:
// `docker compose run --rm migrar npx tsx scripts/cargar-bom-real.mts`): carga las materias primas reales, asocia cada
// madera a sus pulgadas y crea el BOM real de cada modelo (y de cada medida de accesorio o de puerta sobre medida) o fija en él los usos declarados (T2.7, T2.9, ADR-0012). Idempotente. No imprime montos.
import { asc } from "drizzle-orm";
import { bd, cerrarBd } from "../src/db/conexion";
import { usuario } from "../src/db/esquema/seguridad";
import { cargarBomReal } from "../src/domain/bom-real";

try {
  const [admin] = await bd().select().from(usuario).orderBy(asc(usuario.creadoEn)).limit(1);
  if (!admin) throw new Error("Crea primero un usuario con `npm run crear-admin`.");
  const r = await bd().transaction((tx) => cargarBomReal(tx, { tipo: "usuario", id: admin.id }, "consola"));
  console.log(`✓ ${r.insumosCreados} materias primas nuevas, ${r.maderasAsociadas} maderas asociadas, ${r.bomsCreados} BOM reales creados, ${r.bomsActualizados} actualizados con los usos declarados, ${r.bomsConservados} sin cambios.`);
  console.log("Falta: stock inicial (conteo), stock mínimo, fresas, plato de la orbital y barra de pegamento.");
} finally {
  await cerrarBd();
}
