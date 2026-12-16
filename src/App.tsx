import React, { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LocalizationProvider } from "@/contexts/LocalizationContext";
import { ConfirmationProvider } from "@/contexts/ConfirmationContext";
import { SmartConfirmationDialog } from "@/components/SmartConfirmationDialog";
import { getRoleTier, type UserRole } from "@/lib/supabase";
import { getPostAuthRoute } from "@/lib/authRouting";
import { useVerification } from "@/hooks/useVerification";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { OfflineStatus } from "@/components/OfflineStatus";


// Pages - Core pages loaded immediately, others lazy-loaded for performance
import Login from "./pages/auth/Login";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import AccessError from "./pages/AccessError";
import SetupProfile from "./pages/SetupProfile";
import AuthCallback from "./pages/AuthCallback";
import { ThemeProvider } from "./components/ThemeProvider";
const Signup = lazy(() => import("./pages/auth/Signup"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));
const VerifyEmail = lazy(() => import("./pages/auth/VerifyEmail"));
const HelpPage = lazy(() => import("./pages/Help"));
const RoadmapPage = lazy(() => import("./pages/Roadmap"));
const OwnerAccessPage = lazy(() => import("./pages/OwnerAccessPage"));
const ProfilePage = lazy(() => import("./pages/Profile"));
const ProfileReviews = lazy(() => import("./pages/ProfileReviews"));

// Lazy load heavy pages for better performance
const Demo = lazy(() => import("./pages/Demo"));
const PendingVerification = lazy(() => import("./pages/PendingVerification"));
const TestButtons = lazy(() => import("./pages/TestButtons"));
const ChatPage = lazy(() => import("./pages/Chat"));
const CommandPalette = lazy(() => import("./components/CommandPalette").then(m => ({ default: m.CommandPalette })));

// Layouts
import SchoolLayout from "./components/layouts/SchoolLayout";
import DistrictLayout from "./components/layouts/DistrictLayout";
import ProvinceLayout from "./components/layouts/ProvinceLayout";
import MinistryLayout from "./components/layouts/MinistryLayout";

// School Pages - Lazy loaded for code splitting
const SchoolDashboard = lazy(() => import("./pages/school/Dashboard"));
const SchoolSubmit = lazy(() => import("./pages/school/Submit"));
const SchoolAnnouncements = lazy(() => import("./pages/school/Announcements"));
const SchoolDocuments = lazy(() => import("./pages/school/Documents"));
const SchoolDeadlines = lazy(() => import("./pages/school/Deadlines"));
const SchoolAcademicInsights = lazy(() => import("./pages/school/AcademicInsights"));
const SchoolAcademic = lazy(() => import("./pages/school/Academic"));
const SchoolStudentProfile = lazy(() => import("./pages/school/StudentProfile"));
const SchoolStudents = lazy(() => import("./pages/school/Students"));

// District Pages - Lazy loaded
const DistrictDashboard = lazy(() => import("./pages/district/Dashboard"));
const DistrictInbox = lazy(() => import("./pages/district/Inbox"));
const DistrictSchools = lazy(() => import("./pages/district/Schools"));

// Province Pages - Lazy loaded
const ProvinceDashboard = lazy(() => import("./pages/province/Dashboard"));
const ProvinceDistricts = lazy(() => import("./pages/province/Districts"));
const ProvinceAnalytics = lazy(() => import("./pages/province/Analytics"));
const ProvinceInbox = lazy(() => import("./pages/province/Inbox"));
const ProvinceSchools = lazy(() => import("./pages/province/Schools"));

// Ministry Pages - Lazy loaded
const MinistryDashboard = lazy(() => import("./pages/ministry/Dashboard"));
const MinistryAnalytics = lazy(() => import("./pages/ministry/Analytics"));
const MinistryProvinces = lazy(() => import("./pages/ministry/Provinces"));
const MinistryInbox = lazy(() => import("./pages/ministry/Inbox"));
const MinistryUsers = lazy(() => import("./pages/ministry/Users"));
const MinistryExport = lazy(() => import("./pages/ministry/Export"));
const MinistryRegions = lazy(() => import("./pages/ministry/Regions"));
const EducationMapPage = lazy(() => import("./pages/EducationMap"));


// Legacy Admin Pages (will be used under ministry) - Lazy loaded
const AdminAnnouncements = lazy(() => import("./pages/admin/Announcements"));
const AdminDocuments = lazy(() => import("./pages/admin/Documents"));
const AdminDeadlines = lazy(() => import("./pages/admin/Deadlines"));
const ManageSchools = lazy(() => import("./pages/admin/ManageSchools"));

