import React, { useEffect, useState } from 'react';
import { CalendarCheck, Save, CheckCircle2 } from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/Badge';

export default function Attendance() {
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.get('/groups?limit=100').then((res) => {
      const list = res.data.data || [];
      setGroups(list);
      if (list.length > 0) setSelectedGroupId(String(list[0].id));
    });
  }, []);

  useEffect(() => {
    if (!selectedGroupId) return;
    setLoading(true);
    setMessage('');
    Promise.all([
      api.get(`/students?groupId=${selectedGroupId}&limit=50`),
      api.get(`/attendance?groupId=${selectedGroupId}&date=${date}&limit=50`),
    ])
      .then(([stRes, attRes]) => {
        const students = stRes.data.data || [];
        const existing = attRes.data.data || [];
        const map = new Map(existing.map((a) => [a.studentId, a]));

        setRows(
          students.map((s) => {
            const found = map.get(s.id);
            return {
              studentId: s.id,
              fullName: s.fullName,
              passportId: s.passportId,
              status: found?.status || 'present',
              checkIn: found?.checkIn || '09:00',
              checkOut: found?.checkOut || '11:00',
              note: found?.note || '',
            };
          })
        );
      })
      .finally(() => setLoading(false));
  }, [selectedGroupId, date]);

  const updateRow = (studentId, patch) => {
    setRows((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, ...patch } : r)));
  };

  const handleSave = async () => {
    if (!selectedGroupId || rows.length === 0) return;
    setSaving(true);
    setMessage('');
    try {
      const res = await api.post('/attendance/bulk', {
        groupId: Number(selectedGroupId),
        date,
        records: rows.map(({ studentId, status, checkIn, checkOut, note }) => ({
          studentId,
          status,
          checkIn: status === 'absent' ? null : checkIn,
          checkOut: status === 'absent' ? null : checkOut,
          note,
        })),
      });
      setMessage(res.data.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-m3-text flex items-center gap-2">
            <CalendarCheck className="w-6 h-6 text-m3-primary" />
            Attendance Tracker
          </h1>
          <p className="text-sm text-m3-textSecondary">Mark daily Check-in / Check-out timestamps by group</p>
        </div>
        <button onClick={handleSave} disabled={saving || rows.length === 0} className="m3-btn-primary">
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Attendance'}
        </button>
      </div>

      <div className="m3-card p-4 flex flex-wrap items-end gap-4">
        <div className="min-w-[260px] flex-1">
          <label className="m3-label">Select Group</label>
          <select className="m3-input" value={selectedGroupId} onChange={(e) => setSelectedGroupId(e.target.value)}>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} — {g.teacherName} ({g.studentCount} students)
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="m3-label">Date</label>
          <input type="date" className="m3-input" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      {message && (
        <div className="rounded-2xl bg-m3-successContainer text-m3-success px-4 py-3 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}

      <div className="m3-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-m3-surfaceVariant text-xs uppercase text-m3-textSecondary border-b border-m3-borderLight">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Student</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-left font-medium">Check-in</th>
                <th className="px-4 py-3 text-left font-medium">Check-out</th>
                <th className="px-4 py-3 text-left font-medium">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-m3-borderLight">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-m3-textSecondary">Loading group roster...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-m3-textMuted">No students in this group.</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.studentId} className="hover:bg-m3-surfaceVariant/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-m3-text">{r.fullName}</p>
                      <p className="text-xs font-mono text-m3-textMuted">{r.passportId}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {['present', 'late', 'absent'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateRow(r.studentId, { status: st })}
                            className={`px-3 py-1 rounded-full text-xs font-medium capitalize transition ${
                              r.status === st
                                ? st === 'present'
                                  ? 'bg-m3-success text-white'
                                  : st === 'late'
                                  ? 'bg-m3-warning text-white'
                                  : 'bg-m3-danger text-white'
                                : 'bg-m3-surfaceContainer text-m3-textSecondary hover:bg-m3-borderLight'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="time"
                        disabled={r.status === 'absent'}
                        className="m3-input !py-1.5 !w-28 disabled:opacity-40"
                        value={r.checkIn || ''}
                        onChange={(e) => updateRow(r.studentId, { checkIn: e.target.value })}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="time"
                        disabled={r.status === 'absent'}
                        className="m3-input !py-1.5 !w-28 disabled:opacity-40"
                        value={r.checkOut || ''}
                        onChange={(e) => updateRow(r.studentId, { checkOut: e.target.value })}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        className="m3-input !py-1.5"
                        placeholder="Optional note"
                        value={r.note}
                        onChange={(e) => updateRow(r.studentId, { note: e.target.value })}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

