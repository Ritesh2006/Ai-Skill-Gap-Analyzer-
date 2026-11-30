import React from 'react';
import { useLocation, createBrowserRouter, RouterProvider, Outlet, Navigate } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { Sidebar } from '../components/layout/Sidebar';
import { Footer } from '../components/layout/Footer';
import { useAuthStore } from '../store/useAuthStore';

import { LandingPage, LoginPage, RegisterPage } from '../pages/LandingPage';
import { OnboardingPage } from '../pages/OnboardingPage';
import { DashboardPage } from '../pages/DashboardPage';
import { ResumePage } from '../pages/ResumePage';
import { CareersPage } from '../pages/CareersPage';
import { SkillsPage } from '../pages/SkillsPage';
import { RoadmapPage } from '../pages/RoadmapPage';
import { JobsPage } from '../pages/JobsPage';
import { AICommandCenterPage } from '../pages/AICommandCenterPage';
import { InterviewPage } from '../pages/InterviewPage';
import { AdminPage } from '../pages/AdminPage';
import { SettingsPage } from '../pages/SettingsPage';

function RootLayout() {
  const location = useLocation();
  const { isAuthenticated, user } = useAuthStore();
  // Fixed viewport app (/ai) has rigid layout; /interview needs standard vertical scroll
  const isFixedViewportApp = location.pathname === '/ai';
  const hideFooter = location.pathname === '/ai' || location.pathname === '/interview';

  // Protect internal app routes: if not authenticated, redirect to login
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 flex flex-col transition-colors overflow-x-hidden">
      <Navbar />
      <div className="flex-1 flex min-h-0">
        <Sidebar />
        <main className={`flex-1 ${isFixedViewportApp ? 'p-4 md:p-6 h-[calc(100vh-68px)] overflow-hidden' : 'p-4 md:p-6 lg:p-8'} max-w-7xl mx-auto w-full flex flex-col min-h-0`}>
          <Outlet />
        </main>
      </div>
      {!hideFooter && <Footer />}
    </div>
  );
}

function PublicLayout() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      <Navbar />
      <div className="flex-1">
        <Outlet />
      </div>
    </div>
  );
}

const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/onboarding', element: <OnboardingPage /> },
    ],
  },
  {
    element: <RootLayout />,
    children: [
      { path: '/dashboard', element: <DashboardPage /> },
      { path: '/resume', element: <ResumePage /> },
      { path: '/careers', element: <CareersPage /> },
      { path: '/skills', element: <SkillsPage /> },
      { path: '/roadmap', element: <RoadmapPage /> },
      { path: '/jobs', element: <JobsPage /> },
      { path: '/ai', element: <AICommandCenterPage /> },
      { path: '/interview', element: <InterviewPage /> },
      { path: '/admin', element: <AdminPage /> },
      { path: '/settings', element: <SettingsPage /> },
    ],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
