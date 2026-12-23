import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Globe2, Clock, CheckCircle2, X, Send, Users } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Badge from '../../components/Badge';
import FileUploader from '../../components/FileUploader';
import api, { formatUZS, UZBEKISTAN_REGIONS } from '../../api/axios';
import { useLanguage } from '../../context/LanguageContext';

const PROGRAM_IMAGES = {
  GKS: '/images/dest-korea.jpg',
  TOPIK: '/images/dest-korea.jpg',
  German: '/images/dest-europe.jpg',
  Turkish: '/images/dest-turkey.jpg',
  Chinese: '/images/dest-china.jpg',
  IELTS: '/images/hero-campus.jpg',
  Local: '/images/hero-campus.jpg',
};

export default function Programs() {
  const { t, tProgram } = useLanguage();
  const [searchParams] = useSearchParams();
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProgram, setSelectedProgram] = useState(null);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    region: 'Tashkent City',
    program: 'GKS',
    notes: '',
  });
  const [documentFile, setDocumentFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    api
      .get('/programs')
      .then((res) => {
        const list = res.data.data || [];
        setPrograms(list);
        const applyCode = searchParams.get('apply');
        if (applyCode) {
          const found = list.find((p) => p.code === applyCode);
          if (found) {
            setSelectedProgram(found);
            setForm((f) => ({ ...f, program: found.code }));
          }
        }
      })
      .finally(() => setLoading(false));
  }, [searchParams]);

  const openApplyModal = (program) => {
    setFeedback(null);
    setSelectedProgram(program);
    setForm((f) => ({ ...f, program: program.code }));
    setDocumentFile(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => data.append(k, v));
      data.append('source', 'website');
      if (documentFile) data.append('document', documentFile);

      const res = await api.post('/applications', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setFeedback({ type: 'success', text: res.data.message });
      setForm({ fullName: '', phone: '', region: 'Tashkent City', program: form.program, notes: '' });
      setDocumentFile(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Error submitting application.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-m3-surfaceVariant">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-m3-primary">{t('programsBadge')}</p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-m3-text mt-1">{t('programsTitle')}</h1>
            <p className="text-sm sm:text-base text-m3-textSecondary mt-2 max-w-2xl">{t('programsSubtitle')}</p>
          </div>
          <button
            onClick={() => openApplyModal(programs[0] || { code: 'GKS', title: 'GKS' })}
            className="m3-btn-primary self-start md:self-auto"
          >
            <Send className="w-4 h-4" />
            {t('submitZayavka')}
          </button>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="m3-card h-80 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {programs.map((program) => {
              const loc = tProgram(program.code, program.title, program.description);
              const imgUrl = PROGRAM_IMAGES[program.code] || '/images/hero-campus.jpg';
              return (
                <div key={program.id} className="m3-card overflow-hidden flex flex-col hover:border-m3-primary/40 transition-all">
                  <div className="relative h-44 overflow-hidden border-b border-m3-borderLight">
                    <img src={imgUrl} alt={loc.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111827] via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-4 flex items-center gap-2">
                      <Badge status={program.code}>{program.code}</Badge>
                      {program.language && <Badge status={program.language}>{program.language}</Badge>}
                    </div>
                  </div>

                  <div className="p-6 flex flex-col gap-4 flex-1">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-xs font-medium text-m3-textSecondary inline-flex items-center gap-1">
                          <Globe2 className="w-3.5 h-3.5" /> {program.country}
                        </span>
                        <h2 className="text-xl font-bold text-m3-text mt-1">{loc.title}</h2>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[11px] text-m3-textMuted">{t('monthlyFee')}</p>
                        <p className="text-base font-bold text-m3-primary">{formatUZS(program.monthlyFee)}</p>
                      </div>
                    </div>

                    <p className="text-sm text-m3-textSecondary leading-relaxed">{loc.desc}</p>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl bg-[#0F172A] border border-m3-borderLight px-3.5 py-2.5 flex items-center gap-2 text-m3-textSecondary">
                        <Clock className="w-4 h-4 text-m3-primary shrink-0" />
                        <span>{t('durationLabel')}: <strong className="text-m3-text">{program.duration}</strong></span>
                      </div>
                      <div className="rounded-xl bg-[#0F172A] border border-m3-borderLight px-3.5 py-2.5 flex items-center gap-2 text-m3-textSecondary">
                        <Users className="w-4 h-4 text-m3-success shrink-0" />
                        <span>{t('enrolledLabel')}: <strong className="text-m3-text">{program.enrolledStudents || 0}</strong></span>
                      </div>
                    </div>

                    {Array.isArray(program.highlights) && program.highlights.length > 0 && (
                      <ul className="grid sm:grid-cols-2 gap-2">
                        {program.highlights.map((h) => (
                          <li key={h} className="flex items-center gap-2 text-xs text-m3-textSecondary">
                            <CheckCircle2 className="w-4 h-4 text-m3-success shrink-0" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="pt-4 mt-auto border-t border-m3-borderLight flex items-center justify-between gap-3">
                      <span className="text-xs text-m3-textMuted">{t('intakeLabel')}: {program.intake}</span>
                      <button onClick={() => openApplyModal(program)} className="m3-btn-primary">
                        {t('applyFor')} {program.code}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Application Modal */}
      {selectedProgram && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={() => setSelectedProgram(null)}
        >
          <div
            className="w-full max-w-lg bg-[#111827] border border-m3-border rounded-3xl shadow-m3-3 overflow-hidden max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-m3-borderLight flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-m3-text">{t('modalTitle')}</h3>
                <p className="text-xs text-m3-textSecondary">{t('modalTrack')}: {selectedProgram.code}</p>
              </div>
              <button
                onClick={() => setSelectedProgram(null)}
                className="p-2 rounded-full hover:bg-m3-surfaceContainer text-m3-textSecondary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
              {feedback && (
                <div
                  className={`rounded-2xl px-4 py-3 text-sm font-medium ${
                    feedback.type === 'success'
                      ? 'bg-m3-successContainer text-m3-success'
                      : 'bg-m3-dangerContainer text-m3-danger'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <div>
                <label className="m3-label">{t('fullNameLabel')}</label>
                <input
                  required
                  className="m3-input"
                  placeholder="Karimov Azizbek"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="m3-label">{t('phoneLabel')}</label>
                  <input
                    required
                    className="m3-input"
                    placeholder="+998 90 123-45-67"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="m3-label">{t('programLabel')}</label>
                  <select
                    className="m3-input"
                    value={form.program}
                    onChange={(e) => setForm({ ...form, program: e.target.value })}
                  >
                    <option value="GKS">GKS (Korean Scholarship)</option>
                    <option value="IELTS">IELTS (English)</option>
                    <option value="TOPIK">TOPIK (Korean)</option>
                    <option value="German">German (Goethe / TestDaF)</option>
                    <option value="Turkish">Turkish (TÖMER / YÖS)</option>
                    <option value="Chinese">Chinese (HSK 1–6)</option>
                    <option value="Local">Local Universities</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="m3-label">{t('regionLabel')}</label>
                <select
                  className="m3-input"
                  value={form.region}
                  onChange={(e) => setForm({ ...form, region: e.target.value })}
                >
                  {UZBEKISTAN_REGIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="m3-label">{t('notesLabel')}</label>
                <textarea
                  rows={2}
                  className="m3-input"
                  placeholder={t('notesPlaceholder')}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>

              <FileUploader
                label={t('uploadDocLabel')}
                helperText={t('uploadDocHelper')}
                selectedFile={documentFile}
                onFileSelect={setDocumentFile}
              />

              <div className="pt-2 flex items-center justify-end gap-3">
                <button type="button" onClick={() => setSelectedProgram(null)} className="m3-btn-outlined">
                  {t('cancel')}
                </button>
                <button type="submit" disabled={submitting} className="m3-btn-primary">
                  {submitting ? t('submitting') : t('submitApp')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
