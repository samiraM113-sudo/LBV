// =====================================================================
// CONFIGURACIÓN DEL ENTORNO
// Lee las variables del archivo .env (Node 20.12+ lo hace sin librerías)
// =====================================================================
try {
  process.loadEnvFile(); // carga ./.env si existe
} catch {
  // Si no hay .env se usan los valores por defecto de abajo (XAMPP estándar)
}

const env = process.env;

export const config = {
  puerto: Number(env.PUERTO || env.PORT) || 3001, // los hostings (Render, Railway) entregan el puerto en PORT
  produccion: env.NODE_ENV === "production",
  // Orígenes del frontend permitidos por CORS (varios separados por coma)
  frontendUrls: (env.FRONTEND_URL || "http://localhost:5173,http://localhost:4173")
    .split(",").map((u) => u.trim().replace(/\/$/, "")).filter(Boolean),
  modoDemo: env.MODO_DEMO !== "false",
  confiarProxy: env.CONFIAR_PROXY === "true",

  // Cuenta de Gmail que envía los códigos de recuperación (contraseña de aplicación, sin espacios)
  correo: {
    usuario: (env.CORREO_USUARIO || "").trim(),
    clave: (env.CORREO_CLAVE || "").replace(/\s/g, ""),
  },

  bd: {
    nombre: env.DB_NOMBRE || "lbv_voluntariado",
    usuario: env.DB_USUARIO || "root",
    clave: env.DB_CLAVE ?? "",
    host: env.DB_HOST || "localhost",
    puerto: Number(env.DB_PUERTO) || 3306,
    ssl: env.DB_SSL === "true", // las bases MySQL gratuitas en la nube (Aiven, TiDB...) exigen SSL
  },

  // Reglas de seguridad (las mismas que muestra el frontend: 3 intentos y 30 s)
  seguridad: {
    maxIntentos: 3,
    segundosBloqueo: 30,
    horasSesion: 8,
    minutosCodigoRecuperacion: 10,
    maxIntentosCodigo: 5,
    minutosCaptcha: 2,
  },
};