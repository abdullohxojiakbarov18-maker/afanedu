import React, { useEffect, useState } from 'react';
import { ShieldCheck, Globe2, FileBadge2, ExternalLink } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Badge from '../../components/Badge';
import api, { resolveFileUrl } from '../../api/axios';
import { useLanguage } from '../../context/LanguageContext';

export default function About() {
  const { t } = useLanguage();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    api
      .get('/company-docs')
      .then((res) => setDocs(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  const DESTINATIONS = [
    { img: '/images/dest-korea.jpg', country: t('destKoreaTitle'), universities: 'SNU, Yonsei, Korea Univ, KAIST', focus: 'Korean • GKS & TOPIK' },
    { img: '/images/dest-europe.jpg', country: t('destEuropeTitle'), universities: 'TU Munich, Heidelberg, RWTH Aachen', focus: 'German • Goethe / TestDaF' },
    { img: '/images/dest-turkey.jpg', country: t('destTurkeyTitle'), universities: 'Istanbul Univ, METU, Boğaziçi', focus: 'Turkish • TÖMER / YÖS' },
    { img: '/images/dest-china.jpg', country: t('destChinaTitle'), universities: 'Tsinghua, Peking, Fudan, Zhejiang', focus: 'Chinese • HSK / CSC' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-m3-surfaceVariant">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full space-y-12">
        <section className="m3-card p-8 sm:p-10 relative overflow-hidden">
          <div className="inline-flex items-center gap-2 rounded-full bg-m3-successContainer px-3.5 py-1 text-xs font-semibold text-m3-success mb-4">
            <ShieldCheck className="w-4 h-4" />
            {t('aboutBadge')}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-m3-text">{t('aboutTitle')}</h1>
          <p className="text-base text-m3-textSecondary mt-4 max-w-3xl leading-relaxed">{t('aboutDesc')}</p>
        </section>

        {/* Destinations with real photos */}
        <section>
          <div className="flex items-center gap-2 mb-5">
            <Globe2 className="w-5 h-5 text-m3-primary" />
            <h2 className="text-2xl font-bold text-m3-text">{t('whereStudentsGo')}</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {DESTINATIONS.map((d) => (
              <div key={d.country} className="m3-card overflow-hidden flex flex-col">
                <img src={d.img} alt={d.country} className="h-40 w-full object-cover border-b border-m3-borderLight" />
                <div className="p-4">
                  <Badge status="in_progress">{d.focus}</Badge>
                  <h3 className="text-lg font-bold text-m3-text mt-2">{d.country}</h3>
                  <p className="text-xs text-m3-textSecondary mt-1 leading-relaxed">{d.universities}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Official Certificates & Licenses Gallery */}
        <section>
          <div className="flex items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-2">
              <FileBadge2 className="w-5 h-5 text-m3-primary" />
              <h2 className="text-2xl font-bold text-m3-text">{t('officialDocsTitle')}</h2>
            </div>
            <span className="text-xs font-medium text-m3-textSecondary">
              {docs.length} {t('verifiedRecords')}
            </span>
          </div>

          {loading ? (
            <div className="grid sm:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="m3-card h-72 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-6">
              {docs.map((doc) => {
                const fileUrl = resolveFileUrl(doc.fileUrl);
                const isPdf = doc.mimeType === 'application/pdf' || fileUrl?.toLowerCase().endsWith('.pdf');
                return (
                  <div key={doc.id} className="m3-card overflow-hidden flex flex-col">
                    <div
                      className="h-56 bg-[#0F172A] border-b border-m3-borderLight flex items-center justify-center overflow-hidden cursor-pointer p-3"
                      onClick={() => setPreviewDoc(doc)}
                    >
                      {isPdf ? (
                        <div className="text-center p-6">
                          <FileBadge2 className="w-12 h-12 text-m3-primary mx-auto mb-2" />
                          <p className="text-sm font-medium text-m3-text">PDF Document</p>
                        </div>
                      ) : (
                        <img
                          src={fileUrl}
                          alt={doc.title}
                          className="w-full h-full object-contain rounded-lg hover:scale-[1.02] transition"
                        />
                      )}
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <Badge status="active">{doc.category}</Badge>
                        <span className="text-xs font-mono text-m3-textMuted">{doc.docNumber}</span>
                      </div>
                      <h3 className="text-base font-bold text-m3-text">{doc.title}</h3>
                      <p className="text-xs text-m3-textSecondary mt-1.5 flex-1">{doc.description}</p>
                      <div className="pt-4 mt-3 border-t border-m3-borderLight flex justify-end">
                        <a
                          href={fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-medium text-m3-primary hover:underline inline-flex items-center gap-1"
                        >
                          {t('openFullDoc')} <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div className="max-w-4xl w-full bg-[#111827] border border-m3-border rounded-3xl overflow-hidden shadow-m3-3" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-m3-borderLight flex items-center justify-between">
              <h3 className="font-bold text-m3-text">{previewDoc.title}</h3>
              <button onClick={() => setPreviewDoc(null)} className="m3-btn-outlined !py-1.5 !px-3 !text-xs">
                {t('close')}
              </button>
            </div>
            <div className="p-4 bg-[#0B1120] flex items-center justify-center max-h-[80vh] overflow-auto">
              <img src={resolveFileUrl(previewDoc.fileUrl)} alt={previewDoc.title} className="max-w-full rounded-xl" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
