import PaginaModulo from "../components/PaginaModulo";
import { permisosDe } from "../permisos";

const TIPOS_APORTE = ["Alimentos no perecederos", "Ropa y Abrigo", "Materiales escolares", "Monetario", "Otro"];

function CapacitacionesDonaciones({ usuarioActual }) {
  const rol = usuarioActual?.perfil;
  return (
    <div className="space-y-8">
      {/* Módulo de Capacitaciones */}
      <PaginaModulo
        titulo="Capacitaciones y Talleres"
        descripcion="Gestiona cursos de formación, talleres de inducción y certificados de participación."
        boton="Registrar Capacitación"
        endpoint="/capacitaciones"
        permisos={permisosDe(rol, "capacitaciones")}
        campos={[
          { nombre: "nombre", etiqueta: "Nombre del Curso" },
          { nombre: "fecha", etiqueta: "Fecha del Taller", tipo: "date" },
          { nombre: "responsable", etiqueta: "Instructor / Responsable" },
          { nombre: "estado", etiqueta: "Estado del Curso", tipo: "select", opciones: ["Programada", "En curso", "Finalizada"] },
        ]}
        columnas={["nombre", "fecha", "responsable", "estado"]}
        estadisticas={(filas) => [
          { nombre: "Cursos Programados", valor: filas.filter((f) => f.estado === "Programada").length },
          { nombre: "Cursos Finalizados", valor: filas.filter((f) => f.estado === "Finalizada").length },
        ]}
      />

      {/* Módulo de Donaciones */}
      <PaginaModulo
        titulo="Donaciones y Aportes Solidarios"
        descripcion="Registra los aportes solidarios recibidos y su destino en favor de la comunidad."
        boton="Registrar Donación"
        endpoint="/donaciones"
        permisos={permisosDe(rol, "donaciones")}
        campos={[
          { nombre: "donante", etiqueta: "Nombre del Donante / Entidad" },
          { nombre: "tipo", etiqueta: "Tipo de Aporte", tipo: "select", opciones: TIPOS_APORTE },
          { nombre: "cantidad", etiqueta: "Cantidad o Monto", tipo: "number" },
          { nombre: "unidad", etiqueta: "Unidad (paquetes, prendas, Bs...)", requerido: false, anulable: true },
          { nombre: "fecha", etiqueta: "Fecha de Recepción", tipo: "date" },
        ]}
        columnas={[
          "donante",
          "tipo",
          { clave: "cantidad", etiqueta: "Cantidad", render: (f) => `${f.cantidad}${f.unidad ? ` ${f.unidad}` : ""}` },
          "fecha",
        ]}
        estadisticas={(filas) => [
          { nombre: "Donaciones Recibidas", valor: filas.length },
          { nombre: "Tipos de Aportes", valor: new Set(filas.map((f) => f.tipo)).size },
        ]}
      />
    </div>
  );
}

export default CapacitacionesDonaciones;
