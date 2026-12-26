import { useEffect, useMemo, useState } from "react";
import { FaFileAlt, FaPlus, FaRegCheckCircle } from "react-icons/fa";
import { phoneCountries } from "../../../lib/phoneCountries";

const statusLabels = {
  PENDING_PAYMENT: "Pendiente de pago",
  PAYMENT_REPORTED: "Comprobante adjunto · verificar",
  CONFIRMED: "Pago confirmado",
  REJECTED: "Rechazado",
  CANCELLED: "Cancelado",
};

function toLocalInput(value) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

function splitName(value = "") {
  const [firstName, ...rest] = value.trim().split(/\s+/);
  return { firstName: firstName || "", lastName: rest.join(" ") };
}

function statusClass(status) {
  if (status === "CONFIRMED") return "bg-emerald-100 text-emerald-800";
  if (status === "REJECTED" || status === "CANCELLED") return "bg-rose-100 text-rose-800";
  if (status === "PAYMENT_REPORTED") return "bg-amber-100 text-amber-900";
  return "bg-slate-100 text-slate-700";
}

function EnrollmentCard({ order, onSavePayment, onUploadProof, onViewProof, onConfirm, onReject, onResendAccess }) {
  const [method, setMethod] = useState(order.paymentMethod);
  const [reference, setReference] = useState(order.paymentReference || "");
  const [paidAt, setPaidAt] = useState(toLocalInput(order.paidAt));
  const [amount, setAmount] = useState(String(order.amount));
  const [notes, setNotes] = useState(order.notes || "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setMethod(order.paymentMethod);
    setReference(order.paymentReference || "");
    setPaidAt(toLocalInput(order.paidAt));
    setAmount(String(order.amount));
    setNotes(order.notes || "");
  }, [order.id, order.paymentMethod, order.paymentReference, order.paidAt, order.amount, order.notes]);

  async function savePayment() {
    setSaving(true);
    try {
      await onSavePayment(order.id, {
        paymentMethod: method,
        paymentReference: reference,
        paidAt: paidAt ? new Date(paidAt).toISOString() : null,
        amount: Number(amount),
        notes,
      });
    } finally {
      setSaving(false);
    }
  }

  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      await onUploadProof(order.id, file);
    } finally {
      setUploading(false);
    }
  }

  const studentName = order.student
    ? `${order.student.firstName} ${order.student.lastName}`
    : `${order.customerFirstName} ${order.customerLastName}`;
  const canEditPayment = !["CONFIRMED", "REJECTED", "CANCELLED"].includes(order.status);

  return (
    <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold text-slate-900">{studentName}</h3>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(order.status)}`}>{statusLabels[order.status] || order.status}</span>
          </div>
          <p className="mt-1 break-all text-sm text-slate-600 sm:break-words">{order.student?.user?.email || order.customerEmail}</p>
          <p className="mt-1 text-xs text-slate-500">Creada: {new Date(order.createdAt).toLocaleString("es-PE")}</p>
        </div>
        <div className="text-left sm:text-right">
          <p className="font-bold text-slate-900">{order.currency} {Number(order.amount).toFixed(2)}</p>
          <p className="text-sm text-slate-600">{order.paymentMethod === "YAPE" ? "Yape" : "Transferencia"}</p>
        </div>
      </div>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Curso y grupo</dt>
          <dd className="mt-1 text-slate-800">{order.group.course.title} · {order.group.name}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Origen</dt>
          <dd className="mt-1 text-slate-800">{order.lead ? `Interesado ${order.lead.name}` : "Registro directo"}</dd>
        </div>
      </dl>

      {canEditPayment ? (
        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-semibold text-slate-700">
            Método
            <select className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" value={method} onChange={(event) => setMethod(event.target.value)}>
              <option value="YAPE">Yape</option>
              <option value="BANK_TRANSFER">Transferencia bancaria</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold text-slate-700">
            Monto ({order.currency})
            <input className="rounded-lg border border-slate-300 px-3 py-2 font-normal" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-semibold text-slate-700">
            Fecha del pago
            <input className="rounded-lg border border-slate-300 px-3 py-2 font-normal" type="datetime-local" value={paidAt} onChange={(event) => setPaidAt(event.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-semibold text-slate-700">
            Código de operación (opcional)
            <input className="rounded-lg border border-slate-300 px-3 py-2 font-normal" maxLength={160} value={reference} onChange={(event) => setReference(event.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-semibold text-slate-700 sm:col-span-2">
            Nota interna
            <textarea className="min-h-16 rounded-lg border border-slate-300 px-3 py-2 font-normal" maxLength={5000} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </label>
          <button className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 sm:w-auto" type="button" onClick={savePayment} disabled={saving}>
            {saving ? "Guardando..." : "Guardar datos de pago"}
          </button>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        {order.paymentProofPath ? (
          <button className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm font-semibold text-cyan-800 hover:bg-cyan-100 sm:w-auto" type="button" onClick={() => onViewProof(order)}>
            <FaFileAlt />
            Ver comprobante
          </button>
        ) : null}
        {canEditPayment ? (
          <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:w-auto">
            {uploading ? "Subiendo..." : order.paymentProofPath ? "Reemplazar comprobante" : "Adjuntar comprobante"}
            <input className="hidden" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={upload} disabled={uploading} />
          </label>
        ) : null}
        {canEditPayment ? (
          <button className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-700 sm:w-auto" type="button" onClick={() => onConfirm(order)}>
            <FaRegCheckCircle />
            Confirmar pago y matricular
          </button>
        ) : null}
        {canEditPayment ? (
          <button className="w-full rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 sm:w-auto" type="button" onClick={() => onReject(order)}>
            Rechazar
          </button>
        ) : null}
        {order.status === "CONFIRMED" && order.student && !order.student.user.isActive ? (
          <button className="w-full rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100 sm:w-auto" type="button" onClick={() => onResendAccess(order)}>
            Reenviar acceso por correo
          </button>
        ) : null}
      </div>
      {order.status === "CONFIRMED" ? (
        <p className="mt-3 text-xs text-slate-600">
          {order.student?.user?.isActive ? "Cuenta activa" : `Acceso por correo: ${order.accessEmailStatus || "pendiente"}${order.accessEmailError ? ` · ${order.accessEmailError}` : ""}`}
        </p>
      ) : null}
    </article>
  );
}

const blankForm = {
  leadId: "",
  studentId: "",
  waitlistEntryId: "",
  groupId: "",
  customerFirstName: "",
  customerLastName: "",
  customerEmail: "",
  customerPhone: "",
  customerCountryCode: "PE",
  paymentMethod: "YAPE",
  amount: "",
  currency: "PEN",
  paymentReference: "",
  paidAt: "",
  notes: "",
};

export default function AdminEnrollmentsSection({ orders, groups, students, leads, initialLeadId, initialWaitlistId, onCreate, onSavePayment, onUploadProof, onViewProof, onConfirm, onReject, onResendAccess }) {
  const [showForm, setShowForm] = useState(Boolean(initialLeadId || initialWaitlistId));
  const [form, setForm] = useState(blankForm);
  const [proofFile, setProofFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const selectedGroup = useMemo(() => groups.find((group) => group.id === form.groupId), [groups, form.groupId]);
  const selectedStudent = useMemo(() => students.find((student) => student.id === form.studentId), [students, form.studentId]);

  useEffect(() => {
    if (!initialLeadId || !leads.length || !groups.length) return;
    const lead = leads.find((item) => item.id === initialLeadId);
    if (!lead || form.leadId === initialLeadId) return;
    const relatedGroup = lead.courseId ? groups.find((group) => group.courseId === lead.courseId) : null;
    const nameParts = splitName(lead.name);
    setForm((current) => ({
      ...current,
      leadId: lead.id,
      groupId: relatedGroup?.id || current.groupId,
      customerFirstName: nameParts.firstName,
      customerLastName: nameParts.lastName,
      customerEmail: lead.email || "",
      customerPhone: lead.phone || "",
      customerCountryCode: lead.countryCode || "PE",
      amount: relatedGroup ? String(relatedGroup.course.priceAmount || "") : current.amount,
      currency: relatedGroup?.course.currency || current.currency,
      notes: lead.preferredSchedule ? `Preferencia: ${lead.preferredSchedule}` : current.notes,
    }));
  }, [initialLeadId, leads, groups, form.leadId]);

  useEffect(() => {
    if (!initialWaitlistId || !groups.length) return;
    const group = groups.find((item) => item.waitlistEntries?.some((entry) => entry.id === initialWaitlistId));
    const entry = group?.waitlistEntries?.find((item) => item.id === initialWaitlistId);
    if (!group || !entry || !["WAITING", "OFFERED"].includes(entry.status) || form.waitlistEntryId === entry.id) return;
    const personName = entry.student
      ? `${entry.student.firstName} ${entry.student.lastName}`
      : entry.name || entry.lead?.name || "";
    const [firstName, ...rest] = personName.trim().split(/\s+/);
    setForm((current) => ({
      ...current,
      leadId: entry.leadId || "",
      studentId: entry.studentId || "",
      waitlistEntryId: entry.id,
      groupId: group.id,
      customerFirstName: firstName || "",
      customerLastName: rest.join(" ") || "Pendiente",
      customerEmail: entry.student?.user?.email || entry.email || entry.lead?.email || "",
      customerPhone: entry.phone || entry.lead?.phone || "",
      customerCountryCode: entry.countryCode || entry.lead?.countryCode || "PE",
      amount: String(group.course?.priceAmount || ""),
      currency: group.course?.currency || current.currency,
      notes: entry.notes || current.notes,
    }));
  }, [initialWaitlistId, groups, form.waitlistEntryId]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function chooseLead(leadId) {
    const lead = leads.find((item) => item.id === leadId);
    if (!lead) {
      update("leadId", "");
      return;
    }
    const relatedGroup = lead.courseId ? groups.find((group) => group.courseId === lead.courseId) : null;
    const nameParts = splitName(lead.name);
    setForm((current) => ({
      ...current,
      leadId,
      studentId: "",
      waitlistEntryId: "",
      groupId: relatedGroup?.id || current.groupId,
      customerFirstName: nameParts.firstName,
      customerLastName: nameParts.lastName,
      customerEmail: lead.email || "",
      customerPhone: lead.phone || "",
      customerCountryCode: lead.countryCode || "PE",
      amount: relatedGroup ? String(relatedGroup.course.priceAmount || "") : current.amount,
      currency: relatedGroup?.course.currency || current.currency,
      notes: lead.preferredSchedule ? `Preferencia: ${lead.preferredSchedule}` : current.notes,
    }));
  }

  function chooseGroup(groupId) {
    const group = groups.find((item) => item.id === groupId);
    setForm((current) => ({
      ...current,
      groupId,
      waitlistEntryId: "",
      amount: group ? String(group.course.priceAmount || "") : current.amount,
      currency: group?.course.currency || current.currency,
    }));
  }

  function chooseStudent(studentId) {
    const student = students.find((item) => item.id === studentId);
    setForm((current) => ({
      ...current,
      studentId,
      leadId: "",
      waitlistEntryId: "",
      customerFirstName: student?.firstName || current.customerFirstName,
      customerLastName: student?.lastName || current.customerLastName,
      customerEmail: student?.email || current.customerEmail,
      customerPhone: student?.phone || current.customerPhone,
      customerCountryCode: student?.countryCode || current.customerCountryCode,
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        amount: Number(form.amount),
        paidAt: form.paidAt ? new Date(form.paidAt).toISOString() : null,
      };
      const created = await onCreate(payload);
      setForm(blankForm);
      const attachedProof = proofFile;
      setProofFile(null);
      setShowForm(false);
      if (attachedProof) {
        try {
          await onUploadProof(created.id, attachedProof);
        } catch (uploadError) {
          setError(`La inscripción quedó registrada, pero no se pudo subir el comprobante. Adjunta el archivo desde la tarjeta: ${uploadError.message}`);
          setShowForm(true);
        }
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-3xl border border-slate-200/70 bg-white/90 p-4 shadow-sm shadow-cyan-100/50 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Inscripciones y pagos</h2>
          <p className="mt-1 text-sm text-slate-600">{orders.length} inscripciones · Yape y transferencia</p>
        </div>
        <button className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 sm:w-auto" type="button" onClick={() => setShowForm((visible) => !visible)}>
          <FaPlus />
          Nueva inscripción
        </button>
      </div>

      {showForm ? (
        <form className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2" onSubmit={submit}>
          <h3 className="text-base font-bold text-slate-900 sm:col-span-2">Registrar pago e inscripción</h3>
          <label className="grid min-w-0 gap-1 text-sm font-semibold text-slate-700">
            Interesado (opcional)
            <select className="min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" value={form.leadId} onChange={(event) => chooseLead(event.target.value)}>
              <option value="">Llegó por otro canal / sin interesado</option>
              {leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.name} · {lead.course?.title || "Orientación general"}</option>)}
            </select>
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-semibold text-slate-700">
            Alumno existente (opcional)
            <select className="min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" value={form.studentId} onChange={(event) => chooseStudent(event.target.value)}>
              <option value="">Crear cuenta nueva al confirmar el pago</option>
              {students.map((student) => <option key={student.id} value={student.id}>{student.firstName} {student.lastName} · {student.email}</option>)}
            </select>
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-semibold text-slate-700 sm:col-span-2">
            Grupo
            <select className="min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" required value={form.groupId} onChange={(event) => chooseGroup(event.target.value)}>
              <option value="">Selecciona el grupo</option>
              {groups.map((group) => <option key={group.id} value={group.id} disabled={group.availableSeats <= 0 || group.capacityStatus === "FINISHED"}>{group.course.title} · {group.name} · {group.availableSeats} cupos</option>)}
            </select>
          </label>
          {form.waitlistEntryId ? <p className="rounded-lg bg-cyan-50 p-3 text-sm text-cyan-900 sm:col-span-2">Esta inscripción viene de la lista de espera del grupo seleccionado.</p> : null}

          {!form.studentId ? (
            <>
              <label className="grid min-w-0 gap-1 text-sm font-semibold text-slate-700">
                Nombres
                <input className="min-w-0 rounded-lg border border-slate-300 px-3 py-2 font-normal" required value={form.customerFirstName} onChange={(event) => update("customerFirstName", event.target.value)} />
              </label>
              <label className="grid min-w-0 gap-1 text-sm font-semibold text-slate-700">
                Apellidos
                <input className="min-w-0 rounded-lg border border-slate-300 px-3 py-2 font-normal" required value={form.customerLastName} onChange={(event) => update("customerLastName", event.target.value)} />
              </label>
              <label className="grid min-w-0 gap-1 text-sm font-semibold text-slate-700">
                Correo del alumno
                <input className="min-w-0 rounded-lg border border-slate-300 px-3 py-2 font-normal" type="email" required value={form.customerEmail} onChange={(event) => update("customerEmail", event.target.value)} />
              </label>
              <label className="grid min-w-0 gap-1 text-sm font-semibold text-slate-700">
                Teléfono / WhatsApp (opcional)
                <span className="grid min-w-0 grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)] gap-2">
                  <select className="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-normal" aria-label="País del teléfono" value={form.customerCountryCode} onChange={(event) => update("customerCountryCode", event.target.value)}>
                    {phoneCountries.map((item) => <option key={item.code} value={item.code}>{item.name} {item.dial}</option>)}
                  </select>
                  <input className="min-w-0 rounded-lg border border-slate-300 px-3 py-2 font-normal" inputMode="tel" value={form.customerPhone} onChange={(event) => update("customerPhone", event.target.value)} />
                </span>
              </label>
            </>
          ) : (
            <p className="rounded-lg bg-cyan-50 p-3 text-sm text-cyan-900 sm:col-span-2">
              Se usará la cuenta existente de {selectedStudent?.firstName} {selectedStudent?.lastName} ({selectedStudent?.email}).
            </p>
          )}

          <label className="grid min-w-0 gap-1 text-sm font-semibold text-slate-700">
            Método de pago
            <select className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" value={form.paymentMethod} onChange={(event) => update("paymentMethod", event.target.value)}>
              <option value="YAPE">Yape</option>
              <option value="BANK_TRANSFER">Transferencia bancaria</option>
            </select>
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-semibold text-slate-700">
            Monto ({form.currency})
            <input className="rounded-lg border border-slate-300 px-3 py-2 font-normal" type="number" min="0.01" step="0.01" required value={form.amount} onChange={(event) => update("amount", event.target.value)} />
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-semibold text-slate-700">
            Fecha del pago (opcional hasta verificar)
            <input className="rounded-lg border border-slate-300 px-3 py-2 font-normal" type="datetime-local" value={form.paidAt} onChange={(event) => update("paidAt", event.target.value)} />
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-semibold text-slate-700">
            Código de operación (opcional)
            <input className="rounded-lg border border-slate-300 px-3 py-2 font-normal" maxLength={160} value={form.paymentReference} onChange={(event) => update("paymentReference", event.target.value)} />
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-semibold text-slate-700 sm:col-span-2">
            Comprobante (opcional, PNG/JPG/WebP/PDF, máximo 8 MB)
            <input className="min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={(event) => setProofFile(event.target.files?.[0] || null)} />
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-semibold text-slate-700 sm:col-span-2">
            Notas internas (opcional)
            <textarea className="min-h-16 rounded-lg border border-slate-300 px-3 py-2 font-normal" maxLength={5000} value={form.notes} onChange={(event) => update("notes", event.target.value)} />
          </label>
          {error ? <p className="text-sm text-rose-700 sm:col-span-2" role="alert">{error}</p> : null}
          <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
            <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700" type="button" onClick={() => { setShowForm(false); setError(""); }}>Cancelar</button>
            <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60" type="submit" disabled={saving || !groups.length}>
              {saving ? "Guardando..." : "Guardar inscripción"}
            </button>
          </div>
        </form>
      ) : null}

      {orders.length ? (
        <div className="space-y-3">
          {orders.map((order) => (
            <EnrollmentCard
              key={order.id}
              order={order}
              onSavePayment={onSavePayment}
              onUploadProof={onUploadProof}
              onViewProof={onViewProof}
              onConfirm={onConfirm}
              onReject={onReject}
              onResendAccess={onResendAccess}
            />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">Aún no hay inscripciones registradas.</p>
      )}
    </section>
  );
}
