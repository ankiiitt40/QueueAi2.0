import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Hooks
import { useSocketSync } from './hooks/useSocketSync';

// Pages
const Dashboard = lazy(() => import('./pages/Dashboard'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const GenerateContent = lazy(() => import('./pages/GenerateContent'));
const Schedule = lazy(() => import('./pages/Schedule'));
const ContentAudit = lazy(() => import('./pages/ContentAudit'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Settings = lazy(() => import('./pages/Settings'));
const Intelligence = lazy(() => import('./pages/Intelligence'));
const TwitterCallback = lazy(() => import('./pages/TwitterCallback'));
const Pricing = lazy(() => import('./pages/Pricing'));
const AutomationCenter = lazy(() => import('./pages/AutomationCenter'));

// Components & Layouts
import Layout from './layouts/Layout';
import ProtectedRoute from './components/ProtectedRoute';

// Stores
import useAuthStore from './store/useAuthStore';

const App = () => {
  const { user } = useAuthStore();
  
  // 🛰️ Sync all real-time events via hardened hook
  useSocketSync(user);

  return (
    <>
      <Toaster 
        position="bottom-right" 
        toastOptions={{
          style: {
            background: '#111',
            color: '#fff',
            border: '1px solid #ffffff10',
            borderRadius: '12px',
            fontSize: '12px',
            padding: '12px 20px',
          }
        }} 
      />
      
      <Suspense fallback={<p className="p-6" role="status">Loading...</p>}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        
        {/* Protected Dashboard Routes */}
        <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route path="/" element={<Dashboard />} />
          <Route path="generate" element={<GenerateContent />} />
          <Route path="schedule" element={<Schedule />} />
          <Route path="audit" element={<ContentAudit />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="intelligence" element={<Intelligence />} />
          <Route path="settings" element={<Settings />} />
          <Route path="pricing" element={<Pricing />} />
          <Route path="automation" element={<AutomationCenter />} />
        </Route>

        <Route path="/callback/twitter" element={<TwitterCallback />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </>
  );
};

export default App;