// Loading fallback component
function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  );
}

function EducationMapRoute() {
  const { user, roleTier } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  const content = <Suspense fallback={<LoadingFallback />}><EducationMapPage /></Suspense>;

  switch (roleTier) {
    case 'district':
      return (
        <ProtectedRoute allowedTier="district">
          <DistrictLayout>{content}</DistrictLayout>
        </ProtectedRoute>
      );
    case 'province':
      return (
        <ProtectedRoute allowedTier="province">
          <ProvinceLayout>{content}</ProvinceLayout>
        </ProtectedRoute>
      );
    case 'ministry':
      return (
        <ProtectedRoute allowedTier="ministry">
          <MinistryLayout>{content}</MinistryLayout>
        </ProtectedRoute>
      );
    case 'school':
      return (
        <ProtectedRoute allowedTier="school">
          <SchoolLayout>{content}</SchoolLayout>
        </ProtectedRoute>
      );
    default:
      return <AccessError type="missing_role" />;
  }
}

function MinistryProfileReviewsRedirect() {
  const location = useLocation();
  return <Navigate to={{ pathname: '/ministry/users', search: location.search }} replace />;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes - data is fresh for 5 mins
      gcTime: 30 * 60 * 1000, // Keep navigated data in memory for 30 minutes
      retry: 1, // Retry failed queries once
      refetchOnWindowFocus: false, // Don't refetch when user refocuses window
      refetchOnReconnect: true, // Do refetch when network reconnects
    },
    mutations: {
      retry: 1,
    },
  },
});

type AllowedTier = 'school' | 'district' | 'province' | 'ministry';

/**
 * ProtectedRoute: Checks authentication, user role/tier, and verification status
 * If user is not verified and not in demo mode, redirects to /pending-verification
 */
