
// PERMISOS POR ROL

const AC = ["Administrador", "Coordinador"];
const TODOS = ["Administrador", "Coordinador", "Voluntario"];

const REGLAS = {
  usuarios: { crear: ["Administrador"], editar: ["Administrador"], eliminar: ["Administrador"] },
  voluntarios: { crear: AC, editar: AC, eliminar: AC },
  proyectos: { crear: AC, editar: AC, eliminar: AC },
  asignaciones: { crear: AC, editar: AC, eliminar: AC },
  asistencias: { crear: TODOS, editar: AC, eliminar: AC }, // puede registrar asistencias
  capacitaciones: { crear: AC, editar: AC, eliminar: AC },
  donaciones: { crear: TODOS, editar: AC, eliminar: AC }, // puede registrar donaciones
};

export function permisosDe(perfil, modulo) {
  const regla = REGLAS[modulo] || {};
  return {
    crear: (regla.crear || []).includes(perfil),
    editar: (regla.editar || []).includes(perfil),
    eliminar: (regla.eliminar || []).includes(perfil),
  };
}
