import { useState, useEffect, memo } from 'react';
import { Link } from 'react-router-dom';
import api, { formatCOP } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { BedDouble, Users, CalendarCheck, DollarSign, ArrowRight, TrendingUp, Clock } from 'lucide-react';

const statusMap = {
  pendiente: { label: 'Pendiente', color: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800/50' },
  confirmada: { label: 'Confirmada', color: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800/50' },
  en_curso: { label: 'En curso', color: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800/50' },
  finalizada: { label: 'Finalizada', color: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700' },
  cancelada: { label: 'Cancelada', color: 'bg-red-100 text-red-600 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800/50' },
  no_show: { label: 'No show', color: 'bg-red-100 text-red-600 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800/50' },
};


const STAT_CARDS = (stats) => [
  {
    label: 'Total Habitaciones',
    value: stats.total_rooms,
    sub: `${stats.available} disponibles`,
    icon: BedDouble,
    gradient: 'from-blue-500 to-indigo-600',
    bg: 'bg-blue-50',
    text: 'text-blue-600',
  },
  {
    label: 'Ocupación',
    value: `${stats.occupancy_rate}%`,
    sub: `${stats.occupied} ocupadas`,
    icon: TrendingUp,
    gradient: 'from-violet-500 to-purple-600',
    bg: 'bg-violet-50',
    text: 'text-violet-600',
  },
  {
    label: 'Check-ins Hoy',
    value: stats.today_checkins,
    sub: `${stats.today_checkouts} check-outs`,
    icon: CalendarCheck,
    gradient: 'from-emerald-500 to-teal-600',
    bg: 'bg-emerald-50',
    text: 'text-emerald-600',
  },
  {
    label: 'Ingresos del Mes',
    value: formatCOP(stats.monthly_revenue),
    icon: DollarSign,
    gradient: 'from-amber-400 to-orange-500',
    bg: 'bg-amber-50',
    text: 'text-amber-600',
  },
];

const StatCard = memo(({ icon: Icon, label, value, sub, gradient, bg, text }) => (
  <div className="bg-card rounded-2xl border border-border/60 p-5 flex items-start justify-between card-hover group">
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
      <p className="text-2xl font-bold tracking-tight text-foreground">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
    <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-sm flex-shrink-0`}>
      <Icon className="h-4.5 w-4.5 text-white" strokeWidth={2} />
    </div>
  </div>
));

const ROOM_STATUS_BARS = (stats) => [
  { label: 'Disponibles', value: stats.available, color: 'bg-emerald-500', pct: (stats.available / stats.total_rooms) * 100 },
  { label: 'Ocupadas', value: stats.occupied, color: 'bg-indigo-500', pct: (stats.occupied / stats.total_rooms) * 100 },
  { label: 'Reservadas', value: stats.reserved, color: 'bg-blue-400', pct: (stats.reserved / stats.total_rooms) * 100 },
  { label: 'Mantenimiento', value: stats.maintenance, color: 'bg-amber-400', pct: (stats.maintenance / stats.total_rooms) * 100 },
];

function LoadingState() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-8 w-48 bg-muted rounded-xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-28 bg-muted rounded-2xl" />
        ))}
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 h-64 bg-muted rounded-2xl" />
        <div className="h-64 bg-muted rounded-2xl" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(r => setStats(r.data))
      .catch(() => { })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;
  if (!stats) return (
    <div className="flex items-center justify-center py-20">
      <div className="text-center space-y-2">
        <div className="h-12 w-12 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto">
          <Clock className="h-6 w-6 text-destructive" />
        </div>
        <p className="font-medium text-foreground">No se pudieron cargar los datos</p>
        <p className="text-sm text-muted-foreground">Intenta recargar la página</p>
      </div>
    </div>
  );

  const statCards = STAT_CARDS(stats);
  const roomBars = ROOM_STATUS_BARS(stats);

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      {/* Header */}
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Bienvenido de vuelta — aquí está el resumen de hoy</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 stagger">
        {statCards.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent Reservations */}
        <Card className="lg:col-span-2 rounded-2xl border-border/60 shadow-none">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="font-heading text-base font-semibold">Reservas Recientes</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">Últimas {stats.recent_reservations?.length ?? 0} reservas</p>
            </div>
            <Link
              to="/reservas"
              className="text-xs font-medium text-primary hover:underline flex items-center gap-1 shrink-0"
              data-testid="view-all-reservations"
            >
              Ver todas <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {stats.recent_reservations?.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <CalendarCheck className="h-8 w-8 text-muted-foreground/30 mb-2" />
                <p className="text-sm text-muted-foreground">Sin reservas recientes</p>
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {stats.recent_reservations?.slice(0, 6).map((r) => {
                  const s = statusMap[r.status];
                  return (
                    <div
                      key={r.id}
                      className="flex items-center justify-between py-3 gap-3"
                      data-testid={`recent-reservation-${r.id}`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm truncate">{r.guest_name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {r.room_type_name} · {r.check_in} → {r.check_out}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm font-semibold tabular-nums">{formatCOP(r.total_price)}</span>
                        <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${s?.color ?? 'bg-muted text-muted-foreground'}`}>
                          {s?.label ?? r.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Room Status */}
        <Card className="rounded-2xl border-border/60 shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="font-heading text-base font-semibold">Estado de Habitaciones</CardTitle>
            <p className="text-xs text-muted-foreground">{stats.total_rooms} habitaciones en total</p>
          </CardHeader>
          <CardContent className="space-y-3">
            {roomBars.map((item) => (
              <div key={item.label}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <div className={`h-2 w-2 rounded-full ${item.color}`} />
                    <span className="text-xs font-medium text-foreground">{item.label}</span>
                  </div>
                  <span className="text-xs font-bold tabular-nums">{item.value}</span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.color} transition-all duration-700`}
                    style={{ width: `${Math.max(item.pct || 0, 0)}%` }}
                  />
                </div>
              </div>
            ))}

            {/* Total occupancy gauge */}
            <div className="mt-4 pt-4 border-t border-border/50">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">Ocupación Global</span>
                <span className="text-sm font-bold text-primary">{stats.occupancy_rate}%</span>
              </div>
              <div className="h-2.5 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-700"
                  style={{ width: `${stats.occupancy_rate}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