function ProtectedRoute({ children, allowedTier }: { children: React.ReactNode; allowedTier: AllowedTier }) {
  const { user, role, profile, loading, roleTier, isDemoMode, profileLoading } = useAuth();
  const verification = useVerification();
  const resolvedRole: UserRole | null = role ?? (profile?.role as UserRole | null) ?? null;
  const resolvedRoleTier = roleTier ?? (resolvedRole ? getRoleTier(resolvedRole) : null);

  // Only block when authentication is unresolved or there is no cached role to route with.
  if (loading || (!resolvedRole && profileLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Check if user is authenticated
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Check if role is missing or failed to load
  if (!resolvedRole || !resolvedRoleTier) {
    return <AccessError type="missing_role" />;
  }

  // Check if user has the required tier access
  if (resolvedRoleTier !== allowedTier) {
    // Redirect to appropriate tier dashboard
    const redirectMap: Record<string, string> = {
      'school': '/school',
      'district': '/district',
      'province': '/province',
      'ministry': '/ministry'
    };
    return <Navigate to={redirectMap[resolvedRoleTier] || '/login'} replace />;
  }

  // Verification check: only redirect for setup, not lock users out entirely
  // Users with pending/rejected status can still see their dashboard with limited access
  if (!isDemoMode && verification.needsSetup) {
    return <Navigate to="/setup-profile" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { user, roleTier, profile, profileLoading, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const postAuthRoute = user ? getPostAuthRoute(profile, roleTier) : null;

  if (user && profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={postAuthRoute ? <Navigate to={postAuthRoute} replace /> : <Index />} />
      <Route
        path="/login"
        element={
          postAuthRoute ? <Navigate to={postAuthRoute} replace /> : <Login />
        }
      />

      {/* User Setup & Verification Routes */}
      <Route path="/signup" element={<Suspense fallback={<LoadingFallback />}><Signup /></Suspense>} />
      <Route path="/forgot-password" element={<Suspense fallback={<LoadingFallback />}><ForgotPassword /></Suspense>} />
      <Route path="/verify-email" element={<Suspense fallback={<LoadingFallback />}><VerifyEmail /></Suspense>} />
      <Route path="/setup-profile" element={<SetupProfile />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/pending-verification" element={<Suspense fallback={<LoadingFallback />}><PendingVerification /></Suspense>} />
      <Route path="/reset-password" element={<Suspense fallback={<LoadingFallback />}><ResetPassword /></Suspense>} />
      <Route path="/owner-access" element={<Suspense fallback={<LoadingFallback />}><OwnerAccessPage /></Suspense>} />
      <Route path="/profile" element={<Suspense fallback={<LoadingFallback />}><ProfilePage /></Suspense>} />

      {/* Chat — shared across all roles, nested in the role's persistent navigation */}
      <Route path="/chat" element={
        <Suspense fallback={<LoadingFallback />}>
          {user ? <ChatRoute /> : <Navigate to="/login" replace />}
        </Suspense>
      } />
      <Route path="/map" element={<EducationMapRoute />} />

      {/* Demo Mode - Choose role and see dashboards without auth */}
      <Route path="/demo" element={<Suspense fallback={<LoadingFallback />}><Demo /></Suspense>} />

      {/* Test Buttons Page - Test all functionality */}
      {import.meta.env.MODE === 'development' && (
        <Route path="/test-buttons" element={<Suspense fallback={<LoadingFallback />}><TestButtons /></Suspense>} />
      )}

      {/* Legacy admin redirect */}
      <Route path="/admin/*" element={<Navigate to="/ministry" replace />} />

      {/* School Routes (teacher & principal) */}
      <Route path="/school" element={
        <ProtectedRoute allowedTier="school">
          <SchoolLayout><Suspense fallback={<LoadingFallback />}><SchoolDashboard /></Suspense></SchoolLayout>
        </ProtectedRoute>
      } />
      {/* Unified submission workspace + legacy redirects */}
      <Route path="/school/submit" element={
        <ProtectedRoute allowedTier="school">
          <SchoolLayout><Suspense fallback={<LoadingFallback />}><SchoolSubmit /></Suspense></SchoolLayout>
        </ProtectedRoute>
      } />
      <Route path="/school/students" element={
        <ProtectedRoute allowedTier="school">
          <SchoolLayout><Suspense fallback={<LoadingFallback />}><SchoolStudents /></Suspense></SchoolLayout>
        </ProtectedRoute>
      } />
      <Route path="/school/statistics" element={<Navigate to="/school/submit?tab=statistics" replace />} />
      <Route path="/school/reports" element={<Navigate to="/school/submit?tab=reports" replace />} />
      <Route path="/school/forms" element={<Navigate to="/school/submit?tab=forms" replace />} />
      <Route path="/school/announcements" element={
        <ProtectedRoute allowedTier="school">
          <SchoolLayout><Suspense fallback={<LoadingFallback />}><SchoolAnnouncements /></Suspense></SchoolLayout>
        </ProtectedRoute>
      } />
      <Route path="/school/documents" element={
        <ProtectedRoute allowedTier="school">
          <SchoolLayout><Suspense fallback={<LoadingFallback />}><SchoolDocuments /></Suspense></SchoolLayout>
        </ProtectedRoute>
      } />
      <Route path="/school/deadlines" element={
        <ProtectedRoute allowedTier="school">
          <SchoolLayout><Suspense fallback={<LoadingFallback />}><SchoolDeadlines /></Suspense></SchoolLayout>
        </ProtectedRoute>
      } />
      <Route path="/school/academic-insights" element={
        <ProtectedRoute allowedTier="school">
          <SchoolLayout><Suspense fallback={<LoadingFallback />}><SchoolAcademicInsights /></Suspense></SchoolLayout>
        </ProtectedRoute>
      } />
      <Route path="/school/academic" element={
        <ProtectedRoute allowedTier="school">
          <SchoolLayout><Suspense fallback={<LoadingFallback />}><SchoolAcademic /></Suspense></SchoolLayout>
        </ProtectedRoute>
      } />
      <Route path="/school/profile-reviews" element={
        <ProtectedRoute allowedTier="school">
          <SchoolLayout><Suspense fallback={<LoadingFallback />}><ProfileReviews /></Suspense></SchoolLayout>
        </ProtectedRoute>
      } />
      <Route path="/school/students/:id" element={
        <ProtectedRoute allowedTier="school">
          <SchoolLayout><Suspense fallback={<LoadingFallback />}><SchoolStudentProfile /></Suspense></SchoolLayout>
        </ProtectedRoute>
      } />

      {/* District Routes */}
      <Route path="/district" element={
        <ProtectedRoute allowedTier="district">
          <DistrictLayout><Suspense fallback={<LoadingFallback />}><DistrictDashboard /></Suspense></DistrictLayout>
        </ProtectedRoute>
      } />
      {/* Unified verification inbox + legacy redirects */}
      <Route path="/district/inbox" element={
        <ProtectedRoute allowedTier="district">
          <DistrictLayout><Suspense fallback={<LoadingFallback />}><DistrictInbox /></Suspense></DistrictLayout>
        </ProtectedRoute>
      } />
      <Route path="/district/profile-reviews" element={
        <ProtectedRoute allowedTier="district">
          <DistrictLayout><Suspense fallback={<LoadingFallback />}><ProfileReviews /></Suspense></DistrictLayout>
        </ProtectedRoute>
      } />
      <Route path="/district/submissions" element={<Navigate to="/district/inbox" replace />} />
      <Route path="/district/verify" element={<Navigate to="/district/inbox?status=pending" replace />} />
      <Route path="/district/schools" element={
        <ProtectedRoute allowedTier="district">
          <DistrictLayout><Suspense fallback={<LoadingFallback />}><DistrictSchools /></Suspense></DistrictLayout>
        </ProtectedRoute>
      } />
      <Route path="/district/announcements" element={
        <ProtectedRoute allowedTier="district">
          <DistrictLayout><Suspense fallback={<LoadingFallback />}><SchoolAnnouncements /></Suspense></DistrictLayout>
        </ProtectedRoute>
      } />
      <Route path="/district/documents" element={
        <ProtectedRoute allowedTier="district">
          <DistrictLayout><Suspense fallback={<LoadingFallback />}><SchoolDocuments /></Suspense></DistrictLayout>
        </ProtectedRoute>
      } />
      <Route path="/district/deadlines" element={
        <ProtectedRoute allowedTier="district">
          <DistrictLayout><Suspense fallback={<LoadingFallback />}><SchoolDeadlines /></Suspense></DistrictLayout>
        </ProtectedRoute>
      } />

      {/* Province Routes */}
      <Route path="/province" element={
        <ProtectedRoute allowedTier="province">
          <ProvinceLayout><Suspense fallback={<LoadingFallback />}><ProvinceDashboard /></Suspense></ProvinceLayout>
        </ProtectedRoute>
      } />
      <Route path="/province/districts" element={
        <ProtectedRoute allowedTier="province">
          <ProvinceLayout><Suspense fallback={<LoadingFallback />}><ProvinceDistricts /></Suspense></ProvinceLayout>
        </ProtectedRoute>
      } />
      <Route path="/province/analytics" element={
        <ProtectedRoute allowedTier="province">
          <ProvinceLayout><Suspense fallback={<LoadingFallback />}><ProvinceAnalytics /></Suspense></ProvinceLayout>
        </ProtectedRoute>
      } />
      {/* Unified verification inbox + legacy redirect */}
      <Route path="/province/inbox" element={
        <ProtectedRoute allowedTier="province">
          <ProvinceLayout><Suspense fallback={<LoadingFallback />}><ProvinceInbox /></Suspense></ProvinceLayout>
        </ProtectedRoute>
      } />
      <Route path="/province/profile-reviews" element={
        <ProtectedRoute allowedTier="province">
          <ProvinceLayout><Suspense fallback={<LoadingFallback />}><ProfileReviews /></Suspense></ProvinceLayout>
        </ProtectedRoute>
      } />
      <Route path="/province/submissions" element={<Navigate to="/province/inbox" replace />} />
      <Route path="/province/schools" element={
        <ProtectedRoute allowedTier="province">
          <ProvinceLayout><Suspense fallback={<LoadingFallback />}><ProvinceSchools /></Suspense></ProvinceLayout>
        </ProtectedRoute>
      } />
      <Route path="/province/announcements" element={
        <ProtectedRoute allowedTier="province">
          <ProvinceLayout><Suspense fallback={<LoadingFallback />}><SchoolAnnouncements /></Suspense></ProvinceLayout>
        </ProtectedRoute>
      } />
      <Route path="/province/documents" element={
        <ProtectedRoute allowedTier="province">
          <ProvinceLayout><Suspense fallback={<LoadingFallback />}><SchoolDocuments /></Suspense></ProvinceLayout>
        </ProtectedRoute>
      } />
      <Route path="/province/deadlines" element={
        <ProtectedRoute allowedTier="province">
          <ProvinceLayout><Suspense fallback={<LoadingFallback />}><SchoolDeadlines /></Suspense></ProvinceLayout>
        </ProtectedRoute>
      } />

      {/* Ministry Routes */}
      <Route path="/ministry" element={
        <ProtectedRoute allowedTier="ministry">
          <MinistryLayout><Suspense fallback={<LoadingFallback />}><MinistryDashboard /></Suspense></MinistryLayout>
        </ProtectedRoute>
      } />
      <Route path="/ministry/analytics" element={
        <ProtectedRoute allowedTier="ministry">
          <MinistryLayout><Suspense fallback={<LoadingFallback />}><MinistryAnalytics /></Suspense></MinistryLayout>
        </ProtectedRoute>
      } />
      <Route path="/ministry/provinces" element={
        <ProtectedRoute allowedTier="ministry">
          <MinistryLayout><Suspense fallback={<LoadingFallback />}><MinistryProvinces /></Suspense></MinistryLayout>
        </ProtectedRoute>
      } />
      <Route path="/ministry/inbox" element={
        <ProtectedRoute allowedTier="ministry">
          <MinistryLayout><Suspense fallback={<LoadingFallback />}><MinistryInbox /></Suspense></MinistryLayout>
        </ProtectedRoute>
      } />
      <Route path="/ministry/profile-reviews" element={
        <ProtectedRoute allowedTier="ministry">
          <MinistryProfileReviewsRedirect />
        </ProtectedRoute>
      } />
      <Route path="/ministry/submissions" element={<Navigate to="/ministry/inbox" replace />} />
      <Route path="/ministry/announcements" element={
        <ProtectedRoute allowedTier="ministry">
          <MinistryLayout><Suspense fallback={<LoadingFallback />}><AdminAnnouncements /></Suspense></MinistryLayout>
        </ProtectedRoute>
      } />
      <Route path="/ministry/documents" element={
        <ProtectedRoute allowedTier="ministry">
          <MinistryLayout><Suspense fallback={<LoadingFallback />}><AdminDocuments /></Suspense></MinistryLayout>
        </ProtectedRoute>
      } />
      <Route path="/ministry/deadlines" element={
        <ProtectedRoute allowedTier="ministry">
          <MinistryLayout><Suspense fallback={<LoadingFallback />}><AdminDeadlines /></Suspense></MinistryLayout>
        </ProtectedRoute>
      } />
      <Route path="/ministry/users" element={
        <ProtectedRoute allowedTier="ministry">
          <MinistryLayout><Suspense fallback={<LoadingFallback />}><MinistryUsers /></Suspense></MinistryLayout>
        </ProtectedRoute>
      } />
      <Route path="/ministry/schools" element={
        <ProtectedRoute allowedTier="ministry">
          <MinistryLayout><Suspense fallback={<LoadingFallback />}><ManageSchools readOnly /></Suspense></MinistryLayout>
        </ProtectedRoute>
      } />
      <Route path="/ministry/export" element={
        <ProtectedRoute allowedTier="ministry">
          <MinistryLayout><Suspense fallback={<LoadingFallback />}><MinistryExport /></Suspense></MinistryLayout>
        </ProtectedRoute>
      } />
      <Route path="/ministry/regions" element={
        <ProtectedRoute allowedTier="ministry">
          <MinistryLayout><Suspense fallback={<LoadingFallback />}><MinistryRegions /></Suspense></MinistryLayout>
        </ProtectedRoute>
      } />

      <Route path="/help" element={<Suspense fallback={<LoadingFallback />}><HelpPage /></Suspense>} />
      <Route path="/roadmap" element={<Suspense fallback={<LoadingFallback />}><RoadmapPage /></Suspense>} />
      {/* Catch all */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

function ChatRoute() {
  const { roleTier } = useAuth();

  const chat = <ChatPage />;
  switch (roleTier) {
    case 'school':
      return <SchoolLayout fullBleed>{chat}</SchoolLayout>;
    case 'district':
      return <DistrictLayout fullBleed>{chat}</DistrictLayout>;
    case 'province':
      return <ProvinceLayout fullBleed>{chat}</ProvinceLayout>;
    case 'ministry':
      return <MinistryLayout fullBleed>{chat}</MinistryLayout>;
    default:
      return <Navigate to="/login" replace />;
  }
}

const App = () => (
  <ErrorBoundary>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <LocalizationProvider>
          <ConfirmationProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <SmartConfirmationDialog />

              <AuthProvider>
                <OfflineStatus />
                <BrowserRouter>
                  <Suspense fallback={null}><CommandPalette /></Suspense>
                  <AppRoutes />
                </BrowserRouter>
              </AuthProvider>

            </TooltipProvider>
          </ConfirmationProvider>
        </LocalizationProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </ErrorBoundary>
);
export default App;