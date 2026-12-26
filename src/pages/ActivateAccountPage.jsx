import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";

export default function ActivateAccountPage() {
  const token = new URLSearchParams(window.location.search).get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("El enlace de activación no contiene un token válido.");
      return;
    }
    if (password.length < 10) {
      setError("La contraseña debe tener al menos 10 caracteres.");
      return;
    }
    if (password !== confirmation) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setSaving(true);
    try {
      await api.activateAccount({ token, password });
      setSuccess(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-cyan-50 via-white to-emerald-50 p-4">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-cyan-700">DigiFácil</p>
        <h1 className="mt-2 text-2xl font-black text-slate-900">Activa tu acceso</h1>
        {success ? (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="font-semibold text-emerald-800">Tu contraseña quedó configurada.</p>
            <Link className="mt-3 inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700" to="/intranet/login">
              Ir al inicio de sesión
            </Link>
          </div>
        ) : (
          <form className="mt-5 space-y-3" onSubmit={submit}>
            <label className="grid gap-1 text-sm font-medium text-slate-700">
              Nueva contraseña
              <input className="rounded-lg border border-slate-300 px-3 py-2" type="password" autoComplete="new-password" minLength={10} required value={password} onChange={(event) => setPassword(event.target.value)} />
            </label>
            <label className="grid gap-1 text-sm font-medium text-slate-700">
              Repite la contraseña
              <input className="rounded-lg border border-slate-300 px-3 py-2" type="password" autoComplete="new-password" minLength={10} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
            </label>
            <p className="text-xs text-slate-500">Usa al menos 10 caracteres. El enlace vence a las 48 horas y solo se puede usar una vez.</p>
            {error ? <p className="text-sm text-rose-700" role="alert">{error}</p> : null}
            <button className="w-full rounded-xl bg-slate-900 px-4 py-2.5 font-semibold text-white hover:bg-slate-700 disabled:opacity-60" type="submit" disabled={saving}>
              {saving ? "Guardando..." : "Activar cuenta"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
