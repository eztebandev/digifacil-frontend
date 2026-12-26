import { useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import { api } from "../lib/api";
import { phoneCountries } from "../lib/phoneCountries";

const initialForm = {
  name: "",
  phone: "",
  countryCode: "PE",
  email: "",
  preferredSchedule: "",
  courseId: "",
  consent: false,
  website: "",
};

function getAttribution(capturePoint) {
  const params = new URLSearchParams(window.location.search);
  let referrer = "";
  try {
    referrer = document.referrer ? new URL(document.referrer).host : "";
  } catch {
    referrer = "";
  }
  return {
    source: params.get("utm_source") || referrer || "website",
    medium: params.get("utm_medium") || "",
    campaign: params.get("utm_campaign") || "",
    referrer: document.referrer || "",
    landingPath: `${window.location.pathname}${window.location.search}`,
    capturePoint,
  };
}

export default function LeadCaptureForm({ course = null, courses = [], capturePoint = "website" }) {
  const [form, setForm] = useState(() => ({ ...initialForm, courseId: course?.id || "" }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [leadId, setLeadId] = useState("");

  const selectedCourse = course || courses.find((item) => item.id === form.courseId) || null;

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const result = await api.createLead({
        name: form.name,
        phone: form.phone,
        countryCode: form.countryCode,
        email: form.email,
        preferredSchedule: form.preferredSchedule,
        courseId: course?.id || form.courseId || null,
        consent: form.consent,
        website: form.website,
        ...getAttribution(capturePoint),
      });
      setLeadId(result.id || "recibida");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  if (leadId) {
    const message = `Hola, soy ${form.name}. Acabo de dejar una consulta${selectedCourse ? ` sobre el curso ${selectedCourse.title}` : ""}. Código de consulta: ${leadId}.`;
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4" role="status">
        <p className="font-semibold text-emerald-800">¡Gracias! Guardamos tu interés y pronto te contactaremos.</p>
        <a
          className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          href={`https://wa.me/51945299119?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
        >
          <FaWhatsapp />
          Continuar por WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form className="grid gap-3" onSubmit={submit}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Nombre <span className="sr-only">(obligatorio)</span>
          <input
            className="min-w-0 rounded-lg border border-slate-300 px-3 py-2 font-normal outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            autoComplete="name"
            maxLength={120}
            required
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium text-slate-700 sm:col-span-2">
          WhatsApp o teléfono <span className="sr-only">(obligatorio)</span>
          <span className="grid min-w-0 grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)] gap-2">
            <select
              className="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm font-normal outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              aria-label="País del teléfono"
              value={form.countryCode}
              onChange={(event) => update("countryCode", event.target.value)}
            >
              {phoneCountries.map((item) => <option key={item.code} value={item.code}>{item.name} {item.dial}</option>)}
            </select>
            <input
              className="min-w-0 rounded-lg border border-slate-300 px-3 py-2 font-normal outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              autoComplete="tel-national"
              inputMode="tel"
              maxLength={40}
              placeholder="Número"
              required
              value={form.phone}
              onChange={(event) => update("phone", event.target.value)}
            />
          </span>
        </label>
      </div>

      <label className="grid gap-1 text-sm font-medium text-slate-700">
        Correo (opcional)
        <input
          className="min-w-0 rounded-lg border border-slate-300 px-3 py-2 font-normal outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
          type="email"
          autoComplete="email"
          maxLength={254}
          value={form.email}
          onChange={(event) => update("email", event.target.value)}
        />
      </label>

      {course ? (
        <p className="text-sm text-slate-600">Curso de interés: <span className="font-semibold text-slate-800">{course.title}</span></p>
      ) : courses.length ? (
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Curso de interés (opcional)
          <select
            className="min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            value={form.courseId}
            onChange={(event) => update("courseId", event.target.value)}
          >
            <option value="">Aún no lo sé / quiero orientación</option>
            {courses.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </label>
      ) : null}

      <label className="grid gap-1 text-sm font-medium text-slate-700">
        Grupo, fecha u horario que te interesa (opcional)
        <textarea
          className="min-h-20 min-w-0 resize-y rounded-lg border border-slate-300 px-3 py-2 font-normal outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
          maxLength={500}
          placeholder="Por ejemplo: grupo de noche o próxima fecha disponible"
          value={form.preferredSchedule}
          onChange={(event) => update("preferredSchedule", event.target.value)}
        />
      </label>

      <label className="absolute left-[-10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        Sitio web
        <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(event) => update("website", event.target.value)} />
      </label>

      <label className="flex items-start gap-2 text-xs leading-5 text-slate-600">
        <input
          className="mt-1 accent-cyan-600"
          type="checkbox"
          required
          checked={form.consent}
          onChange={(event) => update("consent", event.target.checked)}
        />
        Acepto que DigiFácil use estos datos para responder a mi consulta y contactarme sobre el curso.
      </label>

      {error ? <p className="text-sm text-rose-700" role="alert">{error}</p> : null}
      <button
        className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-wait disabled:opacity-60"
        type="submit"
        disabled={saving}
      >
        {saving ? "Enviando..." : "Solicitar información"}
      </button>
    </form>
  );
}
