import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { GraduationCap, Menu, X, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const navLinks = [
    { to: '/', label: t('navHome') },
    { to: '/programs', label: t('navPrograms') },
    { to: '/about', label: t('navAbout') },
  ];

  const dashboardPath = user?.role === 'teacher' ? '/teacher' : '/admin';

  return (
    <header className="sticky top-0 z-40 bg-[#0B1120]/90 backdrop-blur-md border-b border-m3-borderLight">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#4F9CF9] to-[#2563EB] text-[#061224] flex items-center justify-center shadow-sm group-hover:scale-105 transition">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span className="text-base font-extrabold text-m3-text tracking-tight">
              AFAN<span className="text-m3-primary">&amp;Aboard</span>
            </span>
            <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-wider text-m3-textMuted">
              {t('tagline')}
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `px-4 py-2 rounded-full text-sm font-medium transition ${
                  isActive
                    ? 'bg-m3-primaryContainer text-m3-onPrimaryContainer border border-m3-primary/25'
                    : 'text-m3-textSecondary hover:bg-m3-surfaceContainer hover:text-m3-text'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <LanguageSwitcher />
          {isAuthenticated ? (
            <>
              <Link to={dashboardPath} className="m3-btn-tonal">
                <LayoutDashboard className="w-4 h-4" />
                {user.role === 'teacher' ? t('teacherPanel') : t('adminPanel')}
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="m3-btn-outlined"
              >
                <LogOut className="w-4 h-4" />
                {t('signOut')}
              </button>
            </>
          ) : (
            <>
              <Link to="/programs" className="m3-btn-outlined">
                {t('applyNow')}
              </Link>
              <Link to="/login" className="m3-btn-primary">
                {t('portalLogin')}
              </Link>
            </>
          )}
        </div>

        <div className="flex md:hidden items-center gap-2">
          <LanguageSwitcher compact />
          <button
            onClick={() => setOpen((v) => !v)}
            className="p-2 rounded-full hover:bg-m3-surfaceContainer text-m3-text"
            aria-label="Toggle menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-m3-borderLight bg-[#111827] px-4 py-3 space-y-1.5 shadow-m3-2">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block px-4 py-2.5 rounded-xl text-sm font-medium ${
                  isActive ? 'bg-m3-primaryContainer text-m3-onPrimaryContainer' : 'text-m3-textSecondary hover:bg-m3-surfaceContainer'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-2 border-t border-m3-borderLight flex flex-col gap-2">
            {isAuthenticated ? (
              <Link to={dashboardPath} onClick={() => setOpen(false)} className="m3-btn-primary w-full">
                {user.role === 'teacher' ? t('teacherPanel') : t('adminPanel')}
              </Link>
            ) : (
              <Link to="/login" onClick={() => setOpen(false)} className="m3-btn-primary w-full">
                {t('portalLogin')}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
