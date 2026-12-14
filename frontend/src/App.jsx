import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import Login from "./components/Login";
import PanelPrincipal from "./pages/PanelPrincipal";
import UsuariosAcceso from "./pages/UsuariosAcceso";
import Voluntarios from "./pages/Voluntarios";
import Proyectos from "./pages/Proyectos";
import Asignaciones from "./pages/Asignaciones";
import Asistencias from "./pages/Asistencias";
import CapacitacionesDonaciones from "./pages/CapacitacionesDonaciones";
import ReportesImpacto from "./pages/ReportesImpacto";
import { api, alExpirarSesion, borrarToken, tieneSesionGuardada } from "./api";

// Mapeo de pantallas asociadas a cada nombre de módulo
const pantallas = {
  "Panel principal": PanelPrincipal,
  "Usuarios y acceso": UsuariosAcceso,
  "Voluntarios y colaboradores": Voluntarios,
  "Proyectos y programas": Proyectos,
  "Asignaciones y turnos": Asignaciones,
  "Asistencias y horas": Asistencias,
  "Capacitaciones y donaciones": CapacitacionesDonaciones,
  "Reportes e impacto": ReportesImpacto,
};

function App() {
  const [usuarioActual, setUsuarioActual] = useState(null);
  const [moduloActivo, setModuloActivo] = useState("Panel principal");
  const [menuAbierto, setMenuAbierto] = useState(false);
  // Si hay un token guardado, primero se comprueba con el servidor antes de mostrar nada
  const [verificando, setVerificando] = useState(tieneSesionGuardada());
  const [aviso, setAviso] = useState("");

  // Restaurar la sesión al recargar la página (GET /auth/perfil)
  useEffect(() => {
    if (!tieneSesionGuardada()) return;
    api("/auth/perfil")
      .then((r) => setUsuarioActual(r.datos))
      .catch(() => borrarToken())
      .finally(() => setVerificando(false));
  }, []);

  // Si el servidor dice que la sesión venció (401), volvemos al login
  useEffect(() => {
    alExpirarSesion(() => {
      setUsuarioActual(null);
      setModuloActivo("Panel principal");
      setAviso("Tu sesión expiró. Inicia sesión nuevamente.");
    });
  }, []);

  async function cerrarSesion() {
    try {
      await api("/auth/logout", { metodo: "POST" }); // el servidor revoca el token y registra la "Salida"
    } catch {
      /* aunque falle la red, cerramos la sesión localmente */
    }
    borrarToken();
    setUsuarioActual(null);
    setModuloActivo("Panel principal");
    setMenuAbierto(false);
    setAviso("");
  }

  const PantallaActual = pantallas[moduloActivo] || PanelPrincipal;

  if (verificando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-blue-950 text-sm font-semibold text-blue-100">
        Verificando sesión...
      </main>
    );
  }

  // Si no ha iniciado sesión, mostramos la pantalla de Login
  if (!usuarioActual) {
    return <Login alIngresar={setUsuarioActual} aviso={aviso} />;
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 md:flex">
      {/* Menú lateral (Sidebar) responsive */}
      <Sidebar
        moduloActivo={moduloActivo}
        cambiarModulo={setModuloActivo}
        usuarioActual={usuarioActual}
        menuAbierto={menuAbierto}
        cerrarMenu={() => setMenuAbierto(false)}
      />

      {/* Contenido principal */}
      <main className="flex min-h-screen min-w-0 flex-1 flex-col">
        {/* Barra superior (Navbar) */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3.5 shadow-xs sm:px-6 md:px-8">
          <div className="flex items-center gap-3">
            {/* Botón hamburguesa para dispositivos móviles */}
            <button
              onClick={() => setMenuAbierto(true)}
              className="cursor-pointer rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 hover:text-blue-900 md:hidden"
              aria-label="Abrir menú"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-900">LBV · Gestión Institucional</p>
              <h1 className="text-lg font-black text-slate-800 sm:text-xl">{moduloActivo}</h1>
            </div>
          </div>

          {/* Información del usuario y botón Salir */}
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-bold text-slate-800">{usuarioActual.usuario}</p>
              <span className="inline-block rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-900">
                Rol: {usuarioActual.perfil}
              </span>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-900 text-sm font-black text-amber-300 shadow-sm">
              {usuarioActual.usuario.slice(0, 2).toUpperCase()}
            </div>

            <button
              onClick={cerrarSesion}
              className="cursor-pointer rounded-xl border border-red-200 bg-red-50/50 px-3.5 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100 hover:text-red-800"
            >
              Cerrar Sesión
            </button>
          </div>
        </header>

        {/* Cuerpo de la pantalla actual (key: al cambiar de módulo se reinicia su estado) */}
        <div className="flex-1 p-4 sm:p-6 md:p-8">
          <PantallaActual key={moduloActivo} usuarioActual={usuarioActual} />
        </div>

        {/* Pie de página institucional */}
        <footer className="border-t border-slate-200 bg-white px-5 py-4 text-center text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} <strong>Legión de la Buena Voluntad (LBV)</strong> · Sistema de Gestión de Voluntariado
          </p>
        </footer>
      </main>
    </div>
  );
}

export default App;
