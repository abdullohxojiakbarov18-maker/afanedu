import React, { useEffect, useState } from 'react';
import { BookOpen, Users, Phone, Mail, Clock, Plus } from 'lucide-react';
import api, { resolveFileUrl } from '../../api/axios';
import Badge from '../../components/Badge';

export default function TeachersGroups() {
  const [teachers, setTeachers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [view, setView] = useState('teachers');
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [newGroup, setNewGroup] = useState({
    name: '',
    program: 'IELTS',
    teacherId: 1,
    room: 'Room 205',
    schedule: 'Mon / Wed / Fri • 14:00–16:00',
    maxCapacity: 15,
  });

  const loadData = async () => {
    const [tRes, gRes] = await Promise.all([api.get('/teachers?limit=50'), api.get('/groups?limit=100')]);
    setTeachers(tRes.data.data || []);
    setGroups(gRes.data.data || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    await api.post('/groups', newGroup);
    setShowGroupModal(false);
    setNewGroup({ name: '', program: 'IELTS', teacherId: 1, room: 'Room 205', schedule: 'Mon / Wed / Fri • 14:00–16:00', maxCapacity: 15 });
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-m3-text">Teachers & Groups</h1>
          <p className="text-sm text-m3-textSecondary">
            {teachers.length} instructors managing {groups.length} active cohorts (max 15 students per group)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView('teachers')}
            className={view === 'teachers' ? 'm3-btn-tonal' : 'm3-btn-outlined'}
          >
            Teachers ({teachers.length})
          </button>
          <button
            onClick={() => setView('groups')}
            className={view === 'groups' ? 'm3-btn-tonal' : 'm3-btn-outlined'}
          >
            Groups ({groups.length})
          </button>
          <button onClick={() => setShowGroupModal(true)} className="m3-btn-primary">
            <Plus className="w-4 h-4" /> New Group
          </button>
        </div>
      </div>

      {view === 'teachers' ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {teachers.map((t) => (
            <div key={t.id} className="m3-card p-5 flex flex-col gap-4">
              <div className="flex items-start gap-3.5">
                <img
                  src={resolveFileUrl(t.avatarUrl)}
                  alt={t.fullName}
                  className="w-12 h-12 rounded-full object-cover border border-m3-borderLight"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-m3-text truncate">{t.fullName}</h3>
                    <Badge status={t.specialty} />
                  </div>
                  <p className="text-xs text-m3-textSecondary mt-0.5">{t.experienceYears} years experience</p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-m3-textSecondary">
                <p className="flex items-center gap-2"><Mail className="w-3.5 h-3.5" /> {t.email}</p>
                <p className="flex items-center gap-2"><Phone className="w-3.5 h-3.5" /> {t.phone}</p>
              </div>

              <div className="pt-3 border-t border-m3-borderLight space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-m3-textMuted">
                  Assigned Groups ({t.groupCount}) • {t.studentCount} students
                </p>
                {(t.groups || []).map((g) => (
                  <div key={g.id} className="flex items-center justify-between text-xs rounded-xl bg-m3-surfaceVariant px-3 py-2">
                    <span className="font-medium text-m3-text">{g.name}</span>
                    <span className="text-m3-textSecondary">{g.studentCount}/{g.maxCapacity} seats</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map((g) => {
            const pct = Math.min(100, Math.round((g.studentCount / g.maxCapacity) * 100));
            return (
              <div key={g.id} className="m3-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-m3-text flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-m3-primary" /> {g.name}
                  </h3>
                  <Badge status={g.program} />
                </div>
                <p className="text-xs text-m3-textSecondary">Instructor: <strong className="text-m3-text">{g.teacherName}</strong></p>
                <p className="text-xs text-m3-textSecondary flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {g.schedule} • {g.room}</p>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-m3-textSecondary inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Capacity</span>
                    <span className="font-semibold text-m3-text">{g.studentCount} / {g.maxCapacity}</span>
                  </div>
                  <div className="h-2 rounded-full bg-m3-surfaceContainer overflow-hidden">
                    <div
                      className={`h-full rounded-full ${pct >= 90 ? 'bg-m3-danger' : 'bg-m3-primary'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showGroupModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setShowGroupModal(false)}>
          <div className="bg-[#111827] border border-m3-border rounded-3xl max-w-md w-full p-6 space-y-4 shadow-m3-3" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-m3-text">Create New Group</h3>
            <form onSubmit={handleCreateGroup} className="space-y-3">
              <div>
                <label className="m3-label">Group Name *</label>
                <input required className="m3-input" placeholder="e.g., IELTS-23A" value={newGroup.name} onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="m3-label">Program</label>
                  <select className="m3-input" value={newGroup.program} onChange={(e) => setNewGroup({ ...newGroup, program: e.target.value })}>
                    <option value="GKS">GKS</option>
                    <option value="IELTS">IELTS</option>
                    <option value="TOPIK">TOPIK</option>
                    <option value="Local">Local</option>
                  </select>
                </div>
                <div>
                  <label className="m3-label">Max Capacity</label>
                  <input type="number" max={30} className="m3-input" value={newGroup.maxCapacity} onChange={(e) => setNewGroup({ ...newGroup, maxCapacity: Number(e.target.value) })} />
                </div>
              </div>
              <div>
                <label className="m3-label">Assigned Teacher</label>
                <select className="m3-input" value={newGroup.teacherId} onChange={(e) => setNewGroup({ ...newGroup, teacherId: Number(e.target.value) })}>
                  {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName} ({t.specialty})</option>)}
                </select>
              </div>
              <div>
                <label className="m3-label">Schedule</label>
                <input className="m3-input" value={newGroup.schedule} onChange={(e) => setNewGroup({ ...newGroup, schedule: e.target.value })} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowGroupModal(false)} className="m3-btn-outlined">Cancel</button>
                <button type="submit" className="m3-btn-primary">Create Group</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

