import React, { useEffect, useState } from 'react';
import { BookOpen, Users, CalendarCheck, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { resolveFileUrl } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import Badge from '../../components/Badge';
import StatCard from '../../components/StatCard';
import StudentProfileModal from '../../components/StudentProfileModal';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [selectedGroupId, setSelectedGroupId] = useState('');

  const loadData = async () => {
    const [gRes, sRes] = await Promise.all([
      api.get('/groups?limit=20'),
      api.get('/students?limit=100'),
    ]);
    setGroups(gRes.data.data || []);
    setStudents(sRes.data.data || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const visibleStudents = selectedGroupId
    ? students.filter((s) => String(s.groupId) === selectedGroupId)
    : students;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-m3-text">Welcome, {user?.name}</h1>
          <p className="text-sm text-m3-textSecondary">Manage your 2 assigned groups, student progress stages, and attendance</p>
        </div>
        <Link to="/teacher/attendance" className="m3-btn-primary">
          <CalendarCheck className="w-4 h-4" /> Take Attendance
        </Link>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard title="Assigned Groups" value={groups.length} subtitle="Your active cohorts" icon={BookOpen} tone="blue" />
        <StatCard title="My Students" value={students.length} subtitle="Strictly within your groups" icon={Users} tone="green" />
        <StatCard
          title="Graduated"
          value={students.filter((s) => s.studyStage === 'graduated').length}
          subtitle="Completed track stage"
          icon={CalendarCheck}
          tone="purple"
        />
      </div>

      {/* Group selector cards */}
      <div className="grid md:grid-cols-2 gap-4">
        {groups.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setSelectedGroupId(selectedGroupId === String(g.id) ? '' : String(g.id))}
            className={`m3-card p-5 text-left transition ${
              selectedGroupId === String(g.id) ? 'ring-2 ring-m3-primary bg-m3-primaryContainer/20' : 'hover:shadow-m3-2'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-m3-text">{g.name}</h3>
              <Badge status={g.program} />
            </div>
            <p className="text-xs text-m3-textSecondary mt-1">{g.schedule} • {g.room}</p>
            <p className="text-sm font-semibold text-m3-primary mt-3">{g.studentCount} / {g.maxCapacity} students enrolled</p>
          </button>
        ))}
      </div>

      {/* Students Table */}
      <div className="m3-card overflow-hidden">
        <div className="px-5 py-4 border-b border-m3-borderLight flex items-center justify-between">
          <h2 className="font-bold text-m3-text">Students Roster ({visibleStudents.length})</h2>
          {selectedGroupId && (
            <button onClick={() => setSelectedGroupId('')} className="text-xs font-medium text-m3-primary hover:underline">
              Show all my students
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-m3-surfaceVariant text-xs uppercase text-m3-textSecondary border-b border-m3-borderLight">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Student</th>
                <th className="px-4 py-3 text-left font-medium">Group</th>
                <th className="px-4 py-3 text-left font-medium">Phone</th>
                <th className="px-4 py-3 text-left font-medium">Certificates</th>
                <th className="px-4 py-3 text-left font-medium">Stage</th>
                <th className="px-4 py-3 text-left font-medium">Payment</th>
                <th className="px-4 py-3 text-right font-medium">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-m3-borderLight">
              {visibleStudents.map((s) => (
                <tr key={s.id} onClick={() => setSelectedStudentId(s.id)} className="hover:bg-m3-surfaceVariant/50 cursor-pointer">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={resolveFileUrl(s.avatarUrl)} alt={s.fullName} className="w-8 h-8 rounded-full object-cover" />
                      <div>
                        <p className="font-semibold text-m3-text">{s.fullName}</p>
                        <p className="text-xs font-mono text-m3-textMuted">{s.passportId}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-m3-text">{s.groupName}</td>
                  <td className="px-4 py-3 text-xs text-m3-textSecondary">{s.phone}</td>
                  <td className="px-4 py-3 text-xs">
                    {s.ielts?.hasCertificate && <span className="mr-2 text-m3-primary font-medium">IELTS {s.ielts.score}</span>}
                    {s.topik?.hasCertificate && <span className="text-m3-success font-medium">TOPIK {s.topik.level}</span>}
                    {!s.ielts?.hasCertificate && !s.topik?.hasCertificate && <span className="text-m3-textMuted">—</span>}
                  </td>
                  <td className="px-4 py-3"><Badge status={s.studyStage} /></td>
                  <td className="px-4 py-3"><Badge status={s.paymentStatus} /></td>
                  <td className="px-4 py-3 text-right">
                    <button className="p-1.5 rounded-full hover:bg-m3-primaryContainer text-m3-primary">
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <StudentProfileModal
        studentId={selectedStudentId}
        onClose={() => setSelectedStudentId(null)}
        canUpdateStage
        onUpdated={loadData}
      />
    </div>
  );
}

