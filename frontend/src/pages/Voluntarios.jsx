import PaginaModulo from "../components/PaginaModulo";
import { permisosDe } from "../permisos";

function Voluntarios({ usuarioActual }) {
  return (
    <PaginaModulo
      titulo="Voluntarios y Colaboradores"
      descripcion="Registra, consulta y administra la información de los voluntarios de la organización."
      boton="Registrar Voluntario"
      endpoint="/voluntarios"
      permisos={permisosDe(usuarioActual?.perfil, "voluntarios")}
      campos={[
        { nombre: "nombre", etiqueta: "Nombre Completo" },
        { nombre: "documento", etiqueta: "C.I. / Documento", patron: /^[0-9A-Za-z-]{5,20}$/, mensajePatron: "Entre 5 y 20 caracteres (letras, números o guion)." },
        { nombre: "correo", etiqueta: "Correo Electrónico", tipo: "email" },
        { nombre: "telefono", etiqueta: "Teléfono de Contacto", tipo: "tel" },
        { nombre: "disponibilidad", etiqueta: "Disponibilidad Horaria" },
        { nombre: "estado", etiqueta: "Estado del Voluntario", tipo: "select", opciones: ["Activo", "Inactivo", "En evaluación"] },
      ]}
      columnas={["nombre", "documento", "correo", "telefono", "estado"]}
      estadisticas={(filas) => [
        { nombre: "Total Registrados", valor: filas.length },
        { nombre: "Voluntarios Activos", valor: filas.filter((f) => f.estado === "Activo").length },
        { nombre: "En Evaluación", valor: filas.filter((f) => f.estado === "En evaluación").length },
      ]}
    />
  );
}

export default Voluntarios;
