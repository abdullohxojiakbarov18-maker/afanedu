import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const OPTIONS = [
  { code: 'ru', label: 'RU', title: 'Русский' },
  { code: 'uz', label: 'UZ', title: "O'zbek" },
  { code: 'en', label: 'EN', title: 'English' },
];

export default function LanguageSwitcher({ compact = false }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className="inline-flex items-center gap-0.5 rounded-full bg-[#0F172A] p-1 border border-m3-border shadow-inner"
      role="group"
      aria-label="Language switcher"
    >
      {!compact && <Globe className="w-3.5 h-3.5 text-m3-textSecondary ml-2 mr-1 hidden sm:block" />}
      {OPTIONS.map((opt) => {
        const active = lang === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            title={opt.title}
            onClick={() => setLang(opt.code)}
            className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all duration-150 ${
              active
                ? 'bg-m3-primary text-[#061224] shadow-sm'
                : 'text-m3-textSecondary hover:text-m3-text'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
