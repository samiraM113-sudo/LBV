import { Usuario } from "./usuarioModelo.js";
import { Sesion } from "./sesionModelo.js";
import { Recuperacion } from "./recuperacionModelo.js";
import { Voluntario } from "./voluntarioModelo.js";
import { Proyecto } from "./proyectoModelo.js";
import { Asignacion } from "./asignacionModelo.js";
import { Asistencia } from "./asistenciaModelo.js";

// =====================================================================
// RELACIONES ENTRE MODELOS 
//   hasMany   -> "uno tiene muchos"   (Voluntario tiene muchas Asignaciones)
//   belongsTo -> "muchos pertenecen a uno" (cada Asignación pertenece a un Voluntario)
// =====================================================================
Voluntario.hasMany(Asignacion, { foreignKey: "voluntario_id", as: "asignaciones", constraints: false });
Asignacion.belongsTo(Voluntario, { foreignKey: "voluntario_id", as: "voluntario", constraints: false });

Proyecto.hasMany(Asignacion, { foreignKey: "proyecto_id", as: "asignaciones", constraints: false });
Asignacion.belongsTo(Proyecto, { foreignKey: "proyecto_id", as: "proyecto", constraints: false });

Voluntario.hasMany(Asistencia, { foreignKey: "voluntario_id", as: "asistencias", constraints: false });
Asistencia.belongsTo(Voluntario, { foreignKey: "voluntario_id", as: "voluntario", constraints: false });

Usuario.hasMany(Sesion, { foreignKey: "usuario_id", as: "sesiones", constraints: false });
Sesion.belongsTo(Usuario, { foreignKey: "usuario_id", as: "usuario", constraints: false });

Usuario.hasMany(Recuperacion, { foreignKey: "usuario_id", as: "recuperaciones", constraints: false });
Recuperacion.belongsTo(Usuario, { foreignKey: "usuario_id", as: "usuario", constraints: false });
