import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MaintenanceGate, ToolGate } from './components/SiteGate';
import { AuthProvider } from './context/AuthContext';
import { SiteConfigProvider } from './context/SiteConfigContext';
import { ThemeProvider } from './context/ThemeContext';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { CardComparePage } from './pages/CardComparePage';
import { DashboardPage } from './pages/DashboardPage';
import { FdComparePage } from './pages/FdComparePage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LoanComparePage } from './pages/LoanComparePage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { SharedComparisonPage } from './pages/SharedComparisonPage';
import { VerifyAccountPage } from './pages/VerifyAccountPage';

const PRIVATE_PORTAL_PATH = __COMPAREX_ADMIN_BASE_PATH__;
const HiddenPortalPage = lazy(() =>
  import('./pages/HiddenPortalPage').then((mod) => ({
    default: mod.HiddenPortalPage,
  })),
);

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SiteConfigProvider>
          <BrowserRouter>
          <Routes>
            <Route
              path="/login"
              element={
                <MaintenanceGate>
                  <LoginPage />
                </MaintenanceGate>
              }
            />
            <Route
              path="/fd-compare"
              element={
                <MaintenanceGate>
                  <ToolGate tool="FD">
                    <FdComparePage />
                  </ToolGate>
                </MaintenanceGate>
              }
            />
            <Route
              path="/shared/:shareToken"
              element={
                <MaintenanceGate>
                  <SharedComparisonPage />
                </MaintenanceGate>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <MaintenanceGate>
                  <ForgotPasswordPage />
                </MaintenanceGate>
              }
            />
            <Route
              path="/register"
              element={
                <MaintenanceGate>
                  <RegisterPage />
                </MaintenanceGate>
              }
            />

            <Route
              path="/dashboard"
              element={
                <MaintenanceGate>
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                </MaintenanceGate>
              }
            />

            <Route
              path="/verify-account"
              element={
                <MaintenanceGate>
                  <ProtectedRoute>
                    <VerifyAccountPage />
                  </ProtectedRoute>
                </MaintenanceGate>
              }
            />

            <Route
              path="/profile"
              element={
                <MaintenanceGate>
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                </MaintenanceGate>
              }
            />

            <Route
              path="/ai-assistant"
              element={
                <MaintenanceGate>
                  <ToolGate tool="AI_ASSISTANT">
                    <ProtectedRoute>
                      <AiAssistantPage />
                    </ProtectedRoute>
                  </ToolGate>
                </MaintenanceGate>
              }
            />

            <Route
              path="/loans"
              element={
                <MaintenanceGate>
                  <ToolGate tool="LOANS">
                    <ProtectedRoute>
                      <LoanComparePage />
                    </ProtectedRoute>
                  </ToolGate>
                </MaintenanceGate>
              }
            />

            <Route
              path="/cards"
              element={
                <MaintenanceGate>
                  <ToolGate tool="CARDS">
                    <ProtectedRoute>
                      <CardComparePage />
                    </ProtectedRoute>
                  </ToolGate>
                </MaintenanceGate>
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
        </SiteConfigProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
