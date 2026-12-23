import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Lock, Mail, ShieldCheck, UserCheck } from 'lucide-react';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export default function Login() {
  const { login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(user.role === 'teacher' ? '/teacher' : '/admin');
    } catch (err) {
      setError(err.response?.data?.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (role) => {
    if (role === 'admin') {
      setEmail('admin@studyabroad.uz');
      setPassword('Admin123!');
    } else {
      setEmail('teacher1@studyabroad.uz');
      setPassword('Teacher123!');
    }
    setError('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-m3-surfaceVariant">
      <Navbar />

      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-4xl m3-card overflow-hidden grid md:grid-cols-12 shadow-m3-3">
          {/* Left visual panel */}
          <div className="hidden md:block md:col-span-5 relative">
            <img src="/images/dest-korea.jpg" alt="AFAN&Aboard Campus" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/50 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6">
              <p className="text-xl font-extrabold text-white">AFAN<span className="text-m3-primary">&amp;Aboard</span></p>
              <p className="text-xs text-slate-300 mt-1">{t('heroBadge')}</p>
            </div>
          </div>

          {/* Form panel */}
          <div className="md:col-span-7 p-8 sm:p-10 bg-[#111827]">
            <div className="mb-7">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#4F9CF9] to-[#2563EB] text-[#061224] flex items-center justify-center mb-3 shadow-sm">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-extrabold text-m3-text">{t('loginTitle')}</h1>
              <p className="text-sm text-m3-textSecondary mt-1">{t('loginSubtitle')}</p>
            </div>

            {error && (
              <div className="mb-4 rounded-2xl bg-m3-dangerContainer text-m3-danger px-4 py-3 text-sm font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="m3-label">{t('emailLabel')}</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-m3-textMuted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    className="m3-input pl-10"
                    placeholder={t('emailPlaceholder')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="m3-label">{t('passwordLabel')}</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-m3-textMuted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    className="m3-input pl-10"
                    placeholder={t('passwordPlaceholder')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <button type="submit" disabled={loading} className="m3-btn-primary w-full !py-3">
                {loading ? t('signingIn') : t('signInBtn')}
              </button>
            </form>

            <div className="mt-7 pt-6 border-t border-m3-borderLight space-y-2.5">
              <p className="text-xs font-medium text-m3-textSecondary text-center">{t('demoCreds')}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => quickFill('admin')}
                  className="rounded-xl border border-m3-border bg-[#0F172A] px-3 py-2.5 text-xs font-medium text-m3-text hover:bg-m3-primaryContainer hover:text-m3-onPrimaryContainer transition flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4 text-m3-primary" />
                  {t('adminDemo')}
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('teacher')}
                  className="rounded-xl border border-m3-border bg-[#0F172A] px-3 py-2.5 text-xs font-medium text-m3-text hover:bg-m3-successContainer hover:text-m3-success transition flex items-center justify-center gap-1.5"
                >
                  <UserCheck className="w-4 h-4 text-m3-success" />
                  {t('teacherDemo')}
                </button>
              </div>
              <p className="text-[11px] text-m3-textMuted text-center">{t('teachersHint')}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
