import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';

import { LandingPage } from '@/pages/LandingPage';
import { HowItWorksPage } from '@/pages/HowItWorksPage';
import { AuthPage } from '@/pages/AuthPage';
import { CreateCapsulePage } from '@/pages/CreateCapsulePage';
import { DashboardPage } from '@/pages/DashboardPage';
import { CapsuleDetailPage } from '@/pages/CapsuleDetailPage';
import { InvitationsPage } from '@/pages/InvitationsPage';
import { CapsuleSettingsPage } from '@/pages/CapsuleSettingsPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { RecoveryPage } from '@/pages/RecoveryPage';
import { InviteLandingPage } from '@/pages/InviteLandingPage';
import { ContributorJoinPage } from '@/pages/ContributorJoinPage';
import { MemoryStudioPage } from '@/pages/MemoryStudioPage';
import { WaitingRoomPage } from '@/pages/WaitingRoomPage';
import { RevealExperiencePage } from '@/pages/RevealExperiencePage';
import { ArchivePage } from '@/pages/ArchivePage';
import { MemoryDetailPage } from '@/pages/MemoryDetailPage';
import { FavoritesPage } from '@/pages/FavoritesPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <ToastProvider>
            <div className="grain-overlay" aria-hidden="true" />
            <BrowserRouter>
              <Routes>
                {/* Public */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/create" element={<CreateCapsulePage />} />

                {/* Owner */}
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/settings/recovery" element={<RecoveryPage />} />
                <Route path="/capsules/:id" element={<CapsuleDetailPage />} />
                <Route path="/capsules/:id/invitations" element={<InvitationsPage />} />
                <Route path="/capsules/:id/notifications" element={<NotificationsPage />} />
                <Route path="/capsules/:id/settings" element={<CapsuleSettingsPage />} />

                {/* Contributor (accountless) */}
                <Route path="/invite/:slug" element={<InviteLandingPage />} />
                <Route path="/invite/:slug/join" element={<ContributorJoinPage />} />
                <Route path="/continue/:token" element={<MemoryStudioPage />} />

                {/* Lifecycle, Reveal & Archive */}
                <Route path="/capsules/:id/waiting" element={<WaitingRoomPage />} />
                <Route path="/capsules/:id/reveal" element={<RevealExperiencePage />} />
                <Route path="/capsules/:id/archive" element={<ArchivePage />} />
                <Route path="/capsules/:id/archive/:memoryId" element={<MemoryDetailPage />} />
                <Route path="/capsules/:id/favorites" element={<FavoritesPage />} />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
