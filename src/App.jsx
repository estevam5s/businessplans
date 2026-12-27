import { HashRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { AuthProvider } from "@/store/authStore";
import { ToastProvider } from "@/store/toastStore";
import { AppLayout, AuthLayout } from "@/components/Layout";

// ── Handles bizplans:// deep links sent by LTD Hub Desktop ───────────────────
function DeepLinkHandler() {
  const navigate = useNavigate();
  useEffect(() => {
    const api = window.electronAPI;
    if (!api?.onDeepLink) return;
    const cleanup = api.onDeepLink((_event, route) => {
      if (route) navigate(route, { replace: false });
    });
    return cleanup;
  }, [navigate]);
  return null;
}

import Login        from "@/pages/Login";
import Dashboard    from "@/pages/Dashboard";
import Plans        from "@/pages/Plans";
import NewPlan      from "@/pages/NewPlan";
import PlanDetail   from "@/pages/PlanDetail";
import Viability    from "@/pages/Viability";
import MarketAnalysis from "@/pages/MarketAnalysis";
import Financial    from "@/pages/Financial";
import AIChat       from "@/pages/AIChat";
import Suggestions  from "@/pages/Suggestions";
import Export       from "@/pages/Export";
import Settings     from "@/pages/Settings";
import PredictiveAnalysis from "@/pages/PredictiveAnalysis";

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <HashRouter>
          <DeepLinkHandler />
          <Routes>
            {/* Auth routes */}
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
            </Route>

            {/* Protected routes */}
            <Route element={<AppLayout />}>
              <Route path="/dashboard"   element={<Dashboard />} />
              <Route path="/plans"        element={<Plans />} />
              <Route path="/plans/:id"    element={<PlanDetail />} />
              <Route path="/new-plan"     element={<NewPlan />} />
              <Route path="/viability"    element={<Viability />} />
              <Route path="/market"       element={<MarketAnalysis />} />
              <Route path="/financial"    element={<Financial />} />
              <Route path="/ai-chat"      element={<AIChat />} />
              <Route path="/suggestions"  element={<Suggestions />} />
              <Route path="/export"       element={<Export />} />
              <Route path="/settings"     element={<Settings />} />
              <Route path="/predictive"   element={<PredictiveAnalysis />} />
            </Route>

            {/* Default redirect */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </HashRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
