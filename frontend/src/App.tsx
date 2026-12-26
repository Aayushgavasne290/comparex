import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { CardComparePage } from './pages/CardComparePage';
import { DashboardPage } from './pages/DashboardPage';
import { FdComparePage } from './pages/FdComparePage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LoanComparePage } from './pages/LoanComparePage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { VerifyAccountPage } from './pages/VerifyAccountPage';

const PRIVATE_PORTAL_PATH = __COMPAREX_ADMIN_BASE_PATH__;
const HiddenPortalPage = lazy(() =>
  import('./pages/HiddenPortalPage').then((mod) => ({
    default: mod.HiddenPortalPage,
  })),
);

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/fd-compare" element={<FdComparePage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/verify-account"
            element={
              <ProtectedRoute>
                <VerifyAccountPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/ai-assistant"
            element={
              <ProtectedRoute>
                <AiAssistantPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/loans"
            element={
              <ProtectedRoute>
                <LoanComparePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/cards"
            element={
              <ProtectedRoute>
                <CardComparePage />
              </ProtectedRoute>
            }
          />

          <Route
            path={PRIVATE_PORTAL_PATH}
            element={
              <Suspense
                fallback={
                  <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] text-xs text-slate-500">
                    Loading...
                  </div>
                }
              >
                <HiddenPortalPage />
              </Suspense>
            }
          />

          <Route
            path={`${PRIVATE_PORTAL_PATH}/*`}
            element={
              <Suspense
                fallback={
                  <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] text-xs text-slate-500">
                    Loading...
                  </div>
                }
              >
                <HiddenPortalPage />
              </Suspense>
            }
          />

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
