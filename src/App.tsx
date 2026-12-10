import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import SetupRequired from "@/components/SetupRequired";
import { isSupabaseConfigured } from "@/lib/supabase";
import Index from "./pages/Index.tsx";
import AuthPage from "./pages/AuthPage.tsx";
import ResetPassword from "./pages/ResetPassword.tsx";
import Dashboard from "./pages/Dashboard.tsx";
import RequestBlood from "./pages/RequestBlood.tsx";
import BloodCamps from "./pages/BloodCamps.tsx";
import DonorProfile from "./pages/DonorProfile.tsx";
import OrganizeCamp from "./pages/OrganizeCamp.tsx";
import BloodBank from "./pages/BloodBank.tsx";
import NotFound from "./pages/NotFound.tsx";

const queryClient = new QueryClient();

const App = () => {
  if (!isSupabaseConfigured) return <SetupRequired />;

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/request-blood" element={<ProtectedRoute><RequestBlood /></ProtectedRoute>} />
              <Route path="/camps" element={<ProtectedRoute><BloodCamps /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><DonorProfile /></ProtectedRoute>} />
              <Route path="/organize-camp" element={<ProtectedRoute hospitalOnly><OrganizeCamp /></ProtectedRoute>} />
              <Route path="/blood-bank" element={<ProtectedRoute hospitalOnly><BloodBank /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
