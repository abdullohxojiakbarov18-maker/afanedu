import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  BookOpen,
  CalendarCheck,
  CreditCard,
  FileBadge2,
  Inbox,
  LogOut,
  ExternalLink,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function Sidebar({ mobileOpen, onClose }) {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const ADMIN_ITEMS = [
    { to: '/admin', label: t('sideDashboard'), icon: LayoutDashboard, end: true },
    { to: '/admin/students', label: t('sideStudents'), icon: Users },
    { to: '/admin/teachers-groups', label: t('sideTeachersGroups'), icon: BookOpen },
    { to: '/admin/attendance', label: t('sideAttendance'), icon: CalendarCheck },
    { to: '/admin/payments', label: t('sidePayments'), icon: CreditCard },
    { to: '/admin/documents', label: t('sideDocuments'), icon: FileBadge2 },
    { to: '/admin/applications', label: t('sideApplications'), icon: Inbox },
  ];

  const TEACHER_ITEMS = [
    { to: '/teacher', label: t('sideMyGroups'), icon: LayoutDashboard, end: true },
    { to: '/teacher/attendance', label: t('sideDailyAttendance'), icon: CalendarCheck },
  ];

  const items = user?.role === 'teacher' ? TEACHER_ITEMS : ADMIN_ITEMS;

  const content = (
    <div className="flex flex-col h-full bg-[#0F172A] border-r border-m3-borderLight w-64">
      <div className="h-16 px-5 flex items-center justify-between border-b border-m3-borderLight">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#4F9CF9] to-[#2563EB] text-[#061224] flex items-center justify-center shadow-sm">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-extrabold text-m3-text">
              AFAN<span className="text-m3-primary">&amp;Aboard</span>
            </p>
            <p className="text-[11px] font-medium text-m3-primary capitalize">{user?.role} Workspace</p>
          </div>
        </Link>
        {mobileOpen && (
          <button onClick={onClose} className="lg:hidden p-1.5 rounded-full hover:bg-m3-surfaceContainer">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-medium transition ${
                  isActive
                    ? 'bg-m3-primaryContainer text-m3-onPrimaryContainer border border-m3-primary/25'
                    : 'text-m3-textSecondary hover:bg-m3-surfaceContainer hover:text-m3-text'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        <div className="pt-4 mt-4 border-t border-m3-borderLight">
          <Link
            to="/"
            className="flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-medium text-m3-textSecondary hover:bg-m3-surfaceContainer hover:text-m3-text transition"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            <span>{t('sidePublic')}</span>
          </Link>
        </div>
      </nav>

      <div className="p-3 border-t border-m3-borderLight">
        <div className="rounded-2xl bg-[#1E293B]/60 border border-m3-border/60 p-3 mb-2">
          <p className="text-sm font-semibold text-m3-text truncate">{user?.name}</p>
          <p className="text-xs text-m3-textSecondary truncate">{user?.email}</p>
        </div>
        <button
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="w-full flex items-center justify-center gap-2 rounded-full border border-m3-border px-4 py-2 text-sm font-medium text-m3-textSecondary hover:bg-m3-dangerContainer hover:text-m3-danger hover:border-m3-danger/30 transition"
        >
          <LogOut className="w-4 h-4" />
          {t('signOut')}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-[1px]" onClick={onClose} />
          <div className="relative z-10 h-full shadow-m3-3">{content}</div>
        </div>
      )}
    </>
  );
}
