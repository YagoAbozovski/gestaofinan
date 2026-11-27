import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { FinanceProvider } from "@/contexts/FinanceContext";
import { AppLayout } from "@/components/AppLayout";
import AuthPage from "./pages/AuthPage";
import OnboardingPage from "./pages/OnboardingPage";
import HomePage from "./pages/HomePage";
import AddExpensePage from "./pages/AddExpensePage";
import SummaryPage from "./pages/SummaryPage";
import CategoryDetailPage from "./pages/CategoryDetailPage";
import SavingsPage from "./pages/SavingsPage";
import CaixinhaPage from "./pages/CaixinhaPage";
import SettingsPage from "./pages/SettingsPage";
import CardDetailPage from "./pages/CardDetailPage";
import AddIncomePage from "./pages/AddIncomePage";
import PaymentsPage from "./pages/PaymentsPage";
import PlanningPage from "./pages/PlanningPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function AppRoutes() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  // Not authenticated -> login
  if (!user) return <AuthPage />;

  // Authenticated but no account yet -> onboarding
  if (!profile?.account_id) return <OnboardingPage />;

  // Authenticated with account -> app, always default to "/"
  return (
    <FinanceProvider>
      <AppLayout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<HomePage />} />
          <Route path="/add-expense" element={<AddExpensePage />} />
          <Route path="/summary" element={<SummaryPage />} />
          <Route path="/category/:id" element={<CategoryDetailPage />} />
          <Route path="/savings" element={<SavingsPage />} />
          <Route path="/caixinha" element={<CaixinhaPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/card/:id" element={<CardDetailPage />} />
          <Route path="/add-income" element={<AddIncomePage />} />
          <Route path="/payments" element={<PaymentsPage />} />
          <Route path="/planning" element={<PlanningPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AppLayout>
    </FinanceProvider>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
