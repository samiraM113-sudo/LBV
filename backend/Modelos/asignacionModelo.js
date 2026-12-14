import { DataTypes } from "sequelize";
import { sequelize } from "../config/bd.js";

// MODELO: asignaciones (módulo "Asignaciones y turnos")
export const Asignacion = sequelize.define(
  "asignaciones",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    voluntario_id: { type: DataTypes.INTEGER, allowNull: false },
    proyecto_id: { type: DataTypes.INTEGER, allowNull: true },
    tarea: { type: DataTypes.STRING(150), allowNull: false },
    fecha: { type: DataTypes.DATEONLY, allowNull: false },
    horario: { type: DataTypes.STRING(50), allowNull: false }, // ej: "09:00 - 12:00"
    sede: { type: DataTypes.STRING(100), allowNull: false },
    estado: { type: DataTypes.ENUM("Pendiente", "Cumplido", "Cancelado"), allowNull: false, defaultValue: "Pendiente" },
    eliminado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { defaultScope: { where: { eliminado: false } } }
);
