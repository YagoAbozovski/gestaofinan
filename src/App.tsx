import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { FinanceProvider } from "@/contexts/FinanceContext";
import { AppLayout } from "@/components/AppLayout";
import HomePage from "./pages/HomePage";
import AddExpensePage from "./pages/AddExpensePage";
import SummaryPage from "./pages/SummaryPage";
import CategoryDetailPage from "./pages/CategoryDetailPage";
import SavingsPage from "./pages/SavingsPage";
import CaixinhaPage from "./pages/CaixinhaPage";
import SettingsPage from "./pages/SettingsPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <FinanceProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AppLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/add-expense" element={<AddExpensePage />} />
              <Route path="/summary" element={<SummaryPage />} />
              <Route path="/category/:id" element={<CategoryDetailPage />} />
              <Route path="/savings" element={<SavingsPage />} />
              <Route path="/caixinha" element={<CaixinhaPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AppLayout>
        </BrowserRouter>
      </FinanceProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
