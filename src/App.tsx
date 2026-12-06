import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { useAuth } from './context/AuthContext';
import { VaultProvider } from './context/VaultContext';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const FolderPage = lazy(() => import('./pages/FolderPage'));
const NotFound = lazy(() => import('./pages/NotFound'));

function RequireAuth() {
  const { isAuthenticated, status } = useAuth();
  if (status === 'loading') return <div className="boot" aria-busy="true" />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return (
    <VaultProvider>
      <AppShell />
    </VaultProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="boot" aria-busy="true" />}>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route element={<RequireAuth />}>
            <Route index element={<Dashboard />} />
            <Route path="folder/:folderId" element={<FolderPage />} />
          </Route>
          <Route path="/dashboard" element={<Navigate to="/" replace />} />
          <Route path="/upload" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
