import React, { useEffect, useState } from 'react';
import { X, Phone, MapPin, IdCard, Award, Calendar, CreditCard, BookOpen, User } from 'lucide-react';
import api, { formatUZS, resolveFileUrl } from '../api/axios';
import Badge from './Badge';

export default function StudentProfileModal({ studentId, onClose, canUpdateStage = false, onUpdated }) {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [savingStage, setSavingStage] = useState(false);

  useEffect(() => {
    if (!studentId) return;
    setLoading(true);
    api
      .get(`/students/${studentId}`)
      .then((res) => setStudent(res.data.data))
      .catch(() => setStudent(null))
      .finally(() => setLoading(false));
  }, [studentId]);

  const handleStageChange = async (newStage) => {
    if (!student) return;
    setSavingStage(true);
    try {
      await api.put(`/students/${student.id}`, { studyStage: newStage });
      setStudent((prev) => ({ ...prev, studyStage: newStage }));
      onUpdated?.();
    } finally {
      setSavingStage(false);
    }
  };

  if (!studentId) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]" onClick={onClose}>
      <div
        className="w-full max-w-2xl bg-[#111827] border-l border-m3-border h-full shadow-m3-3 overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-[#0F172A] border-b border-m3-borderLight px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-m3-text">Student Profile</h2>
            <p className="text-xs text-m3-textSecondary">Complete academic, certificate & billing record</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-m3-surfaceContainer text-m3-textSecondary"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-m3-textSecondary">Loading student profile...</div>
        ) : !student ? (
          <div className="p-10 text-center text-sm text-m3-danger">Unable to load student details.</div>
        ) : (
          <div className="p-6 space-y-6 flex-1">
            {/* Header card */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-5 rounded-2xl bg-[#0F172A] border border-m3-border">
              <img
                src={resolveFileUrl(student.avatarUrl)}
                alt={student.fullName}
                className="w-16 h-16 rounded-full object-cover border-2 border-m3-primary/40 shadow-sm"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xl font-bold text-m3-text">{student.fullName}</h3>
                  <Badge status={student.program} />
                  <Badge status={student.paymentStatus} />
                </div>
                <p className="text-sm text-m3-textSecondary mt-1">
                  ID #{student.id} • {student.gender === 'female' ? 'Female' : 'Male'}, {student.age} yrs • Passport:{' '}
                  <span className="font-mono font-medium text-m3-text">{student.passportId}</span>
                </p>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-2 border-b border-m3-borderLight pb-3 overflow-x-auto">
              {[
                { id: 'overview', label: 'Overview', icon: User },
                { id: 'payments', label: `Payments (${student.paymentHistory?.length || 0})`, icon: CreditCard },
                { id: 'attendance', label: `Attendance (${student.attendanceHistory?.length || 0})`, icon: Calendar },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition whitespace-nowrap ${
                      tab === t.id
                        ? 'bg-m3-primaryContainer text-m3-onPrimaryContainer'
                        : 'text-m3-textSecondary hover:bg-m3-surfaceContainer'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {tab === 'overview' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InfoTile icon={Phone} label="Phone Number" value={student.phone} />
                  <InfoTile icon={IdCard} label="Passport ID (Synthetic)" value={student.passportId} mono />
                  <InfoTile icon={BookOpen} label="Group & Teacher" value={`${student.groupName} • ${student.teacherName}`} />
                  <InfoTile
                    icon={MapPin}
                    label="Full Address"
                    value={`${student.region}, ${student.district}${student.streetAddress ? `, ${student.streetAddress}` : ''}`}
                  />
                </div>

                {/* Study stage */}
                <div className="p-4 rounded-2xl border border-m3-border bg-[#0F172A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-m3-textSecondary">Current Study Stage</p>
                    <div className="mt-1">
                      <Badge status={student.studyStage} />
                    </div>
                  </div>
                  {canUpdateStage && (
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-m3-textSecondary">Update Stage:</label>
                      <select
                        value={student.studyStage}
                        disabled={savingStage}
                        onChange={(e) => handleStageChange(e.target.value)}
                        className="m3-input !py-1.5 !w-auto"
                      >
                        <option value="started">Started</option>
                        <option value="in_progress">In Progress</option>
                        <option value="graduated">Graduated</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Certificates */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl border border-m3-borderLight bg-m3-surfaceVariant/60">
                    <div className="flex items-center gap-2 mb-2">
                      <Award className="w-4 h-4 text-m3-primary" />
                      <h4 className="text-sm font-semibold text-m3-text">IELTS Certificate</h4>
                    </div>
                    {student.ielts?.hasCertificate ? (
                      <>
                        <p className="text-2xl font-bold text-m3-primary">Band {student.ielts.score}</p>
                        <p className="text-xs font-mono text-m3-textSecondary mt-1">{student.ielts.certId}</p>
                      </>
                    ) : (
                      <p className="text-sm text-m3-textMuted">No IELTS certificate uploaded yet</p>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl border border-m3-borderLight bg-m3-surfaceVariant/60">
                    <div className="flex items-center gap-2 mb-2">
                      <Award className="w-4 h-4 text-m3-success" />
                      <h4 className="text-sm font-semibold text-m3-text">TOPIK Certificate</h4>
                    </div>
                    {student.topik?.hasCertificate ? (
                      <>
                        <p className="text-2xl font-bold text-m3-success">Level {student.topik.level}</p>
                        <p className="text-xs font-mono text-m3-textSecondary mt-1">{student.topik.certId}</p>
                      </>
                    ) : (
                      <p className="text-sm text-m3-textMuted">No TOPIK certificate uploaded yet</p>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-2xl border border-m3-border bg-[#0F172A] flex items-center justify-between">
                  <div>
                    <p className="text-xs text-m3-textSecondary">Monthly Tuition Fee</p>
                    <p className="text-lg font-bold text-m3-text mt-0.5">{formatUZS(student.monthlyFee)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-m3-textSecondary mb-1">Current Billing Status</p>
                    <Badge status={student.paymentStatus} />
                  </div>
                </div>
              </div>
            )}

            {tab === 'payments' && (
              <div className="space-y-3">
                {(student.paymentHistory || []).length === 0 ? (
                  <p className="text-sm text-m3-textMuted text-center py-8">No payment records found.</p>
                ) : (
                  student.paymentHistory.map((p) => (
                    <div key={p.id} className="p-4 rounded-2xl border border-m3-borderLight flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-m3-text">{p.month} Tuition</p>
                        <p className="text-xs text-m3-textSecondary mt-0.5">
                          {p.method} {p.notes ? `• ${p.notes}` : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-m3-text">{formatUZS(p.amount)}</p>
                        <div className="mt-1 flex items-center justify-end gap-2">
                          <Badge status={p.status} />
                          {p.receiptUrl && (
                            <a
                              href={resolveFileUrl(p.receiptUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-m3-primary hover:underline font-medium"
                            >
                              Receipt
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'attendance' && (
              <div className="overflow-x-auto rounded-2xl border border-m3-borderLight">
                <table className="w-full text-sm">
                  <thead className="bg-m3-surfaceVariant text-xs text-m3-textSecondary">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium">Date</th>
                      <th className="px-4 py-3 text-left font-medium">Status</th>
                      <th className="px-4 py-3 text-left font-medium">Check-in</th>
                      <th className="px-4 py-3 text-left font-medium">Check-out</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-m3-borderLight">
                    {(student.attendanceHistory || []).map((a) => (
                      <tr key={a.id} className="hover:bg-m3-surfaceVariant/50">
                        <td className="px-4 py-3 font-medium text-m3-text">{a.date}</td>
                        <td className="px-4 py-3"><Badge status={a.status} /></td>
                        <td className="px-4 py-3 text-m3-textSecondary">{a.checkIn || '—'}</td>
                        <td className="px-4 py-3 text-m3-textSecondary">{a.checkOut || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function InfoTile({ icon: Icon, label, value, mono = false }) {
  return (
    <div className="p-3.5 rounded-2xl border border-m3-border bg-[#0F172A] flex items-start gap-3">
      <div className="w-9 h-9 rounded-xl bg-m3-surfaceContainer text-m3-textSecondary flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-m3-textSecondary">{label}</p>
        <p className={`text-sm font-medium text-m3-text mt-0.5 break-words ${mono ? 'font-mono' : ''}`}>{value}</p>
      </div>
    </div>
  );
}

