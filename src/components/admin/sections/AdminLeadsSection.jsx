import { useMemo, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";

const statusOptions = [
  { value: "NEW", label: "Nuevo" },
  { value: "CONTACTED", label: "Contactado" },
  { value: "QUALIFIED", label: "Calificado" },
  { value: "CONVERTED", label: "Convertido" },
  { value: "LOST", label: "No interesado" },
];

function toLocalDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

function whatsappNumber(phone) {
  return String(phone || "").replace(/\D/g, "");
}

function statusLabel(value) {
  return statusOptions.find((item) => item.value === value)?.label || value;
}

function LeadCard({ lead, onSave, onCreateEnrollment }) {
  const [status, setStatus] = useState(lead.status);
  const [notes, setNotes] = useState(lead.notes || "");
  const [followUpAt, setFollowUpAt] = useState(toLocalDateTime(lead.followUpAt));
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await onSave(lead.id, {
        status,
        notes,
        followUpAt: followUpAt ? new Date(followUpAt).toISOString() : null,
      });
    } finally {
      setSaving(false);
    }
  }

  const message = `Hola ${lead.name}, te contactamos por tu interés${lead.course?.title ? ` en ${lead.course.title}` : " en DigiFácil"}.`;
  const sourceLabel = [lead.source, lead.medium, lead.campaign].filter(Boolean).join(" / ");

  return (
    <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900">{lead.name}</h3>
          <p className="mt-1 break-all text-sm text-slate-600 sm:break-words">
            {lead.phone}{lead.email ? ` · ${lead.email}` : ""}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Recibido: {new Date(lead.createdAt).toLocaleString("es-PE")}
          </p>
        </div>
        <a
          className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 sm:w-auto"
          href={`https://wa.me/${whatsappNumber(lead.normalizedPhone || lead.phone)}?text=${encodeURIComponent(`${message} Código: ${lead.id}`)}`}
          target="_blank"
          rel="noreferrer"
        >
          <FaWhatsapp />
          Abrir WhatsApp
        </a>
        <button
          className="w-full shrink-0 rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm font-semibold text-cyan-800 hover:bg-cyan-100 sm:w-auto"
          type="button"
          onClick={() => onCreateEnrollment(lead)}
        >
          Registrar inscripción
        </button>
      </div>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Curso</dt>
          <dd className="mt-1 text-slate-800">{lead.course?.title || "Orientación general"}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Grupo / fecha / horario</dt>
          <dd className="mt-1 whitespace-pre-wrap text-slate-800">{lead.preferredSchedule || "Sin preferencia indicada"}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Origen</dt>
          <dd className="mt-1 break-words text-slate-800">{sourceLabel || "Sitio web"}</dd>
          {lead.capturePoint ? <p className="mt-0.5 text-xs text-slate-500">Formulario: {lead.capturePoint}</p> : null}
          {lead.referrer ? <p className="mt-0.5 break-all text-xs text-slate-500">Referente: {lead.referrer}</p> : null}
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Página de entrada</dt>
          <dd className="mt-1 break-all text-slate-700">{lead.landingPath || "-"}</dd>
        </div>
      </dl>

      {lead.relatedInquiries?.length ? (
        <details className="mt-4 rounded-xl border border-cyan-200 bg-cyan-50 p-3">
          <summary className="cursor-pointer text-sm font-semibold text-cyan-900">
            {lead.relatedInquiries.length} consulta{lead.relatedInquiries.length === 1 ? "" : "s"} relacionada{lead.relatedInquiries.length === 1 ? "" : "s"}
          </summary>
          <div className="mt-2 space-y-2">
            {lead.relatedInquiries.map((inquiry) => (
              <div className="rounded-lg bg-white/80 p-2 text-xs text-slate-700" key={inquiry.id}>
                <p className="font-semibold">{inquiry.course?.title || "Orientación general"}</p>
                <p className="mt-0.5">
                  {new Date(inquiry.createdAt).toLocaleString("es-PE")} · {statusLabel(inquiry.status)} · coincide por {inquiry.matchingFields.join(" y ")}
                </p>
                {inquiry.campaign ? <p className="mt-0.5">Campaña: {inquiry.campaign}</p> : null}
              </div>
            ))}
          </div>
        </details>
      ) : null}

      <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-semibold text-slate-700">
          Seguimiento
          <select className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" value={status} onChange={(event) => setStatus(event.target.value)}>
            {statusOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold text-slate-700">
          Próximo contacto
          <input className="rounded-lg border border-slate-300 px-3 py-2 font-normal" type="datetime-local" value={followUpAt} onChange={(event) => setFollowUpAt(event.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-semibold text-slate-700 sm:col-span-2">
          Notas internas
          <textarea className="min-h-20 rounded-lg border border-slate-300 px-3 py-2 font-normal" maxLength={5000} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Resumen de la conversación o siguiente paso" />
        </label>
        <div className="sm:col-span-2 sm:text-right">
          <button className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60 sm:w-auto" type="button" onClick={save} disabled={saving}>
            {saving ? "Guardando..." : "Guardar seguimiento"}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function AdminLeadsSection({ leads, onSave, onCreateEnrollment }) {
  const [filter, setFilter] = useState("ALL");
  const filteredLeads = useMemo(
    () => filter === "ALL" ? leads : leads.filter((lead) => lead.status === filter),
    [filter, leads],
  );
  const newCount = leads.filter((lead) => lead.status === "NEW").length;

  return (
    <section className="rounded-3xl border border-slate-200/70 bg-white/90 p-4 shadow-sm shadow-cyan-100/50 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Interesados</h2>
          <p className="mt-1 text-sm text-slate-600">{leads.length} consultas · {newCount} nuevas</p>
        </div>
        <label className="grid w-full gap-1 text-xs font-semibold text-slate-600 sm:w-auto">
          Filtrar por estado
          <select className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:w-auto" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="ALL">Todos</option>
            {statusOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
      </div>
      {filteredLeads.length ? (
        <div className="space-y-3">
          {filteredLeads.map((lead) => <LeadCard key={lead.id} lead={lead} onSave={onSave} onCreateEnrollment={onCreateEnrollment} />)}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
          {leads.length ? "No hay interesados con este estado." : "Todavía no hay consultas recibidas desde la web."}
        </p>
      )}
    </section>
  );
}
