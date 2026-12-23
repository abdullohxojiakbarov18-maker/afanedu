import React, { useCallback, useEffect, useState } from 'react';
import { Search, Plus, Trash2, Eye, ChevronLeft, ChevronRight, X } from 'lucide-react';
import api, { formatUZS, resolveFileUrl, UZBEKISTAN_REGIONS } from '../../api/axios';
import Badge from '../../components/Badge';
import StudentProfileModal from '../../components/StudentProfileModal';

export default function Students() {
  const [students, setStudents] = useState([]);
  const [groups, setGroups] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    region: '',
    program: '',
    language: '',
    status: '',
    groupId: '',
    ieltsMin: '',
    topikLevel: '',
    sortBy: 'id',
    order: 'asc',
    page: 1,
    limit: 20,
  });

  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStudent, setNewStudent] = useState({
    firstName: '',
    lastName: '',
    patronymic: '',
    gender: 'male',
    age: 19,
    passportId: 'ZZ1000201',
    phone: '+998 90 000-01-99',
    region: 'Tashkent City',
    district: 'Chilanzar',
    streetAddress: 'Navoi Street, 12',
    groupId: 1,
    program: 'GKS',
    monthlyFee: 1400000,
    paymentStatus: 'unpaid',
  });
  const [saveError, setSaveError] = useState('');

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
      const res = await api.get('/students', { params });
      setStudents(res.data.data || []);
      setPagination(res.data.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  useEffect(() => {
    api.get('/groups?limit=100').then((res) => setGroups(res.data.data || []));
  }, []);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this student record?')) return;
    await api.delete(`/students/${id}`);
    fetchStudents();
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaveError('');
    try {
      await api.post('/students', newStudent);
      setShowAddModal(false);
      fetchStudents();
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Failed to create student.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-m3-text">Students Directory</h1>
          <p className="text-sm text-m3-textSecondary">
            Showing {students.length} of {pagination.total} students — click any row for full profile & certificates
          </p>
        </div>
        <button onClick={() => setShowAddModal(true)} className="m3-btn-primary">
          <Plus className="w-4 h-4" />
          Add Student
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="m3-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-m3-textMuted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            className="m3-input pl-10"
            placeholder="Search name, passport (ZZ...), phone..."
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>

        <select className="m3-input" value={filters.region} onChange={(e) => handleFilterChange('region', e.target.value)}>
          <option value="">All 14 Regions</option>
          {UZBEKISTAN_REGIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>

        <select className="m3-input" value={filters.program} onChange={(e) => handleFilterChange('program', e.target.value)}>
          <option value="">All Programs</option>
          <option value="GKS">GKS</option>
          <option value="IELTS">IELTS</option>
          <option value="TOPIK">TOPIK</option>
          <option value="German">German</option>
          <option value="Turkish">Turkish</option>
          <option value="Chinese">Chinese</option>
          <option value="Local">Local</option>
        </select>

        <select className="m3-input" value={filters.status} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Payment Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="unpaid">Unpaid</option>
          <option value="overdue">Overdue</option>
        </select>

        <select className="m3-input" value={filters.groupId} onChange={(e) => handleFilterChange('groupId', e.target.value)}>
          <option value="">All Groups</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>{g.name} ({g.studentCount}/{g.maxCapacity})</option>
          ))}
        </select>
      </div>

      {/* Extra cert/sort row */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <select className="m3-input !w-auto !py-1.5" value={filters.language} onChange={(e) => handleFilterChange('language', e.target.value)}>
          <option value="">All 5 Languages</option>
          <option value="English">English</option>
          <option value="Korean">Korean</option>
          <option value="German">German</option>
          <option value="Turkish">Turkish</option>
          <option value="Chinese">Chinese</option>
        </select>
        <select className="m3-input !w-auto !py-1.5" value={filters.ieltsMin} onChange={(e) => handleFilterChange('ieltsMin', e.target.value)}>
          <option value="">Any IELTS Score</option>
          <option value="6">IELTS 6.0+</option>
          <option value="7">IELTS 7.0+</option>
          <option value="7.5">IELTS 7.5+</option>
        </select>
        <select className="m3-input !w-auto !py-1.5" value={filters.topikLevel} onChange={(e) => handleFilterChange('topikLevel', e.target.value)}>
          <option value="">Any TOPIK Level</option>
          <option value="2">TOPIK 2+</option>
          <option value="3">TOPIK 3+</option>
          <option value="4">TOPIK 4+</option>
          <option value="5">TOPIK 5+</option>
        </select>
        <select className="m3-input !w-auto !py-1.5" value={filters.sortBy} onChange={(e) => handleFilterChange('sortBy', e.target.value)}>
          <option value="id">Sort by ID</option>
          <option value="lastName">Sort by Name</option>
          <option value="region">Sort by Region</option>
          <option value="monthlyFee">Sort by Fee</option>
        </select>
        <button
          onClick={() => handleFilterChange('order', filters.order === 'asc' ? 'desc' : 'asc')}
          className="m3-btn-outlined !py-1.5 !px-3 !text-xs"
        >
          Order: {filters.order.toUpperCase()}
        </button>
      </div>

      {/* Table */}
      <div className="m3-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-m3-surfaceVariant text-xs uppercase tracking-wide text-m3-textSecondary border-b border-m3-borderLight">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Student</th>
                <th className="px-4 py-3 text-left font-medium">Passport & Phone</th>
                <th className="px-4 py-3 text-left font-medium">Region</th>
                <th className="px-4 py-3 text-left font-medium">Group / Program</th>
                <th className="px-4 py-3 text-left font-medium">Certs</th>
                <th className="px-4 py-3 text-left font-medium">Payment</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-m3-borderLight">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-m3-textSecondary">Loading students...</td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-m3-textMuted">No students match your filters.</td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => setSelectedStudentId(s.id)}
                    className="hover:bg-m3-primaryContainer/20 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveFileUrl(s.avatarUrl)}
                          alt={s.fullName}
                          className="w-9 h-9 rounded-full object-cover shrink-0 border border-m3-borderLight"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-m3-text truncate">{s.fullName}</p>
                          <p className="text-xs text-m3-textMuted">#{s.id} • {s.studyStage.replace('_', ' ')}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-medium text-m3-text">{s.passportId}</p>
                      <p className="text-xs text-m3-textSecondary">{s.phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-m3-text">{s.region}</p>
                      <p className="text-xs text-m3-textMuted">{s.district}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                        <Badge status={s.program} />
                        {s.language && <Badge status={s.language} />}
                        <span className="text-xs font-medium text-m3-text">{s.groupName}</span>
                      </div>
                      <p className="text-[11px] text-m3-textMuted">{s.teacherName}</p>
                    </td>
                    <td className="px-4 py-3 text-xs space-y-0.5">
                      {s.ielts?.hasCertificate && <p className="text-m3-primary font-medium">IELTS {s.ielts.score}</p>}
                      {s.topik?.hasCertificate && <p className="text-m3-success font-medium">TOPIK {s.topik.level}</p>}
                      {!s.ielts?.hasCertificate && !s.topik?.hasCertificate && <span className="text-m3-textMuted">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={s.paymentStatus} />
                      <p className="text-[11px] text-m3-textMuted mt-0.5">{formatUZS(s.monthlyFee)}</p>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStudentId(s.id);
                        }}
                        className="p-2 rounded-full hover:bg-m3-primaryContainer text-m3-primary"
                        title="View Profile"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => handleDelete(e, s.id)}
                        className="p-2 rounded-full hover:bg-m3-dangerContainer text-m3-danger"
                        title="Delete Student"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-m3-borderLight bg-m3-surfaceVariant/50 flex items-center justify-between text-xs text-m3-textSecondary">
          <span>
            Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={pagination.page <= 1}
              onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
              className="m3-btn-outlined !px-3 !py-1.5 !text-xs"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
              className="m3-btn-outlined !px-3 !py-1.5 !text-xs"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Student Profile Drawer */}
      <StudentProfileModal
        studentId={selectedStudentId}
        onClose={() => setSelectedStudentId(null)}
        canUpdateStage
        onUpdated={fetchStudents}
      />

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setShowAddModal(false)}>
          <div className="bg-[#111827] border border-m3-border rounded-3xl max-w-xl w-full shadow-m3-3 max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-m3-borderLight flex items-center justify-between">
              <h3 className="text-lg font-bold text-m3-text">Enroll New Student</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1.5 rounded-full hover:bg-m3-surfaceContainer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4 overflow-y-auto">
              {saveError && <div className="rounded-xl bg-m3-dangerContainer text-m3-danger px-4 py-2.5 text-sm">{saveError}</div>}
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="m3-label">First Name *</label>
                  <input required className="m3-input" value={newStudent.firstName} onChange={(e) => setNewStudent({ ...newStudent, firstName: e.target.value })} />
                </div>
                <div>
                  <label className="m3-label">Last Name *</label>
                  <input required className="m3-input" value={newStudent.lastName} onChange={(e) => setNewStudent({ ...newStudent, lastName: e.target.value })} />
                </div>
                <div>
                  <label className="m3-label">Patronymic</label>
                  <input className="m3-input" value={newStudent.patronymic} onChange={(e) => setNewStudent({ ...newStudent, patronymic: e.target.value })} />
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="m3-label">Passport ID *</label>
                  <input required className="m3-input" value={newStudent.passportId} onChange={(e) => setNewStudent({ ...newStudent, passportId: e.target.value })} />
                </div>
                <div>
                  <label className="m3-label">Phone *</label>
                  <input required className="m3-input" value={newStudent.phone} onChange={(e) => setNewStudent({ ...newStudent, phone: e.target.value })} />
                </div>
                <div>
                  <label className="m3-label">Age *</label>
                  <input type="number" required className="m3-input" value={newStudent.age} onChange={(e) => setNewStudent({ ...newStudent, age: Number(e.target.value) })} />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="m3-label">Region *</label>
                  <select className="m3-input" value={newStudent.region} onChange={(e) => setNewStudent({ ...newStudent, region: e.target.value })}>
                    {UZBEKISTAN_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="m3-label">District *</label>
                  <input required className="m3-input" value={newStudent.district} onChange={(e) => setNewStudent({ ...newStudent, district: e.target.value })} />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="m3-label">Program *</label>
                  <select className="m3-input" value={newStudent.program} onChange={(e) => setNewStudent({ ...newStudent, program: e.target.value })}>
                    <option value="GKS">GKS</option>
                    <option value="IELTS">IELTS</option>
                    <option value="TOPIK">TOPIK</option>
                    <option value="Local">Local</option>
                  </select>
                </div>
                <div>
                  <label className="m3-label">Group *</label>
                  <select className="m3-input" value={newStudent.groupId} onChange={(e) => setNewStudent({ ...newStudent, groupId: Number(e.target.value) })}>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>{g.name} — {g.teacherName} ({g.studentCount}/{g.maxCapacity})</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="m3-btn-outlined">Cancel</button>
                <button type="submit" className="m3-btn-primary">Create Student</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

