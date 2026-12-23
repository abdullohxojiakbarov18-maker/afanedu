import React, { useEffect, useState } from 'react';
import {
  Users,
  BookOpen,
  UserCheck,
  CreditCard,
  CalendarCheck,
  Inbox,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import api, { formatUZS } from '../../api/axios';
import StatCard from '../../components/StatCard';
import { useLanguage } from '../../context/LanguageContext';

const PROGRAM_COLORS = ['#7627BB', '#1A73E8', '#188038', '#E37400', '#D93025', '#991B1B', '#5F6368'];

export default function Dashboard() {
  const { t } = useLanguage();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/stats')
      .then((res) => setStats(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-sm text-m3-textSecondary">Loading analytics dashboard...</div>;
  }

  if (!stats) {
    return <div className="p-8 text-sm text-m3-danger">Failed to load dashboard metrics.</div>;
  }

  const { kpis, charts, currentMonth, todayDate } = stats;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-m3-text">{t('dashTitle')}</h1>
          <p className="text-sm text-m3-textSecondary">
            Live overview for {currentMonth} • Attendance snapshot for {todayDate}
          </p>
        </div>
        <div className="rounded-full bg-white border border-m3-borderLight px-4 py-1.5 text-xs font-medium text-m3-textSecondary">
          Collected: <strong className="text-m3-success">{formatUZS(kpis.collectedThisMonth)}</strong>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          title={t('kpiStudents')}
          value={kpis.totalStudents}
          subtitle="Across all 14 Uzbekistan regions"
          icon={Users}
          tone="blue"
        />
        <StatCard
          title={t('kpiGroups')}
          value={kpis.activeGroups}
          subtitle="Max 15 students per cohort"
          icon={BookOpen}
          tone="purple"
        />
        <StatCard
          title={t('kpiTeachers')}
          value={kpis.totalTeachers}
          subtitle="2 assigned groups per teacher"
          icon={UserCheck}
          tone="green"
        />
        <StatCard
          title={t('kpiPaid')}
          value={`${kpis.paidCount} / ${kpis.totalStudents}`}
          subtitle={`${kpis.pendingPaymentsCount} pending verification`}
          icon={CreditCard}
          tone="green"
        />
        <StatCard
          title={t('kpiUnpaid')}
          value={kpis.unpaidOrOverdueCount}
          subtitle="Requires follow-up this month"
          icon={CreditCard}
          tone="red"
        />
        <StatCard
          title={t('kpiAttendance')}
          value={`${kpis.todayAttendanceRate}%`}
          subtitle={`${kpis.todayPresent} present • ${kpis.todayLate} late • ${kpis.todayAbsent} absent`}
          icon={CalendarCheck}
          tone="amber"
        />
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 m3-card p-6">
          <h2 className="text-base font-bold text-m3-text mb-1">Students by Region (14 Regions)</h2>
          <p className="text-xs text-m3-textSecondary mb-5">Geographic distribution across Uzbekistan</p>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.studentsByRegion} margin={{ top: 5, right: 10, left: -15, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis
                  dataKey="region"
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  angle={-35}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #334155', backgroundColor: '#111827', color: '#F1F5F9', fontSize: 12 }}
                />
                <Bar dataKey="count" name="Students" fill="#4F9CF9" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 m3-card p-6">
          <h2 className="text-base font-bold text-m3-text mb-1">Payment Status Breakdown</h2>
          <p className="text-xs text-m3-textSecondary mb-5">Current billing cycle ({currentMonth})</p>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.paymentBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="46%"
                  innerRadius={58}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {charts.paymentBreakdown.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #334155', backgroundColor: '#111827', color: '#F1F5F9', fontSize: 12 }} />
                <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: 12, color: '#94A3B8' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Program Distribution + Applications Notice */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 m3-card p-6">
          <h2 className="text-base font-bold text-m3-text mb-1">Students by Study Language (5 Languages)</h2>
          <p className="text-xs text-m3-textSecondary mb-5">English, Korean, German, Turkish &amp; Chinese</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.languageDistribution || charts.programDistribution} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis type="category" dataKey={charts.languageDistribution ? 'language' : 'program'} tick={{ fontSize: 12, fill: '#F1F5F9', fontWeight: 500 }} width={76} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #334155', backgroundColor: '#111827', color: '#F1F5F9', fontSize: 12 }} />
                <Bar dataKey="count" name="Students" radius={[0, 8, 8, 0]}>
                  {(charts.languageDistribution || charts.programDistribution).map((entry, idx) => (
                    <Cell key={entry.language || entry.program} fill={PROGRAM_COLORS[idx % PROGRAM_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 m3-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-9 h-9 rounded-xl bg-m3-primaryContainer text-m3-primary flex items-center justify-center">
                <Inbox className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-m3-text">Study Stage & Inbox</h2>
                <p className="text-xs text-m3-textSecondary">Enrollment pipeline summary</p>
              </div>
            </div>
            <div className="space-y-3 mt-4">
              {charts.studyStages.map((stage) => {
                const pct = kpis.totalStudents ? Math.round((stage.value / kpis.totalStudents) * 100) : 0;
                return (
                  <div key={stage.name}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-m3-text">{stage.name}</span>
                      <span className="text-m3-textSecondary">{stage.value} students ({pct}%)</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-m3-surfaceContainer overflow-hidden">
                      <div className="h-full rounded-full bg-m3-primary" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-m3-warningContainer/70 border border-m3-warning/20 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-m3-warning">Pending Applications</p>
              <p className="text-lg font-bold text-m3-text">{kpis.pendingApplications} waiting review</p>
            </div>
            <a href="/admin/applications" className="m3-btn-tonal !text-xs">
              Open Inbox
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

