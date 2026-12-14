import { fn, col } from "sequelize";

// (COUNT, SUM...)MySQL

// Cantidad de registros por cada valor de "estado" (o de la columna indicada)
export async function contarPorColumna(Modelo, columna = "estado") {
  const filas = await Modelo.findAll({
    attributes: [columna, [fn("COUNT", col("id")), "cantidad"]],
    group: [columna],
    raw: true,
  });
  return filas.map((f) => ({ [columna]: f[columna], cantidad: Number(f.cantidad) }));
}
