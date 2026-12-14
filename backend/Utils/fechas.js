// =====================================================================
// FECHAS EN HORA DE BOLIVIA
// new Date().toISOString() devuelve la fecha en UTC: después de las 20:00 en
// La Paz ya marcaría "mañana". Estas funciones usan la zona horaria correcta.
// =====================================================================
export const hoyBolivia = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/La_Paz" }); // YYYY-MM-DD
export const inicioMesBolivia = () => `${hoyBolivia().slice(0, 8)}01`; // YYYY-MM-01
