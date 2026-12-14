import PaginaModulo from "../components/PaginaModulo";
import { permisosDe } from "../permisos";

function Proyectos({ usuarioActual }) {
  return (
    <PaginaModulo
      titulo="Proyectos y Programas Sociales"
      descripcion="Organiza campañas, proyectos comunitarios y actividades institucionales de LBV."
      boton="Crear Proyecto"
      endpoint="/proyectos"
      permisos={permisosDe(usuarioActual?.perfil, "proyectos")}
      campos={[
        { nombre: "nombre", etiqueta: "Nombre del Proyecto" },
        { nombre: "responsable", etiqueta: "Coordinador Responsable" },
        { nombre: "fecha", etiqueta: "Fecha de Inicio", tipo: "date" },
        { nombre: "estado", etiqueta: "Estado del Proyecto", tipo: "select", opciones: ["Planificado", "En ejecución", "Finalizado"] },
      ]}
      columnas={["nombre", "responsable", "fecha", "estado"]}
      estadisticas={(filas) => [
        { nombre: "Proyectos en Marcha", valor: filas.filter((f) => f.estado === "En ejecución").length },
        { nombre: "Planificados", valor: filas.filter((f) => f.estado === "Planificado").length },
        { nombre: "Finalizados", valor: filas.filter((f) => f.estado === "Finalizado").length },
      ]}
    />
  );
}

export default Proyectos;
