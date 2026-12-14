import PaginaModulo from "../components/PaginaModulo";
import { permisosDe } from "../permisos";

function Asistencias({ usuarioActual }) {
  return (
    <PaginaModulo
      titulo="Control de Asistencias y Horas"
      descripcion="Registra entradas, salidas y cómputo de horas de participación voluntaria. Las horas las calcula el servidor (salida − entrada)."
      boton="Registrar Asistencia"
      endpoint="/asistencias"
      permisos={permisosDe(usuarioActual?.perfil, "asistencias")}
      campos={[
        { nombre: "voluntario_id", etiqueta: "Voluntario", opcionesDe: "voluntarios" },
        { nombre: "fecha", etiqueta: "Fecha de Asistencia", tipo: "date" },
        { nombre: "entrada", etiqueta: "Hora de Entrada", tipo: "time" },
        { nombre: "salida", etiqueta: "Hora de Salida", tipo: "time" },
        { nombre: "estado", etiqueta: "Estado de Asistencia", tipo: "select", opciones: ["Presente", "Ausente", "Justificado"] },
      ]}
      columnas={[
        { clave: "voluntario", etiqueta: "Voluntario", render: (f) => f.voluntario?.nombre || "—" },
        "fecha",
        "entrada",
        "salida",
        { clave: "horas", etiqueta: "Horas", render: (f) => `${f.horas} h` },
        "estado",
      ]}
      estadisticas={(filas) => [
        { nombre: "Asistencias Registradas", valor: filas.length },
        { nombre: "Horas Acumuladas", valor: `${Math.round(filas.reduce((suma, f) => suma + f.horas, 0) * 100) / 100} h` },
      ]}
    />
  );
}

export default Asistencias;
