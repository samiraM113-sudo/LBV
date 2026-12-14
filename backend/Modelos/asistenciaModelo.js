import { DataTypes } from "sequelize";
import { sequelize } from "../config/bd.js";

// MODELO: asistencias (modulo "Asistencias y horas")
export const Asistencia = sequelize.define(
  "asistencias",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    voluntario_id: { type: DataTypes.INTEGER, allowNull: false },
    fecha: { type: DataTypes.DATEONLY, allowNull: false },
    entrada: { type: DataTypes.TIME, allowNull: false },
    salida: { type: DataTypes.TIME, allowNull: false },
    estado: { type: DataTypes.ENUM("Presente", "Ausente", "Justificado"), allowNull: false, defaultValue: "Presente" },
    horas: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false,
      defaultValue: 0,
      get() {
        return Number(this.getDataValue("horas")); // MySQL devuelve DECIMAL como texto; lo pasamos a número
      },
    },
    eliminado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { defaultScope: { where: { eliminado: false } } }
);
