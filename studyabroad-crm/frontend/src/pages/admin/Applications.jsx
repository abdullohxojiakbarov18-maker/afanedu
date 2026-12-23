import React, { useCallback, useEffect, useState } from 'react';
import { Inbox, CheckCircle2, Clock, XCircle, ExternalLink, Trash2, UserPlus, X } from 'lucide-react';
import api, { resolveFileUrl } from '../../api/axios';
import Badge from '../../components/Badge';

const STATUS_LABELS = {
  pending: 'Yangi (Kutilmoqda)',
  waitlisted: 'Kutish rejimida',
  approved: 'O‘qishga olingan',
  rejected: 'Rad etilgan',
};

export default function Applications() {
  const [items, setItems] = useState([]);
  const [groups, setGroups] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [toast, setToast] = useState('');

  const [enrollTarget, setEnrollTarget] = useState(null);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  const loadApps = useCallback(async () => {
    const params = {};
    if (statusFilter) params.status = statusFilter;
    if (sourceFilter) params.source = sourceFilter;
    const res = await api.get('/applications', { params: { ...params, limit: 100 } });
    setItems(res.data.data || []);
  }, [statusFilter, sourceFilter]);

  useEffect(() => {
    loadApps();
  }, [loadApps]);

  useEffect(() => {
    api.get('/groups?limit=100').then((res) => setGroups(res.data.data || []));
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const updateStatus = async (id, status, label) => {
    const res = await api.patch(`/applications/${id}/status`, { status });
    showToast(res.data?.message || `Ariza #${id}: ${label}`);
    loadApps();
  };

  const openEnrollModal = (app) => {
    const matching = groups.find((g) => g.program === app.program && g.studentCount < g.maxCapacity);
    const fallback = groups.find((g) => g.studentCount < g.maxCapacity) || groups[0];
    setSelectedGroupId(String((matching || fallback)?.id || ''));
    setEnrollTarget(app);
  };

  const handleEnroll = async (e) => {
    e.preventDefault();
    if (!enrollTarget) return;
    setEnrolling(true);
    try {
      const res = await api.post(`/applications/${enrollTarget.id}/enroll`, {
        groupId: selectedGroupId ? Number(selectedGroupId) : undefined,
      });
      showToast(res.data.message);
      setEnrollTarget(null);
      loadApps();
    } catch (err) {
      showToast(err.response?.data?.message || 'Xatolik yuz berdi.');
    } finally {
      setEnrolling(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Ushbu arizani o‘chirmoqchimisiz?')) return;
    await api.delete(`/applications/${id}`);
    loadApps();
  };

  const counts = items.reduce(
    (acc, a) => {
      acc.total += 1;
      acc[a.status] = (acc[a.status] || 0) + 1;
      return acc;
    },
    { total: 0, pending: 0, waitlisted: 0, approved: 0, rejected: 0 }
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-m3-text flex items-center gap-2">
            <Inbox className="w-6 h-6 text-m3-primary" />
            Arizalar tizimi (Zayavka)
          </h1>
          <p className="text-sm text-m3-textSecondary">
            Sayt va Telegram botdan kelgan arizalarni o‘qishga olish, kuttirish yoki rad etish
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select className="m3-input !w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Barcha holatlar</option>
            <option value="pending">Yangi (Kutilmoqda)</option>
            <option value="waitlisted">Kutish rejimida</option>
            <option value="approved">O‘qishga olingan</option>
            <option value="rejected">Rad etilgan</option>
          </select>
          <select className="m3-input !w-auto" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
            <option value="">Barcha manbalar</option>
            <option value="website">Sayt</option>
            <option value="telegram">Telegram Bot</option>
          </select>
        </div>
      </div>

      {/* Summary KPI Pills */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <MiniStat label="Jami" value={counts.total} tone="text-m3-text" />
        <MiniStat label="Yangi" value={counts.pending} tone="text-m3-primary" />
        <MiniStat label="Kutishda" value={counts.waitlisted} tone="text-m3-warning" />
        <MiniStat label="O‘qishga olingan" value={counts.approved} tone="text-m3-success" />
        <MiniStat label="Rad etilgan" value={counts.rejected} tone="text-m3-danger" />
      </div>

      {toast && (
        <div className="rounded-2xl bg-m3-primaryContainer border border-m3-primary/30 text-m3-onPrimaryContainer px-4 py-3 text-sm font-medium">
          {toast}
        </div>
      )}

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="m3-card p-10 text-center text-sm text-m3-textMuted">
            Bu filtr bo‘yicha arizalar topilmadi.
          </div>
        ) : (
          items.map((app) => (
            <div key={app.id} className="m3-card p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 hover:border-m3-primary/35 transition">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono text-m3-textMuted">#{app.id}</span>
                  <h3 className="font-bold text-m3-text text-base">{app.fullName}</h3>
                  <Badge status={app.program} />
                  <Badge status={app.source} />
                  <Badge status={app.status}>{STATUS_LABELS[app.status] || app.status}</Badge>
                </div>
                <p className="text-xs text-m3-textSecondary">
                  {app.phone} • {app.region} • {new Date(app.createdAt).toLocaleDateString()}
                  {app.enrolledGroupName ? ` • Guruh: ${app.enrolledGroupName}` : ''}
                </p>
                {app.notes && <p className="text-sm text-m3-text">{app.notes}</p>}
                {app.documentUrl && (
                  <a
                    href={resolveFileUrl(app.documentUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-m3-primary hover:underline"
                  >
                    Biriktirilgan hujjat <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {app.status !== 'approved' && (
                  <button
                    onClick={() => openEnrollModal(app)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-m3-successContainer border border-m3-success/30 text-m3-success px-4 py-2 text-xs font-semibold hover:bg-m3-success hover:text-[#061224] transition"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    O‘qishga olish
                  </button>
                )}

                {app.status !== 'waitlisted' && app.status !== 'approved' && (
                  <button
                    onClick={() => updateStatus(app.id, 'waitlisted', 'Kutish rejimiga o‘tkazildi')}
                    className="inline-flex items-center gap-1.5 rounded-full bg-m3-warningContainer border border-m3-warning/30 text-m3-warning px-4 py-2 text-xs font-semibold hover:bg-m3-warning hover:text-[#061224] transition"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Kuttirish
                  </button>
                )}

                {app.status !== 'rejected' && app.status !== 'approved' && (
                  <button
                    onClick={() => updateStatus(app.id, 'rejected', 'Rad etildi')}
                    className="inline-flex items-center gap-1.5 rounded-full bg-m3-dangerContainer border border-m3-danger/30 text-m3-danger px-4 py-2 text-xs font-semibold hover:bg-m3-danger hover:text-[#061224] transition"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Rad etish
                  </button>
                )}

                {app.status === 'approved' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-m3-successContainer/60 text-m3-success px-3.5 py-1.5 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> Qabul qilingan
                  </span>
                )}

                <button
                  onClick={() => handleDelete(app.id)}
                  className="p-2 rounded-full hover:bg-m3-dangerContainer text-m3-danger"
                  title="O‘chirish"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Enroll into Group Modal */}
      {enrollTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEnrollTarget(null)}
        >
          <div
            className="w-full max-w-md bg-[#111827] border border-m3-border rounded-3xl p-6 shadow-m3-3 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-m3-text">O‘qishga olish</h3>
                <p className="text-xs text-m3-textSecondary">{enrollTarget.fullName} • {enrollTarget.program}</p>
              </div>
              <button onClick={() => setEnrollTarget(null)} className="p-1.5 rounded-full hover:bg-m3-surfaceContainer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEnroll} className="space-y-4">
              <div>
                <label className="m3-label">Qaysi guruhga biriktiramiz?</label>
                <select
                  className="m3-input"
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                  required
                >
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.program}) — {g.studentCount}/{g.maxCapacity} o‘rin
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl bg-[#0F172A] border border-m3-border p-3 text-xs text-m3-textSecondary">
                Tasdiqlaganingizda, nomzod avtomatik ravishda <strong className="text-m3-text">Talabalar ro‘yxati</strong>ga qo‘shiladi va unga joriy oy uchun to‘lov yozuvi ochiladi.
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEnrollTarget(null)} className="m3-btn-outlined">
                  Bekor qilish
                </button>
                <button type="submit" disabled={enrolling} className="m3-btn-primary">
                  {enrolling ? 'Saqlanmoqda...' : 'O‘qishga qabul qilish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function MiniStat({ label, value, tone }) {
  return (
    <div className="m3-card p-3.5">
      <p className="text-[11px] font-medium text-m3-textSecondary uppercase">{label}</p>
      <p className={`text-2xl font-extrabold mt-0.5 ${tone}`}>{value}</p>
    </div>
  );
}
