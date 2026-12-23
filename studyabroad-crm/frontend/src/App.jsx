import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import Sidebar from './components/Sidebar';
import LanguageSwitcher from './components/LanguageSwitcher';

// Public Pages
import Home from './pages/public/Home';
import Programs from './pages/public/Programs';
import About from './pages/public/About';
import Login from './pages/public/Login';
import MiniApp from './pages/public/MiniApp';

// Admin Pages
import Dashboard from './pages/admin/Dashboard';
import Students from './pages/admin/Students';
import TeachersGroups from './pages/admin/TeachersGroups';
import Attendance from './pages/admin/Attendance';
import Payments from './pages/admin/Payments';
import Documents from './pages/admin/Documents';
import Applications from './pages/admin/Applications';

// Teacher Pages
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherAttendance from './pages/teacher/TeacherAttendance';

function ProtectedLayout({ allowedRoles, children }) {
  const { user, loading, isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-m3-surfaceVariant text-sm text-m3-textSecondary">
        Checking session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'teacher' ? '/teacher' : '/admin'} replace />;
  }

  return (
    <div className="min-h-screen flex bg-m3-surfaceVariant">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-[#0F172A]/95 backdrop-blur border-b border-m3-borderLight px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-full hover:bg-m3-surfaceContainer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-extrabold text-m3-text">
              AFAN<span className="text-m3-primary">&amp;Aboard</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher compact />
            <span className="hidden sm:inline-block text-xs font-semibold text-m3-primary capitalize bg-m3-primaryContainer px-3 py-1 rounded-full">
              {user.role}
            </span>
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto flex-1">{children}</main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/programs" element={<Programs />} />
          <Route path="/about" element={<About />} />
          <Route path="/login" element={<Login />} />
          <Route path="/mini" element={<MiniApp />} />

          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedLayout allowedRoles={['admin']}>
                <Dashboard />
              </ProtectedLayout>
            }
          />
          <Route
            path="/admin/students"
            element={
              <ProtectedLayout allowedRoles={['admin']}>
                <Students />
              </ProtectedLayout>
            }
          />
          <Route
            path="/admin/teachers-groups"
            element={
              <ProtectedLayout allowedRoles={['admin']}>
                <TeachersGroups />
              </ProtectedLayout>
            }
          />
          <Route
            path="/admin/attendance"
            element={
              <ProtectedLayout allowedRoles={['admin']}>
                <Attendance />
              </ProtectedLayout>
            }
          />
          <Route
            path="/admin/payments"
            element={
              <ProtectedLayout allowedRoles={['admin']}>
                <Payments />
              </ProtectedLayout>
            }
          />
          <Route
            path="/admin/documents"
            element={
              <ProtectedLayout allowedRoles={['admin']}>
                <Documents />
              </ProtectedLayout>
            }
          />
          <Route
            path="/admin/applications"
            element={
              <ProtectedLayout allowedRoles={['admin']}>
                <Applications />
              </ProtectedLayout>
            }
          />

          {/* Teacher Routes */}
          <Route
            path="/teacher"
            element={
              <ProtectedLayout allowedRoles={['teacher', 'admin']}>
                <TeacherDashboard />
              </ProtectedLayout>
            }
          />
          <Route
            path="/teacher/attendance"
            element={
              <ProtectedLayout allowedRoles={['teacher', 'admin']}>
                <TeacherAttendance />
              </ProtectedLayout>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </LanguageProvider>
  );
}

