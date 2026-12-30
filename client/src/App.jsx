import { useState, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import HomePage from './pages/HomePage.jsx';
import CheckerPage from './pages/CheckerPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import AlertsPage from './pages/AlertsPage.jsx';
import ArchitecturePage from './pages/ArchitecturePage.jsx';
import GenuineInternshipsPage from './pages/GenuineInternshipsPage.jsx';
import StipendInternshipsPage from './pages/StipendInternshipsPage.jsx';
import UserLoginPage from './pages/UserLoginPage.jsx';
import AdminLoginPage from './pages/AdminLoginPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';

function Toast({ toast }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.95 }}
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-slate-900 dark:bg-slate-800 border border-slate-700 text-white text-sm font-medium shadow-2xl"
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-cyan-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AppShell() {
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3200);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/checker" element={<CheckerPage onNotify={notify} />} />
          <Route path="/genuine-internships" element={<GenuineInternshipsPage onNotify={notify} />} />
          <Route path="/stipend-internships" element={<StipendInternshipsPage onNotify={notify} />} />
          <Route path="/history" element={<HistoryPage onNotify={notify} />} />
          <Route path="/alerts" element={<AlertsPage onNotify={notify} />} />
          <Route path="/architecture" element={<ArchitecturePage />} />
          <Route path="/login" element={<UserLoginPage onNotify={notify} />} />
          <Route path="/admin/login" element={<AdminLoginPage onNotify={notify} />} />
          <Route path="/admin" element={<AdminDashboardPage onNotify={notify} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <Toast toast={toast} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
