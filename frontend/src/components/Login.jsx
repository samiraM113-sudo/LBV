import { useEffect, useState } from "react";
import { api, guardarToken } from "../api";

// =====================================================================
// LOGIN cuenta regresiva
// =====================================================================
const MAX_INTENTOS = 3;

function Login({ alIngresar, aviso = "" }) {
  // Estado para la vista: "login" | "recuperar"
  const [vista, setVista] = useState("login");

  // Campos de formulario
  const [usuario, setUsuario] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [respuestaCaptcha, setRespuestaCaptcha] = useState("");

  // Control de intentos y bloqueo
  const [intentos, setIntentos] = useState(0);
  const [bloqueadoHasta, setBloqueadoHasta] = useState(0);
  const [segundos, setSegundos] = useState(0);
  const [mensaje, setMensaje] = useState("");
  const [mensajeExito, setMensajeExito] = useState(aviso);
  const [enviando, setEnviando] = useState(false);

  // CAPTCHA
  const [captcha, setCaptcha] = useState({ captchaId: "", pregunta: "..." });

  // Flujo de recuperación de contraseña
  const [correoRecuperacion, setCorreoRecuperacion] = useState("");
  const [pasoRecuperacion, setPasoRecuperacion] = useState(1);
  const [codigoIngresado, setCodigoIngresado] = useState("");
  const [nuevaContrasena, setNuevaContrasena] = useState("");

  // Pide una nueva suma al servidor cada vez que "versionCaptcha" cambia
  const [versionCaptcha, setVersionCaptcha] = useState(0);
  const generarNuevoCaptcha = () => setVersionCaptcha((v) => v + 1);

  useEffect(() => {
    let activo = true;
    api("/auth/captcha")
      .then((respuesta) => activo && setCaptcha(respuesta.datos))
      .catch((error) => {
        if (!activo) return;
        setCaptcha({ captchaId: "", pregunta: "—" });
        setMensaje(error.message);
      });
    return () => { activo = false; };
  }, [versionCaptcha]);

  // Cuenta regresiva del bloqueo (solo visual)
  const bloqueado = segundos > 0;
  useEffect(() => {
    if (!bloqueadoHasta) return undefined;
    const actualizar = () => {
      const restantes = Math.max(0, Math.ceil((bloqueadoHasta - Date.now()) / 1000));
      setSegundos(restantes);
      if (restantes === 0) {
        setIntentos(0);
        setBloqueadoHasta(0);
      }
    };
    actualizar();
    const intervalo = window.setInterval(actualizar, 1000);
    return () => window.clearInterval(intervalo);
  }, [bloqueadoHasta]);

  // Manejador del submit de inicio de sesión
  async function manejarIngreso(e) {
    e.preventDefault();
    setMensaje("");
    setMensajeExito("");

    if (bloqueado) {
      setMensaje(`Sistema bloqueado. Por favor espera ${segundos} segundos.`);
      return;
    }

    setEnviando(true);
    try {
      const respuesta = await api("/auth/login", {
        metodo: "POST",
        cuerpo: {
          usuario: usuario.trim(),
          contrasena,
          captchaId: captcha.captchaId,
          captchaRespuesta: respuestaCaptcha.trim(),
        },
      });
      // Éxito: guardamos el token 
      guardarToken(respuesta.datos.token);
      alIngresar(respuesta.datos.usuario);
    } catch (error) {
      if (error.estado === 429) {
        // El servidor bloqueó el acceso: mostramos cuántos segundos faltan
        setIntentos(MAX_INTENTOS);
        setBloqueadoHasta(Date.now() + (error.extra.segundosRestantes || 30) * 1000);
        setMensaje(`¡Has superado el límite de ${MAX_INTENTOS} intentos! El acceso está bloqueado durante ${error.extra.segundosRestantes || 30} segundos.`);
      } else {
        if (typeof error.extra.intentosRestantes === "number") {
          setIntentos(MAX_INTENTOS - error.extra.intentosRestantes);
        }
        setMensaje(error.message);
      }
      setRespuestaCaptcha("");
      generarNuevoCaptcha();
    } finally {
      setEnviando(false);
    }
  }

  // Paso 1 de recuperación: el servidor genera y envía el código
  async function manejarEnviarCodigo(e) {
    e.preventDefault();
    setMensaje("");
    setEnviando(true);
    try {
      const respuesta = await api("/auth/recuperar/solicitar", {
        metodo: "POST",
        cuerpo: { correo: correoRecuperacion.trim() },
      });
      setPasoRecuperacion(2);
      // codigoDemo solo llega cuando el servidor está en MODO_DEMO
      const demo = respuesta.datos?.codigoDemo;
      setMensajeExito(
        demo
          ? `Modo demostración: tu código es [ ${demo} ]. En producción llegaría a tu correo.`
          : "Si el correo está registrado, recibirás un código de verificación. Ingrésalo a continuación."
      );
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setEnviando(false);
    }
  }

  // Paso 2 de recuperación: validar el código y cambiar la contraseña
  async function manejarConfirmarNuevaClave(e) {
    e.preventDefault();
    setMensaje("");
    setEnviando(true);
    try {
      await api("/auth/recuperar/confirmar", {
        metodo: "POST",
        cuerpo: { correo: correoRecuperacion.trim(), codigo: codigoIngresado.trim(), nuevaContrasena },
      });
      setMensajeExito("¡Contraseña restablecida con éxito! Ya puedes iniciar sesión con tu nueva contraseña.");
      setVista("login");
      setPasoRecuperacion(1);
      setCodigoIngresado("");
      setNuevaContrasena("");
      generarNuevoCaptcha();
    } catch (error) {
      const detalle = error.extra?.errores?.map((x) => x.mensaje).join(" ");
      setMensaje(detalle || error.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 p-4">
      <section className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-9 border-t-4 border-amber-400">
        
        {/* Logo oficial LBV sin fondo blanco */}
        <div className="flex justify-center mb-3">
          <img
            src="/logo_lbv.png"
            alt="Logo LBV"
            className="h-28 w-auto object-contain drop-shadow-md transition hover:scale-105 duration-200"
          />
        </div>

        <p className="text-center text-xs font-bold uppercase tracking-widest text-blue-900">
          Legión de la Buena Voluntad
        </p>
        <h1 className="mt-1 text-center text-2xl font-black text-slate-800">
          {vista === "login" ? "Acceso al Sistema" : "Recuperar Contraseña"}
        </h1>
        <p className="mt-1 text-center text-xs text-slate-500">
          {vista === "login"
            ? "Gestión de Voluntariado y Proyectos Sociales"
            : "Sigue los pasos para restablecer tu cuenta"}
        </p>

        {/* Mensajes de error o éxito */}
        {mensaje && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
            ⚠️ {mensaje}
          </div>
        )}
        {mensajeExito && (
          <div role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
            ✅ {mensajeExito}
          </div>
        )}

        {vista === "login" ? (
          <form onSubmit={manejarIngreso} className="mt-6 space-y-4">
            
            {/* Campo Usuario */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                Usuario
              </label>
              <input
                type="text"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                autoComplete="username"
                required
                disabled={bloqueado}
                className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                placeholder="ej: admin, coordinador, voluntario"
              />
            </div>

            {/* Campo Contraseña */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                Contraseña
              </label>
              <input
                type="password"
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                autoComplete="current-password"
                required
                disabled={bloqueado}
                className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                placeholder="Ingresa tu contraseña"
              />
            </div>

            {/* Verificación CAPTCHA dinámico */}
            <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-900 flex items-center gap-1">
                  🛡️ Verificación CAPTCHA
                </span>
                <button
                  type="button"
                  onClick={() => { setRespuestaCaptcha(""); generarNuevoCaptcha(); }}
                  title="Generar otro código"
                  className="text-xs font-bold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer"
                >
                  🔄 Cambiar
                </button>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-blue-950">
                ¿Cuánto es <span className="bg-amber-300 px-2 py-0.5 rounded text-blue-950 font-black">{captcha.pregunta}</span> ?
              </p>
              <input
                type="text"
                inputMode="numeric"
                value={respuestaCaptcha}
                onChange={(e) => setRespuestaCaptcha(e.target.value)}
                required
                disabled={bloqueado}
                className="mt-2 w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                placeholder="Escribe el resultado de la suma"
              />
            </div>

            {/* Estado de bloqueo y contador de intentos */}
            {bloqueado ? (
              <div className="rounded-xl border border-red-300 bg-red-100 p-3 text-center text-xs font-bold text-red-800">
                ⏳ Acceso bloqueado. Espera {segundos} segundos para reintentar.
              </div>
            ) : (
              <div className="flex justify-between items-center text-xs text-slate-500">
                <span>Intentos fallidos: <strong className={intentos > 0 ? "text-amber-600 font-bold" : ""}>{intentos} / 3</strong></span>
                <span className="text-slate-400">Bloqueo: 30s</span>
              </div>
            )}

            {/* Botón de Ingreso */}
            <button
              type="submit"
              disabled={bloqueado || enviando}
              className="w-full rounded-xl bg-blue-900 px-4 py-3 text-sm font-bold text-amber-300 shadow-md transition hover:bg-blue-800 hover:text-white disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {enviando ? "Verificando..." : "Iniciar Sesión"}
            </button>

            {/* Enlace de recuperación */}
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setVista("recuperar");
                  setMensaje("");
                  setMensajeExito("");
                }}
                className="text-xs font-semibold text-blue-800 hover:text-blue-950 hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            {/* Panel de ayuda académica para evaluación (3er Semestre) */}
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-slate-600">
              <p className="font-bold text-amber-900 mb-1">💡 Cuentas de prueba para calificar:</p>
              <div className="grid grid-cols-1 gap-1">
                <button
                  type="button"
                  onClick={() => { setUsuario("admin"); setContrasena("Admin123!"); }}
                  className="text-left hover:text-blue-800 hover:underline"
                >
                  • <strong>admin</strong> / Admin123! (Rol: <span className="font-semibold text-blue-900">Administrador</span>)
                </button>
                <button
                  type="button"
                  onClick={() => { setUsuario("coordinador"); setContrasena("Coord123!"); }}
                  className="text-left hover:text-blue-800 hover:underline"
                >
                  • <strong>coordinador</strong> / Coord123! (Rol: <span className="font-semibold text-blue-900">Coordinador</span>)
                </button>
                <button
                  type="button"
                  onClick={() => { setUsuario("voluntario"); setContrasena("Volunt123!"); }}
                  className="text-left hover:text-blue-800 hover:underline"
                >
                  • <strong>voluntario</strong> / Volunt123! (Rol: <span className="font-semibold text-blue-900">Voluntario</span>)
                </button>
              </div>
            </div>

          </form>
        ) : (
          /* Vista de Recuperación de contraseña */
          <div className="mt-6">
            {pasoRecuperacion === 1 ? (
              <form onSubmit={manejarEnviarCodigo} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                    Correo electrónico registrado
                  </label>
                  <input
                    type="email"
                    value={correoRecuperacion}
                    onChange={(e) => setCorreoRecuperacion(e.target.value)}
                    required
                    placeholder="ej: usuario@lbv.org"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Enviaremos un código de seguridad para confirmar tu identidad.
                </p>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-blue-900 px-4 py-3 text-sm font-bold text-amber-300 shadow-md hover:bg-blue-800"
                >
                  Enviar Código de Verificación
                </button>
              </form>
            ) : (
              <form onSubmit={manejarConfirmarNuevaClave} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                    Código de 4 dígitos
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={codigoIngresado}
                    onChange={(e) => setCodigoIngresado(e.target.value)}
                    required
                    placeholder="ej: 4821"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center text-lg font-bold tracking-widest outline-none focus:border-blue-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                    Nueva contraseña
                  </label>
                  <input
                    type="password"
                    value={nuevaContrasena}
                    onChange={(e) => setNuevaContrasena(e.target.value)}
                    required
                    placeholder="Mínimo 8, con mayúscula, minúscula y número"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-700"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-blue-950 shadow-md hover:bg-amber-500"
                >
                  Actualizar Contraseña
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                setVista("login");
                setPasoRecuperacion(1);
                setMensaje("");
                setMensajeExito("");
              }}
              className="mt-4 w-full py-2 text-xs font-bold text-slate-600 hover:text-blue-900 hover:underline"
            >
              ← Volver al inicio de sesión
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

export default Login;
