import { useEffect, useState } from "react";
import { FaChartLine, FaClipboardList, FaMoneyBillWave, FaUsers } from "react-icons/fa";
import { api } from "../../../lib/api";

const periodLabels = {
  "30d": "Últimos 30 días",
  "90d": "Últimos 90 días",
  all: "Todo el historial",
};

function formatMoney(amount, currency) {
  try {
    return new Intl.NumberFormat("es-PE", { style: "currency", currency }).format(amount);
  } catch {
    return `${currency} ${Number(amount).toFixed(2)}`;
  }
}

function formatDate(value) {
  if (!value) return "Sin sesiones";
  return new Date(value).toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" });
}

function MetricCard({ label, value, detail, icon: Icon, iconClass = "bg-cyan-100 text-cyan-800" }) {
  return (
    <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-600">{label}</p>
          <p className="mt-2 break-words text-2xl font-black text-slate-900 sm:text-3xl">{value}</p>
          {detail ? <p className="mt-1 text-xs text-slate-500">{detail}</p> : null}
        </div>
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${iconClass}`}><Icon /></span>
      </div>
    </article>
  );
}

function GroupOccupancy({ group }) {
  const statusLabel = group.status === "FINISHED" ? "Finalizado" : group.status === "FULL" ? "Completo" : "Abierto";
  const statusClass = group.status === "FINISHED"
    ? "bg-slate-100 text-slate-600"
    : group.status === "FULL"
      ? "bg-amber-100 text-amber-900"
      : "bg-emerald-100 text-emerald-800";

  return (
    <article className="rounded-xl border border-slate-200 p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="break-words font-semibold text-slate-900">{group.courseTitle}</h3>
          <p className="mt-0.5 text-sm text-slate-600">{group.name} · inicia {formatDate(group.startDate)}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass}`}>{statusLabel}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span><strong className="text-slate-900">{group.occupiedSeats}</strong> matriculados · <strong className="text-slate-900">{group.reservedSeats}</strong> pagos por verificar</span>
        <span><strong className="text-slate-900">{group.availableSeats}</strong> de {group.capacity} disponibles</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${group.occupancyPercent}% de ocupación`}>
        <div className={`h-full rounded-full ${group.status === "FULL" ? "bg-amber-500" : "bg-cyan-600"}`} style={{ width: `${group.occupancyPercent}%` }} />
      </div>
    </article>
  );
}

export default function AdminDashboardSection({ token }) {
  const [period, setPeriod] = useState("30d");
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    api.getAdminDashboardMetrics(token, period)
      .then((data) => { if (current) setMetrics(data); })
      .catch((requestError) => { if (current) setError(requestError.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [token, period]);

  const maxRequests = Math.max(1, ...(metrics?.mostRequestedCourses || []).map((course) => course.inquiries));
  const confirmedPayments = (metrics?.revenue || []).reduce((total, row) => total + row.confirmedPayments, 0);

  return (
    <section className="min-w-0 space-y-4 rounded-3xl border border-slate-200/70 bg-white/90 p-4 shadow-sm shadow-cyan-100/50 sm:space-y-5 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Dashboard del negocio</h2>
          <p className="mt-1 text-sm text-slate-600">Interés, pagos confirmados y capacidad de los grupos.</p>
        </div>
        <label className="grid w-full gap-1 text-xs font-semibold text-slate-600 sm:w-auto">
          Periodo
          <select className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" value={period} onChange={(event) => setPeriod(event.target.value)}>
            {Object.entries(periodLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>

      {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" role="alert">{error}</p> : null}
      {loading && !metrics ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><div className="h-28 animate-pulse rounded-2xl bg-slate-100" /><div className="h-28 animate-pulse rounded-2xl bg-slate-100" /><div className="h-28 animate-pulse rounded-2xl bg-slate-100" /><div className="h-28 animate-pulse rounded-2xl bg-slate-100" /></div> : null}

      {metrics ? <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Interesados" value={metrics.leads.total} detail={periodLabels[period]} icon={FaUsers} />
          <MetricCard label="Conversión a pago" value={`${metrics.leads.conversionRate}%`} detail={`${metrics.leads.paidConversions} interesados únicos con pago confirmado`} icon={FaChartLine} iconClass="bg-emerald-100 text-emerald-800" />
          <MetricCard label="Ingresos cobrados" value={metrics.revenue.length ? metrics.revenue.map((row) => formatMoney(row.amount, row.currency)).join(" · ") : "—"} detail="Solo pagos confirmados en el periodo" icon={FaMoneyBillWave} iconClass="bg-violet-100 text-violet-800" />
          <MetricCard label="Pagos confirmados" value={confirmedPayments} detail="Incluye matrículas directas e interesados" icon={FaClipboardList} iconClass="bg-amber-100 text-amber-900" />
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-bold text-slate-900">Cursos más solicitados</h3>
              <span className="text-xs text-slate-500">Por consultas asociadas al curso</span>
            </div>
            {metrics.mostRequestedCourses.length ? <ol className="mt-4 space-y-4">
              {metrics.mostRequestedCourses.map((course, index) => (
                <li key={course.courseId || course.title}>
                  <div className="flex items-start justify-between gap-3 text-sm">
                    <span className="min-w-0 break-words"><span className="mr-2 text-xs font-bold text-cyan-700">{index + 1}.</span>{course.title}</span>
                    <span className="shrink-0 font-bold text-slate-900">{course.inquiries}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-cyan-600" style={{ width: `${Math.round((course.inquiries / maxRequests) * 100)}%` }} /></div>
                </li>
              ))}
            </ol> : <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No hay consultas vinculadas a cursos en este periodo.</p>}
          </section>

          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-bold text-slate-900">Ocupación por grupo</h3>
              <span className="text-xs text-slate-500">Matrículas activas y pagos por verificar</span>
            </div>
            {metrics.groupOccupancy.length ? <div className="mt-4 space-y-3">{metrics.groupOccupancy.map((group) => <GroupOccupancy key={group.id} group={group} />)}</div> : <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Aún no hay grupos creados.</p>}
          </section>
        </div>
        <p className="text-xs text-slate-500">La conversión se calcula sobre los interesados creados en el periodo y cuenta cada interesado una vez si tiene al menos un pago confirmado. Los ingresos se agrupan por moneda.</p>
      </> : null}
    </section>
  );
}
