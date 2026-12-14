import { ErrorApi } from "./errores.js";
import { ok, creado } from "./respuestas.js";

// =====================================================================
// FÁBRICA DE CRUD
//   - su modelo y las relaciones a mostrar (incluir)
//   - qué campos acepta del body (camposPermitidos)
//   - ganchos opcionales (antesDeCrear, antesDeActualizar, antesDeEliminar)
// =====================================================================

// Toma del body SOLO los campos permitidos (ignora "id", "eliminado", "perfil", etc.)
const seleccionar = (cuerpo, permitidos) => {
  const datos = {};
  for (const campo of permitidos) {
    if (cuerpo[campo] !== undefined) datos[campo] = cuerpo[campo];
  }
  return datos;
};

export function crearCrud({
  Modelo,
  etiqueta, // nombre en singular para los mensajes: "voluntario"
  incluir = [], // relaciones a incluir al listar/obtener (JOIN)
  atributos,
  camposPermitidos,
  orden = [["id", "ASC"]],
  antesDeCrear,
  antesDeActualizar,
  antesDeEliminar,
}) {
  const opcionesConsulta = () => ({ include: incluir, ...(atributos ? { attributes: atributos } : {}), order: orden });

  // Busca por id o responde 404 (punto: "responder cuando el id no exista")
  const buscarOFalla = async (id) => {
    const registro = await Modelo.findByPk(id);
    if (!registro) throw new ErrorApi(404, `No existe el ${etiqueta} con id ${id}`);
    return registro;
  };

  const completo = (id) => Modelo.findByPk(id, opcionesConsulta());

  return {
    listar: async (req, res) => {
      const verEliminados = req.query.eliminados === "true";
      const registros = verEliminados
        ? await Modelo.unscoped().findAll({ ...opcionesConsulta(), where: { eliminado: true } })
        : await Modelo.findAll(opcionesConsulta());
      ok(res, registros, verEliminados ? `${etiqueta}s eliminados (papelera)` : `Listado de ${etiqueta}s`);
    },

    obtener: async (req, res) => {
      const registro = await completo(req.params.id);
      if (!registro) throw new ErrorApi(404, `No existe el ${etiqueta} con id ${req.params.id}`);
      ok(res, registro, `${etiqueta} encontrado`);
    },

    crear: async (req, res) => {
      let datos = seleccionar(req.body, camposPermitidos);
      if (antesDeCrear) datos = (await antesDeCrear(datos, req)) ?? datos;
      const nuevo = await Modelo.create(datos);
      creado(res, await completo(nuevo.id), `${etiqueta} registrado correctamente`);
    },

    actualizar: async (req, res) => {
      const registro = await buscarOFalla(req.params.id);
      let datos = seleccionar(req.body, camposPermitidos);
      if (Object.keys(datos).length === 0) {
        throw new ErrorApi(400, "No se envió ningún campo válido para actualizar");
      }
      if (antesDeActualizar) datos = (await antesDeActualizar(datos, registro, req)) ?? datos;
      await registro.update(datos);
      ok(res, await completo(registro.id), `${etiqueta} actualizado correctamente`);
    },

    eliminar: async (req, res) => {
      const registro = await buscarOFalla(req.params.id);
      if (antesDeEliminar) await antesDeEliminar(registro, req);
      await registro.update({ eliminado: true }); // no se borra la fila: se puede restaurar
      ok(res, { id: registro.id }, `${etiqueta} desactivado (eliminación lógica)`);
    },

    restaurar: async (req, res) => {
      const registro = await Modelo.unscoped().findByPk(req.params.id);
      if (!registro) throw new ErrorApi(404, `No existe el ${etiqueta} con id ${req.params.id}`);
      if (!registro.eliminado) throw new ErrorApi(409, `El ${etiqueta} ya está activo`);
      await registro.update({ eliminado: false });
      ok(res, await completo(registro.id), `${etiqueta} restaurado correctamente`);
    },
  };
}
