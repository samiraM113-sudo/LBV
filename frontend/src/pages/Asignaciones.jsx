import PaginaModulo from "../components/PaginaModulo";
import { permisosDe } from "../permisos";

function Asignaciones({ usuarioActual }) {
  return (
    <PaginaModulo
      titulo="Asignaciones y Turnos"
      descripcion="Organiza tareas, horarios, fechas y sedes asignadas a los voluntarios."
      boton="Asignar Turno"
      endpoint="/asignaciones"
      permisos={permisosDe(usuarioActual?.perfil, "asignaciones")}
      campos={[
        // opcionesDe: la lista de voluntarios/proyectos se carga desde la base de datos
        { nombre: "voluntario_id", etiqueta: "Voluntario", opcionesDe: "voluntarios" },
        { nombre: "proyecto_id", etiqueta: "Proyecto (opcional)", opcionesDe: "proyectos", requerido: false, anulable: true },
        { nombre: "tarea", etiqueta: "Tarea Asignada" },
        { nombre: "fecha", etiqueta: "Fecha Programada", tipo: "date" },
        { nombre: "horario", etiqueta: "Horario del Turno", placeholder: "09:00 - 12:00", patron: /^([01]\d|2[0-3]):[0-5]\d\s*-\s*([01]\d|2[0-3]):[0-5]\d$/, mensajePatron: "Usa el formato HH:MM - HH:MM (ej. 09:00 - 12:00)." },
        { nombre: "sede", etiqueta: "Sede o Ubicación" },
        { nombre: "estado", etiqueta: "Estado del Turno", tipo: "select", opciones: ["Pendiente", "Cumplido", "Cancelado"], requerido: false },
      ]}
      columnas={[
        { clave: "voluntario", etiqueta: "Voluntario", render: (f) => f.voluntario?.nombre || "—" },
        "tarea",
        { clave: "proyecto", etiqueta: "Proyecto", render: (f) => f.proyecto?.nombre || "—" },
        "fecha",
        "horario",
        "sede",
        "estado",
      ]}
      estadisticas={(filas) => [
        { nombre: "Turnos Asignados", valor: filas.length },
        { nombre: "Turnos Pendientes", valor: filas.filter((f) => f.estado === "Pendiente").length },
        { nombre: "Turnos Cumplidos", valor: filas.filter((f) => f.estado === "Cumplido").length },
      ]}
    />
  );
}

export default Asignaciones;
