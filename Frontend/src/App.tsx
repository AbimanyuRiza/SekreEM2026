import { lazy, Suspense } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute, SekumRoute } from "@/components/auth/RouteGuard";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";

// === ROUTE-BASED LAZY IMPORTS ===
const Login = lazy(() => import("./pages/Login"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Profile = lazy(() => import("./pages/Profile"));
const Calendar = lazy(() => import("./pages/Calendar"));
const KenalAdministrasi = lazy(() => import("./pages/KenalAdministrasi"));
const TemplatePage = lazy(() => import("./pages/TemplatePage"));
const SOPRequest = lazy(() => import("./pages/SOPRequest"));
const FormRequest = lazy(() => import("./pages/FormRequest"));
const Settings = lazy(() => import("./pages/Settings"));
const NotFound = lazy(() => import("./pages/NotFound"));
const SOPPerizinan = lazy(() => import("./pages/SOPPerizinan"));
const SOPPeminjamanRuang = lazy(() => import("./pages/SOPPeminjamanRuang"));
const FormatProposal = lazy(() => import("./pages/FormatProposal"));
const FormatLPJ = lazy(() => import("./pages/FormatLPJ"));
const KetentuanPenulisan = lazy(() => import("./pages/KetentuanPenulisan"));
const GenerateSurat = lazy(() => import("./pages/GenerateSurat"));

const queryClient = new QueryClient();

const PageLoader = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="text-center space-y-3">
      <div className="w-12 h-12 border-4 border-pink-pastel/30 border-t-pink-pastel rounded-full animate-spin mx-auto" />
      <p className="text-xs font-semibold text-muted-foreground">
        Memuat halaman...
      </p>
    </div>
  </div>
);

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Sonner richColors position="top-right" closeButton />
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Auth Routes */}
              <Route path="/" element={<Login />} />
              <Route path="/login" element={<Login />} />

              {/* Protected Authenticated Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/calendar"
                element={
                  <ProtectedRoute>
                    <Calendar />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/kenal-administrasi"
                element={
                  <ProtectedRoute>
                    <KenalAdministrasi />
                  </ProtectedRoute>
                }
              />

              {/* Sekum-Only Route */}
              <Route
                path="/generate-surat"
                element={
                  <SekumRoute>
                    <GenerateSurat />
                  </SekumRoute>
                }
              />

              {/* SOP & Administrasi Routes */}
              <Route
                path="/sop/perizinan"
                element={
                  <ProtectedRoute>
                    <SOPPerizinan />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/sop/peminjaman-ruang"
                element={
                  <ProtectedRoute>
                    <SOPPeminjamanRuang />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/sop/format-proposal"
                element={
                  <ProtectedRoute>
                    <FormatProposal />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/sop/format-lpj"
                element={
                  <ProtectedRoute>
                    <FormatLPJ />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/sop/ketentuan-penulisan"
                element={
                  <ProtectedRoute>
                    <KetentuanPenulisan />
                  </ProtectedRoute>
                }
              />

              {/* Template & Request Routes */}
              <Route
                path="/template/:type"
                element={
                  <ProtectedRoute>
                    <TemplatePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/sop-request"
                element={
                  <ProtectedRoute>
                    <SOPRequest />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/form-request"
                element={
                  <ProtectedRoute>
                    <FormRequest />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute>
                    <Settings />
                  </ProtectedRoute>
                }
              />

              {/* Redirects & 404 */}
              <Route
                path="/index"
                element={<Navigate to="/dashboard" replace />}
              />
              <Route
                path="/sop-perizinan"
                element={<Navigate to="/sop/perizinan" replace />}
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
