import React, { useEffect, useState } from 'react';
import {
  GraduationCap,
  Home,
  BookOpen,
  Send,
  ShieldCheck,
  Globe2,
  Phone,
  MapPin,
  Clock,
  CheckCircle2,
  ExternalLink,
  Languages,
} from 'lucide-react';
import api, { formatUZS, resolveFileUrl, UZBEKISTAN_REGIONS } from '../../api/axios';
import { useLanguage } from '../../context/LanguageContext';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import Badge from '../../components/Badge';

const PROGRAM_IMAGES = {
  GKS: '/images/dest-korea.jpg',
  TOPIK: '/images/dest-korea.jpg',
  German: '/images/dest-europe.jpg',
  Turkish: '/images/dest-turkey.jpg',
  Chinese: '/images/dest-china.jpg',
  IELTS: '/images/hero-campus.jpg',
  Local: '/images/hero-campus.jpg',
};

export default function MiniApp() {
  const { t, tProgram } = useLanguage();
  const [tab, setTab] = useState('home');
  const [programs, setPrograms] = useState([]);
  const [docs, setDocs] = useState([]);
  const [tgUser, setTgUser] = useState(null);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    region: 'Tashkent City',
    program: 'GKS',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    // Initialize Telegram WebApp SDK when opened inside Telegram
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      const user = tg.initDataUnsafe?.user;
      if (user) {
        setTgUser(user);
        setForm((prev) => ({
          ...prev,
          fullName: [user.first_name, user.last_name].filter(Boolean).join(' ') || prev.fullName,
        }));
      }
    }

    api.get('/programs').then((res) => setPrograms(res.data.data || [])).catch(() => {});
    api.get('/company-docs').then((res) => setDocs(res.data.data || [])).catch(() => {});
  }, []);

  const openApplyFor = (code) => {
    setFeedback(null);
    setForm((prev) => ({ ...prev, program: code }));
    setTab('apply');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const payload = {
        ...form,
        source: 'telegram',
        notes: form.notes || (tgUser ? `Mini App (@${tgUser.username || tgUser.id})` : 'Telegram Mini App'),
      };
      const res = await api.post('/applications', payload);
      setFeedback({ type: 'success', text: res.data?.message || 'Ariza muvaffaqiyatli yuborildi!' });
      setForm((f) => ({ ...f, phone: '', notes: '' }));
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred?.('success');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Xatolik yuz berdi. Qaytadan urinib ko‘ring.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const studyLangs = [
    { code: 'EN', name: t('langEnglish'), exam: 'IELTS', cls: 'bg-[#172A4D] text-[#93C5FD]' },
    { code: 'KR', name: t('langKorean'), exam: 'TOPIK / GKS', cls: 'bg-[#064E3B] text-[#6EE7B7]' },
    { code: 'DE', name: t('langGerman'), exam: 'Goethe', cls: 'bg-[#451A03] text-[#FCD34D]' },
    { code: 'TR', name: t('langTurkish'), exam: 'TÖMER', cls: 'bg-[#450A0A] text-[#FCA5A5]' },
    { code: 'CN', name: t('langChinese'), exam: 'HSK', cls: 'bg-[#2E1065] text-[#D8B4FE]' },
  ];

  const destCards = [
    { img: '/images/dest-korea.jpg', title: t('destKoreaTitle'), sub: t('destKoreaSub') },
    { img: '/images/dest-europe.jpg', title: t('destEuropeTitle'), sub: t('destEuropeSub') },
    { img: '/images/dest-turkey.jpg', title: t('destTurkeyTitle'), sub: t('destTurkeySub') },
    { img: '/images/dest-china.jpg', title: t('destChinaTitle'), sub: t('destChinaSub') },
  ];

  return (
    <div className="min-h-screen bg-[#0B1120] text-m3-text flex flex-col max-w-md mx-auto border-x border-m3-borderLight/60 shadow-2xl">
      {/* Compact Sticky Mini Header */}
      <header className="sticky top-0 z-30 h-14 px-4 bg-[#0B1120]/95 backdrop-blur-md border-b border-m3-borderLight flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#4F9CF9] to-[#2563EB] text-[#061224] flex items-center justify-center shadow-sm">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-extrabold">
              AFAN<span className="text-m3-primary">&amp;Aboard</span>
            </p>
            <p className="text-[10px] text-m3-textMuted">Mini App</p>
          </div>
        </div>
        <LanguageSwitcher compact />
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 p-4 pb-24 space-y-5 overflow-y-auto">
        {tab === 'home' && (
          <>
            {/* Mini Hero Card */}
            <div className="relative rounded-3xl overflow-hidden border border-m3-border shadow-m3-2">
              <img
                src="/images/hero-campus.jpg"
                alt="AFAN&Aboard"
                className="w-full h-48 object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/60 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4 space-y-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-m3-primaryContainer/90 border border-m3-primary/30 px-2.5 py-0.5 text-[10px] font-semibold text-m3-onPrimaryContainer">
                  <ShieldCheck className="w-3 h-3" /> {t('cohortBadge')}
                </span>
                <h1 className="text-lg font-extrabold leading-snug text-white">
                  {tgUser ? `Salom, ${tgUser.first_name}! 👋` : `${t('heroTitle1')} ${t('heroTitleAccent')}`}
                </h1>
                <div className="flex items-center gap-2 pt-1">
                  <button onClick={() => setTab('apply')} className="m3-btn-primary !py-1.5 !px-4 !text-xs">
                    <Send className="w-3.5 h-3.5" /> {t('applyNow')}
                  </button>
                  <button onClick={() => setTab('programs')} className="m3-btn-outlined !py-1.5 !px-3.5 !text-xs">
                    {t('navPrograms')}
                  </button>
                </div>
              </div>
            </div>

            {/* Compact KPI Grid */}
            <div className="grid grid-cols-4 gap-2">
              <MiniKpi value="200" label={t('statStudents').split(' ')[0]} tone="text-m3-primary" />
              <MiniKpi value="14" label={t('statRegions').split(' ')[0]} tone="text-m3-success" />
              <MiniKpi value="11" label={t('statTeachers').split(' ')[0]} tone="text-m3-purple" />
              <MiniKpi value="22" label={t('statGroups').split(' ')[0]} tone="text-m3-warning" />
            </div>

            {/* 5 Study Languages */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-m3-primary flex items-center gap-1.5">
                <Languages className="w-3.5 h-3.5" /> {t('studyLangsTitle')}
              </h2>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {studyLangs.map((l) => (
                  <div key={l.code} className="shrink-0 rounded-2xl bg-[#111827] border border-m3-border p-3 w-28">
                    <span className={`inline-flex rounded-lg px-2 py-0.5 text-[10px] font-bold ${l.cls}`}>
                      {l.code}
                    </span>
                    <p className="text-xs font-bold text-m3-text mt-2 truncate">{l.name}</p>
                    <p className="text-[10px] text-m3-textMuted truncate">{l.exam}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Destinations Carousel */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-m3-primary">
                {t('galleryTitle')}
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                {destCards.map((d) => (
                  <button
                    key={d.title}
                    type="button"
                    onClick={() => setTab('programs')}
                    className="relative h-28 rounded-2xl overflow-hidden border border-m3-border text-left"
                  >
                    <img src={d.img} alt={d.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/30 to-transparent" />
                    <div className="absolute bottom-2 left-2.5 right-2">
                      <p className="text-xs font-bold text-white leading-tight">{d.title}</p>
                      <p className="text-[9px] text-slate-300 truncate">{d.sub}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === 'programs' && (
          <div className="space-y-3">
            <div>
              <h1 className="text-lg font-extrabold text-m3-text">{t('programsTitle')}</h1>
              <p className="text-xs text-m3-textSecondary">{t('programsSubtitle')}</p>
            </div>
            {programs.map((p) => {
              const loc = tProgram(p.code, p.title, p.description);
              return (
                <div key={p.id} className="m3-card overflow-hidden">
                  <div className="relative h-28">
                    <img
                      src={PROGRAM_IMAGES[p.code] || '/images/hero-campus.jpg'}
                      alt={loc.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111827] via-transparent to-transparent" />
                    <div className="absolute bottom-2 left-3 flex gap-1.5">
                      <Badge status={p.code}>{p.code}</Badge>
                      {p.language && <Badge status={p.language}>{p.language}</Badge>}
                    </div>
                  </div>
                  <div className="p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-m3-text">{loc.title}</h3>
                      <span className="text-xs font-bold text-m3-primary shrink-0">{formatUZS(p.monthlyFee)}</span>
                    </div>
                    <p className="text-xs text-m3-textSecondary leading-relaxed">{loc.desc}</p>
                    <div className="flex items-center justify-between pt-2 border-t border-m3-borderLight text-[11px] text-m3-textMuted">
                      <span className="inline-flex items-center gap-1"><Globe2 className="w-3 h-3" /> {p.country}</span>
                      <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {p.duration}</span>
                      <button onClick={() => openApplyFor(p.code)} className="m3-btn-tonal !py-1 !px-3 !text-[11px]">
                        {t('apply')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'apply' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-lg font-extrabold text-m3-text">{t('modalTitle')}</h1>
              <p className="text-xs text-m3-textSecondary">{t('programsSubtitle')}</p>
            </div>

            {feedback && (
              <div
                className={`rounded-2xl p-3.5 text-xs font-medium flex items-center gap-2 ${
                  feedback.type === 'success'
                    ? 'bg-m3-successContainer text-m3-success'
                    : 'bg-m3-dangerContainer text-m3-danger'
                }`}
              >
                {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                <span>{feedback.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="m3-card p-4 space-y-3.5">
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
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="m3-label">{t('programLabel')}</label>
                  <select
                    className="m3-input"
                    value={form.program}
                    onChange={(e) => setForm({ ...form, program: e.target.value })}
                  >
                    <option value="GKS">GKS</option>
                    <option value="IELTS">IELTS</option>
                    <option value="TOPIK">TOPIK</option>
                    <option value="German">German</option>
                    <option value="Turkish">Turkish</option>
                    <option value="Chinese">Chinese</option>
                    <option value="Local">Local</option>
                  </select>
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
              <button type="submit" disabled={submitting} className="m3-btn-primary w-full !py-3">
                <Send className="w-4 h-4" />
                {submitting ? t('submitting') : t('submitApp')}
              </button>
            </form>
          </div>
        )}

        {tab === 'about' && (
          <div className="space-y-4">
            <div className="m3-card p-4 space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-m3-successContainer px-2.5 py-0.5 text-[10px] font-semibold text-m3-success">
                <ShieldCheck className="w-3 h-3" /> {t('aboutBadge')}
              </div>
              <h1 className="text-lg font-extrabold text-m3-text">{t('aboutTitle')}</h1>
              <p className="text-xs text-m3-textSecondary leading-relaxed">{t('aboutDesc')}</p>
              <div className="pt-2 space-y-1.5 text-xs text-m3-textSecondary">
                <p className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-m3-primary" /> Toshkent, Amir Temur 107B</p>
                <p className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-m3-primary" /> +998 71 200-00-00</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-m3-primary">
                {t('officialDocsTitle')}
              </h2>
              {docs.map((doc) => (
                <a
                  key={doc.id}
                  href={resolveFileUrl(doc.fileUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="m3-card p-3 flex items-center gap-3 hover:border-m3-primary/40 transition"
                >
                  <img
                    src={resolveFileUrl(doc.fileUrl)}
                    alt={doc.title}
                    className="w-14 h-12 rounded-lg object-cover bg-[#0F172A] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-m3-text truncate">{doc.title}</p>
                    <p className="text-[10px] text-m3-textMuted">{doc.category} • {doc.docNumber}</p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-m3-primary shrink-0" />
                </a>
              ))}
            </div>

            <a
              href="/"
              className="m3-btn-outlined w-full text-xs"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Katta saytga o‘tish (AFAN&amp;Aboard)
            </a>
          </div>
        )}
      </main>

      {/* Bottom Tab Navigation */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-40 h-16 bg-[#0F172A]/95 backdrop-blur-md border-t border-m3-borderLight grid grid-cols-4 px-2">
        {[
          { id: 'home', label: t('navHome'), icon: Home },
          { id: 'programs', label: t('navPrograms'), icon: BookOpen },
          { id: 'apply', label: t('apply'), icon: Send },
          { id: 'about', label: t('navAbout'), icon: ShieldCheck },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="flex flex-col items-center justify-center gap-1 transition"
            >
              <div
                className={`px-4 py-1 rounded-full transition ${
                  active ? 'bg-m3-primaryContainer text-m3-primary' : 'text-m3-textMuted'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className={`text-[10px] font-semibold ${active ? 'text-m3-primary' : 'text-m3-textMuted'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function MiniKpi({ value, label, tone }) {
  return (
    <div className="rounded-2xl bg-[#111827] border border-m3-border p-2.5 text-center">
      <p className={`text-lg font-extrabold leading-none ${tone}`}>{value}</p>
      <p className="text-[9px] text-m3-textMuted mt-1 truncate">{label}</p>
    </div>
  );
}

