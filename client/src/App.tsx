import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

import Home from "@/pages/Home";
import AuthPage from "@/pages/Auth";
import Profile from "@/pages/Profile";
import Leaderboard from "@/pages/Leaderboard";
import Settings from "@/pages/Settings";
import VerifyOTP from "@/pages/VerifyOTP";
import SelectLanguage from "@/pages/SelectLanguage";
import Quiz from "@/pages/Quiz";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  // Redirect to OTP verification if email not verified
  if (!user.emailVerified && Component !== VerifyOTP && Component !== SelectLanguage && Component !== Quiz) {
    return <VerifyOTP />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />
      
      {/* Protected Routes */}
      <Route path="/verify-otp">
        <ProtectedRoute component={VerifyOTP} />
      </Route>
      <Route path="/select-language">
        <ProtectedRoute component={SelectLanguage} />
      </Route>
      <Route path="/quiz/:languageId">
        <ProtectedRoute component={Quiz} />
      </Route>
      <Route path="/">
        <ProtectedRoute component={Home} />
      </Route>
      <Route path="/profile/:username">
        <ProtectedRoute component={Profile} />
      </Route>
      <Route path="/leaderboard">
        <ProtectedRoute component={Leaderboard} />
      </Route>
      <Route path="/settings">
        <ProtectedRoute component={Settings} />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
