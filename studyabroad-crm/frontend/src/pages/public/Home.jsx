import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Globe2, Award, Users, ShieldCheck, Send, BookOpen, Languages } from 'lucide-react';
import Navbar from '../../components/Navbar';
import api, { formatUZS } from '../../api/axios';
import Badge from '../../components/Badge';
import { useLanguage } from '../../context/LanguageContext';

export default function Home() {
  const { t, tProgram } = useLanguage();
  const [programs, setPrograms] = useState([]);

  useEffect(() => {
    api
      .get('/programs')
      .then((res) => setPrograms(res.data.data || []))
      .catch(() => {});
  }, []);

  const studyLanguages = [
    { key: 'English', label: t('langEnglish'), exam: 'IELTS / TOEFL', badge: 'EN', color: 'from-[#4F9CF9] to-[#2563EB]', bg: 'bg-[#172A4D] text-[#93C5FD]' },
    { key: 'Korean', label: t('langKorean'), exam: 'TOPIK / GKS', badge: 'KR', color: 'from-[#34D399] to-[#059669]', bg: 'bg-[#064E3B] text-[#6EE7B7]' },
    { key: 'German', label: t('langGerman'), exam: 'Goethe / TestDaF', badge: 'DE', color: 'from-[#FBBF24] to-[#D97706]', bg: 'bg-[#451A03] text-[#FCD34D]' },
    { key: 'Turkish', label: t('langTurkish'), exam: 'TÖMER / YÖS', badge: 'TR', color: 'from-[#F87171] to-[#DC2626]', bg: 'bg-[#450A0A] text-[#FCA5A5]' },
    { key: 'Chinese', label: t('langChinese'), exam: 'HSK 1–6 / CSC', badge: 'CN', color: 'from-[#C084FC] to-[#7E22CE]', bg: 'bg-[#2E1065] text-[#D8B4FE]' },
  ];

  const destinationGallery = [
    { img: '/images/dest-korea.jpg', title: t('destKoreaTitle'), sub: t('destKoreaSub') },
    { img: '/images/dest-europe.jpg', title: t('destEuropeTitle'), sub: t('destEuropeSub') },
    { img: '/images/dest-turkey.jpg', title: t('destTurkeyTitle'), sub: t('destTurkeySub') },
    { img: '/images/dest-china.jpg', title: t('destChinaTitle'), sub: t('destChinaSub') },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-m3-surfaceVariant">
      <Navbar />

      {/* Hero Section with photorealistic campus image */}
      <section className="relative overflow-hidden border-b border-m3-borderLight">
        <div className="absolute inset-0">
          <img
            src="/images/hero-campus.jpg"
            alt="AFAN&Aboard International Campus"
            className="w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1120] via-[#0B1120]/90 to-[#0B1120]/65" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-m3-primaryContainer/90 border border-m3-primary/30 px-4 py-1.5 text-xs font-semibold text-m3-onPrimaryContainer">
              <ShieldCheck className="w-4 h-4" />
              {t('heroBadge')}
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-m3-text tracking-tight leading-[1.10]">
              {t('heroTitle1')}{' '}
              <span className="bg-gradient-to-r from-[#60A5FA] via-[#818CF8] to-[#C084FC] bg-clip-text text-transparent">
                {t('heroTitleAccent')}
              </span>{' '}
              {t('heroTitle2')}
            </h1>
            <p className="text-base sm:text-lg text-m3-textSecondary max-w-2xl leading-relaxed">
              {t('heroDesc')}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/programs" className="m3-btn-primary !px-6 !py-3 text-base shadow-m3-2">
                {t('explorePrograms')}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/about" className="m3-btn-outlined !px-6 !py-3 text-base">
                {t('viewLicenses')}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="m3-card p-6 sm:p-8 bg-[#111827]/85 backdrop-blur-xl shadow-m3-3 space-y-6 border-m3-border">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-m3-textSecondary">{t('liveSnapshot')}</h2>
                <Badge status="active">{t('cohortBadge')}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Metric value="200" label={t('statStudents')} tone="text-m3-primary" />
                <Metric value="14" label={t('statRegions')} tone="text-m3-success" />
                <Metric value="11" label={t('statTeachers')} tone="text-m3-purple" />
                <Metric value="22" label={t('statGroups')} tone="text-m3-warning" />
              </div>
              <a
                href="https://t.me/AFAN_Aboard_bot"
                target="_blank"
                rel="noopener noreferrer"
                className="group rounded-2xl bg-[#0F172A] border border-m3-border p-4 flex items-center gap-3 hover:border-m3-primary hover:bg-m3-primaryContainer/40 transition-all cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-m3-primaryContainer text-m3-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <Send className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-m3-text group-hover:text-m3-primary transition">
                    {t('tgTitle')}
                  </p>
                  <p className="text-xs text-m3-textSecondary">{t('tgDesc')}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-m3-textMuted group-hover:text-m3-primary group-hover:translate-x-0.5 transition shrink-0" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 5 Study Languages Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 w-full">
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-wider text-m3-primary inline-flex items-center gap-1.5">
            <Languages className="w-4 h-4" />
            {t('studyLangsLabel')}
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-m3-text mt-1">{t('studyLangsTitle')}</h2>
          <p className="text-sm text-m3-textSecondary mt-1">{t('studyLangsDesc')}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {studyLanguages.map((item) => (
            <div key={item.key} className="m3-card p-5 hover:shadow-m3-2 hover:border-m3-primary/40 hover:-translate-y-0.5 transition-all">
              <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${item.color} text-white font-extrabold text-sm flex items-center justify-center shadow-sm mb-4`}>
                {item.badge}
              </div>
              <h3 className="text-base font-bold text-m3-text">{item.label}</h3>
              <p className={`inline-flex mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${item.bg}`}>
                {item.exam}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Global Campus Gallery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 w-full">
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-wider text-m3-primary">{t('galleryLabel')}</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-m3-text mt-1">{t('galleryTitle')}</h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {destinationGallery.map((d) => (
            <Link
              key={d.title}
              to="/programs"
              className="group relative h-60 rounded-2xl overflow-hidden border border-m3-border shadow-m3-2"
            >
              <img
                src={d.img}
                alt={d.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <h3 className="text-lg font-bold text-white">{d.title}</h3>
                <p className="text-xs text-slate-300 mt-0.5">{d.sub}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Programs Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-m3-primary">{t('tracksLabel')}</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-m3-text mt-1">{t('tracksTitle')}</h2>
          </div>
          <Link to="/programs" className="text-sm font-semibold text-m3-primary hover:underline inline-flex items-center gap-1">
            {t('compareAll')} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {programs.map((program) => {
            const loc = tProgram(program.code, program.title, program.description);
            return (
              <div key={program.id} className="m3-card p-6 flex flex-col hover:shadow-m3-2 hover:border-m3-primary/40 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1.5">
                    <Badge status={program.code}>{program.code}</Badge>
                    {program.language && <Badge status={program.language}>{program.language}</Badge>}
                  </div>
                  <span className="text-xs font-medium text-m3-textMuted">{program.duration}</span>
                </div>
                <h3 className="text-lg font-bold text-m3-text leading-snug">{loc.title}</h3>
                <p className="text-xs text-m3-textSecondary mt-1 inline-flex items-center gap-1">
                  <Globe2 className="w-3.5 h-3.5" /> {program.country}
                </p>
                <p className="text-sm text-m3-textSecondary mt-3 line-clamp-3 flex-1">{loc.desc}</p>
                <div className="pt-4 mt-4 border-t border-m3-borderLight flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-m3-textMuted">{t('monthlyFee')}</p>
                    <p className="text-sm font-bold text-m3-text">{formatUZS(program.monthlyFee)}</p>
                  </div>
                  <Link to={`/programs?apply=${program.code}`} className="m3-btn-tonal !px-3.5 !py-1.5 !text-xs">
                    {t('apply')}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="bg-[#0F172A] border-y border-m3-borderLight py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-m3-text">{t('whyTitle')}</h2>
            <p className="text-sm text-m3-textSecondary mt-2">{t('whyDesc')}</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <FeatureCard icon={Users} title={t('feat1Title')} desc={t('feat1Desc')} />
            <FeatureCard icon={Award} title={t('feat2Title')} desc={t('feat2Desc')} />
            <FeatureCard icon={BookOpen} title={t('feat3Title')} desc={t('feat3Desc')} />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-[#0B1120] border-t border-m3-borderLight">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-m3-textSecondary">
          <p>© {new Date().getFullYear()} {t('footerText')}</p>
          <div className="flex items-center gap-5 font-medium">
            <Link to="/programs" className="hover:text-m3-primary">{t('navPrograms')}</Link>
            <Link to="/about" className="hover:text-m3-primary">{t('navAbout')}</Link>
            <Link to="/login" className="hover:text-m3-primary">{t('portalLogin')}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Metric({ value, label, tone }) {
  return (
    <div className="rounded-2xl bg-[#0F172A] border border-m3-border p-4 hover:border-m3-primary/40 transition">
      <p className={`text-3xl font-extrabold ${tone}`}>{value}</p>
      <p className="text-xs font-medium text-m3-textSecondary mt-1">{label}</p>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, desc }) {
  return (
    <div className="rounded-2xl border border-m3-border bg-[#111827] p-6 hover:shadow-m3-2 hover:border-m3-primary/40 transition-all">
      <div className="w-11 h-11 rounded-2xl bg-m3-primaryContainer text-m3-primary flex items-center justify-center mb-4">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-base font-bold text-m3-text">{title}</h3>
      <p className="text-sm text-m3-textSecondary mt-2 leading-relaxed">{desc}</p>
    </div>
  );
}
