import React, { useEffect, Suspense, lazy } from "react";
import { Toaster as Sonner, toast } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import ScrollToTop from "@/components/ScrollToTop";
import "react-loading-skeleton/dist/skeleton.css";
import { SkeletonTheme } from "react-loading-skeleton";
import { onForegroundMessage, registerAdminFcmToken, showDesktopNotification } from "./integrations/firebase/fcm";
import { db } from "./integrations/firebase/client";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import WhatsAppButton from "@/components/WhatsAppButton";
import Loader from "@/components/Loader";
import WebsitePreloader from "@/components/WebsitePreloader";

// Code-split pages for instant initial load and smooth navigation
const Index = lazy(() => import("./pages/Index"));
const Properties = lazy(() => import("./pages/Properties"));
const PropertyDetail = lazy(() => import("./pages/PropertyDetail"));
const AddEditProperty = lazy(() => import("./pages/AddEditProperty"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Auth = lazy(() => import("./pages/Auth"));
const MyBookings = lazy(() => import("./pages/MyBookings"));
const Inquiry = lazy(() => import("./pages/Inquiry"));
const NotFound = lazy(() => import("./pages/NotFound"));
const BookSlot = lazy(() => import("./pages/BookSlot"));
const About = lazy(() => import("./pages/About"));
const LandingPage = lazy(() => import("./pages/LandingPage"));

const queryClient = new QueryClient();

const PageLoadingFallback = () => (
  <div className="min-h-[70vh] flex flex-col items-center justify-center p-6">
    <Loader size="md" text="Loading..." />
  </div>
);

const ProtectedAdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, isAdmin, loading, refreshRole } = useAuth();
  const [checking, setChecking] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;
    const ensure = async () => {
      if (loading) return;
      if (!user) {
        if (mounted) setChecking(false);
        return;
      }
      try {
        await refreshRole();
      } catch {
        // ignore
      } finally {
        if (mounted) setChecking(false);
      }
    };
    ensure();
    return () => {
      mounted = false;
    };
  }, [user, loading, refreshRole]);

  if (loading || checking) return <PageLoadingFallback />;
  if (!user) return <Navigate to="/auth" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return <>{children}</>;
};

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return <PageLoadingFallback />;
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
};

const AdminNotificationBridge = () => {
  const { user, isAdmin } = useAuth();

  // Keep admin FCM token registered regardless of which route the admin visits
  useEffect(() => {
    if (!user?.id || !isAdmin) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (window.isSecureContext && window.Notification.permission === "granted") {
      registerAdminFcmToken(user.id).catch((e) => console.warn("FCM register failed", e));
    }
  }, [user?.id, isAdmin]);

  // Listen for new unread Firestore notifications across all routes while logged in as admin
  useEffect(() => {
    if (!db || !isAdmin) return;
    let isInitial = true;
    const notifsQ = query(collection(db, "notifications"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      notifsQ,
      (snap) => {
        if (!isInitial) {
          snap.docChanges().forEach((change) => {
            if (change.type === "added") {
              const data = change.doc.data() as any;
              if (!data?.read) {
                const title = data?.title || "New Alert";
                const message = data?.message || "Check the Dashboard Alerts tab for details.";
                toast(title, { description: message });
                void showDesktopNotification({
                  title,
                  body: message,
                  url: "/dashboard",
                  tag: data?.refId ? `${data?.type || "alert"}-${data.refId}` : `notif-${change.doc.id}`,
                });
              }
            }
          });
        }
        isInitial = false;
      },
      (err) => {
        console.warn("Admin notification bridge error:", err);
      }
    );
    return () => unsub();
  }, [isAdmin]);

  return null;
};

const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <div key={location.pathname} className="page-smooth-enter min-h-screen">
        <Routes location={location}>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/properties" element={<Properties />} />
          <Route path="/property/:id" element={<PropertyDetail />} />
          <Route path="/inquiry" element={<Inquiry />} />
          <Route path="/about" element={<About />} />
          <Route
            path="/book"
            element={
              <ProtectedRoute>
                <BookSlot />
              </ProtectedRoute>
            }
          />

          {/* 16 Area and Property-Type Landing Pages */}
          <Route path="/flats-for-rent-rajkot" element={<LandingPage slugOverride="flats-for-rent-rajkot" />} />
          <Route path="/2-bhk-flat-for-rent-rajkot" element={<LandingPage slugOverride="2-bhk-flat-for-rent-rajkot" />} />
          <Route path="/3-bhk-flat-for-rent-rajkot" element={<LandingPage slugOverride="3-bhk-flat-for-rent-rajkot" />} />
          <Route path="/furnished-flat-for-rent-rajkot" element={<LandingPage slugOverride="furnished-flat-for-rent-rajkot" />} />
          <Route path="/office-for-rent-rajkot" element={<LandingPage slugOverride="office-for-rent-rajkot" />} />
          <Route path="/shop-for-rent-rajkot" element={<LandingPage slugOverride="shop-for-rent-rajkot" />} />
          <Route path="/bungalow-for-rent-rajkot" element={<LandingPage slugOverride="bungalow-for-rent-rajkot" />} />
          <Route path="/rent-mavdi" element={<LandingPage slugOverride="rent-mavdi" />} />
          <Route path="/rent-150-feet-ring-road" element={<LandingPage slugOverride="rent-150-feet-ring-road" />} />
          <Route path="/rent-goverdhan-chowk" element={<LandingPage slugOverride="rent-goverdhan-chowk" />} />
          <Route path="/rent-nana-mava" element={<LandingPage slugOverride="rent-nana-mava" />} />
          <Route path="/rent-race-course" element={<LandingPage slugOverride="rent-race-course" />} />
          <Route path="/rent-kalawad-road" element={<LandingPage slugOverride="rent-kalawad-road" />} />
          <Route path="/rent-university-road" element={<LandingPage slugOverride="rent-university-road" />} />
          <Route path="/rent-raiya-road" element={<LandingPage slugOverride="rent-raiya-road" />} />
          <Route path="/rent-amin-marg" element={<LandingPage slugOverride="rent-amin-marg" />} />
          <Route
            path="/my-bookings"
            element={
              <ProtectedRoute>
                <MyBookings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/add-property"
            element={
              <ProtectedAdminRoute>
                <AddEditProperty />
              </ProtectedAdminRoute>
            }
          />
          <Route
            path="/edit-property/:id"
            element={
              <ProtectedAdminRoute>
                <AddEditProperty />
              </ProtectedAdminRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedAdminRoute>
                <Dashboard />
              </ProtectedAdminRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </Suspense>
  );
};

const App = () => {
  useEffect(() => {
    const unsubscribe = onForegroundMessage((payload) => {
      const title = payload?.notification?.title || "A TO Z Properties";
      const body = payload?.notification?.body || "";
      const tag =
        payload?.data?.refId ? `${payload?.data?.type || "alert"}-${payload.data.refId}` : undefined;
      if (body || payload?.notification?.title) {
        toast(title, body ? { description: body } : undefined);
        void showDesktopNotification({
          title,
          body,
          url: payload?.data?.link || "/dashboard",
          tag,
        });
      }
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WebsitePreloader />
        <Sonner />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <ScrollToTop />
          <AuthProvider>
            <AdminNotificationBridge />
            <SkeletonTheme baseColor="#fdfdfd" highlightColor="#667ea0">
              <AnimatedRoutes />
            </SkeletonTheme>
          </AuthProvider>
          <WhatsAppButton />
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
