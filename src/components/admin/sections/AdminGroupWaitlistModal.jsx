import { useMemo, useState } from "react";
import { phoneCountries } from "../../../lib/phoneCountries";

const initialForm = {
  source: "direct",
  leadId: "",
  studentId: "",
  name: "",
  email: "",
  phone: "",
  countryCode: "PE",
  notes: "",
};

function entryName(entry) {
  return entry.student
    ? `${entry.student.firstName} ${entry.student.lastName}`
    : entry.name || entry.lead?.name || "Contacto";
}

export default function AdminGroupWaitlistModal({ group, students, leads, onClose, onAdd, onRemove, onStartEnrollment }) {
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const selectedLead = useMemo(() => leads.find((lead) => lead.id === form.leadId), [leads, form.leadId]);
  const selectedStudent = useMemo(() => students.find((student) => student.id === form.studentId), [students, form.studentId]);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const selected = form.source === "lead" ? selectedLead : form.source === "student" ? selectedStudent : null;
      await onAdd(group.id, {
        leadId: form.source === "lead" ? form.leadId : "",
        studentId: form.source === "student" ? form.studentId : "",
        name: selected ? selected.name || `${selected.firstName} ${selected.lastName}` : form.name,
        email: selected?.email || form.email,
        phone: selected?.phone || form.phone,
        countryCode: selected?.countryCode || form.countryCode,
        notes: form.notes,
      });
      setForm(initialForm);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  const entries = group.waitlistEntries || [];
  const isFull = group.availableSeats <= 0 || group.capacityStatus === "FINISHED";

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/55 p-3 sm:p-5" role="dialog" aria-modal="true" aria-labelledby="waitlist-title">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="waitlist-title" className="text-xl font-bold text-slate-900">Lista de espera</h2>
            <p className="mt-1 text-sm text-slate-600">{group.course?.title} · {group.name}</p>
            <p className="mt-1 text-xs text-slate-500">{group.occupiedSeats}/{group.capacity} matriculados · {group.reservedSeats || 0} pagos por verificar · {group.availableSeats} cupos disponibles</p>
          </div>
          <button className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700" type="button" onClick={onClose}>Cerrar</button>
        </div>

        <form className="mt-5 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2 sm:p-4" onSubmit={submit}>
          <h3 className="font-semibold text-slate-900 sm:col-span-2">Agregar persona a la espera</h3>
          <label className="grid gap-1 text-sm font-semibold text-slate-700">
            Registrar desde
            <select className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" value={form.source} onChange={(event) => setForm({ ...initialForm, source: event.target.value })}>
              <option value="direct">Otro canal</option>
              <option value="lead">Interesado registrado</option>
              <option value="student">Alumno existente</option>
            </select>
          </label>
          {form.source === "lead" ? (
            <label className="grid gap-1 text-sm font-semibold text-slate-700">Interesado
              <select className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" required value={form.leadId} onChange={(event) => setForm((current) => ({ ...current, leadId: event.target.value }))}>
                <option value="">Selecciona interesado</option>
                {leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.name} · {lead.email || lead.phone}</option>)}
              </select>
            </label>
          ) : null}
          {form.source === "student" ? (
            <label className="grid gap-1 text-sm font-semibold text-slate-700">Alumno
              <select className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" required value={form.studentId} onChange={(event) => setForm((current) => ({ ...current, studentId: event.target.value }))}>
                <option value="">Selecciona alumno</option>
                {students.map((student) => <option key={student.id} value={student.id}>{student.firstName} {student.lastName} · {student.email}</option>)}
              </select>
            </label>
          ) : null}
          {form.source === "direct" ? <>
            <label className="grid gap-1 text-sm font-semibold text-slate-700">Nombre
              <input className="rounded-lg border border-slate-300 px-3 py-2 font-normal" required value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
            </label>
            <label className="grid gap-1 text-sm font-semibold text-slate-700">Correo (opcional)
              <input className="rounded-lg border border-slate-300 px-3 py-2 font-normal" type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} />
            </label>
            <label className="grid gap-1 text-sm font-semibold text-slate-700">Teléfono / WhatsApp (opcional)
              <span className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-2">
                <select className="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-normal" aria-label="País del teléfono" value={form.countryCode} onChange={(event) => setForm((current) => ({ ...current, countryCode: event.target.value }))}>
                  {phoneCountries.map((country) => <option key={country.code} value={country.code}>{country.name} {country.dial}</option>)}
                </select>
                <input className="min-w-0 rounded-lg border border-slate-300 px-3 py-2 font-normal" inputMode="tel" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} />
              </span>
            </label>
          </> : null}
          <label className="grid gap-1 text-sm font-semibold text-slate-700 sm:col-span-2">Nota interna (opcional)
            <input className="rounded-lg border border-slate-300 px-3 py-2 font-normal" maxLength={1000} value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} />
          </label>
          {error ? <p className="text-sm text-rose-700 sm:col-span-2" role="alert">{error}</p> : null}
          <div className="sm:col-span-2 sm:text-right">
            <button className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 sm:w-auto" type="submit" disabled={saving || (form.source === "lead" && !form.leadId) || (form.source === "student" && !form.studentId)}>
              {saving ? "Guardando..." : "Agregar a la lista"}
            </button>
          </div>
        </form>

        <div className="mt-5 space-y-2">
          <h3 className="font-semibold text-slate-900">Personas registradas ({entries.filter((entry) => ["WAITING", "OFFERED"].includes(entry.status)).length})</h3>
          {entries.filter((entry) => entry.status !== "REMOVED").map((entry) => (
            <article className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3" key={entry.id}>
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{entry.position ? `${entry.position}. ` : ""}{entryName(entry)}</p>
                <p className="break-all text-sm text-slate-600">{entry.student?.user?.email || entry.email || "Sin correo"}{entry.phone ? ` · ${entry.phone}` : ""}</p>
                <p className="mt-0.5 text-xs text-slate-500">{entry.status === "OFFERED" ? "Inscripción en proceso" : entry.status === "ENROLLED" ? "Matriculado" : "En espera"} · {new Date(entry.createdAt).toLocaleDateString("es-PE")}</p>
                {entry.notes ? <p className="mt-1 text-xs text-slate-500">{entry.notes}</p> : null}
              </div>
              <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                {entry.status === "WAITING" && !isFull ? <button className="flex-1 rounded-lg bg-cyan-700 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-800 sm:flex-none" type="button" onClick={() => onStartEnrollment(entry)}>Iniciar inscripción</button> : null}
                {entry.status !== "ENROLLED" ? <button className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 sm:flex-none" type="button" onClick={() => onRemove(group.id, entry, entry.status === "REMOVED" ? "WAITING" : "REMOVED")}>{entry.status === "REMOVED" ? "Reactivar" : "Retirar"}</button> : null}
              </div>
            </article>
          ))}
          {!entries.filter((entry) => entry.status !== "REMOVED").length ? <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">Aún no hay personas en espera.</p> : null}
        </div>
      </div>
    </div>
  );
}
