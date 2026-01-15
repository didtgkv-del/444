import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "@shared/routes";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Loader2, Code2, ArrowRight } from "lucide-react";
import { Redirect } from "wouter";
import { motion, AnimatePresence } from "framer-motion";

export default function AuthPage() {
  const { user, login, register, isLoggingIn, isRegistering } = useAuth();
  const [isLogin, setIsLogin] = useState(true);

  // Redirect if already logged in
  if (user) return <Redirect to="/" />;

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background overflow-hidden">
      {/* Left Panel - Branding */}
      <div className="relative hidden lg:flex flex-col justify-between p-12 bg-black/20 border-r border-white/5">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=2070&auto=format&fit=crop')] opacity-10 bg-cover bg-center" />
        <div className="absolute inset-0 bg-gradient-to-b from-background via-transparent to-background" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 text-primary mb-8">
            <Code2 className="w-8 h-8" />
            <span className="text-2xl font-bold tracking-tighter text-white">ONMS</span>
          </div>
          <h1 className="text-5xl font-bold tracking-tight text-white mb-6 leading-tight">
            The Social Network<br /> 
            <span className="text-primary">For Developers.</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-md">
            Share projects, find collaborators, and climb the leaderboard. Built for the modern web.
          </p>
        </div>

        <div className="relative z-10 text-sm text-muted-foreground font-mono">
          &copy; 2026 ONMS Platform. System Operational.
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex items-center justify-center p-6 lg:p-12 relative">
        {/* Background blobs */}
        <div className="absolute top-20 right-20 w-64 h-64 bg-primary/20 rounded-full blur-[100px]" />
        <div className="absolute bottom-20 left-20 w-64 h-64 bg-blue-600/20 rounded-full blur-[100px]" />

        <Card className="w-full max-w-md p-8 border-white/10 bg-card/50 backdrop-blur-xl shadow-2xl relative z-10">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-white mb-2">
              {isLogin ? "Welcome Back" : "Create Account"}
            </h2>
            <p className="text-muted-foreground">
              {isLogin ? "Enter your credentials to access the terminal." : "Join the elite developer network."}
            </p>
          </div>

          <AnimatePresence mode="wait">
            {isLogin ? (
              <LoginForm key="login" onToggle={() => setIsLogin(false)} login={login} isLoading={isLoggingIn} />
            ) : (
              <RegisterForm key="register" onToggle={() => setIsLogin(true)} register={register} isLoading={isRegistering} />
            )}
          </AnimatePresence>
        </Card>
      </div>
    </div>
  );
}

function LoginForm({ onToggle, login, isLoading }: { onToggle: () => void, login: any, isLoading: boolean }) {
  const form = useForm({
    resolver: zodResolver(api.auth.login.input),
    defaultValues: { username: "", password: "" }
  });

  return (
    <motion.form 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      onSubmit={form.handleSubmit((d) => login(d))}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label>Username</Label>
        <Input {...form.register("username")} className="bg-black/20 border-white/10" placeholder="user_sys_01" />
      </div>
      <div className="space-y-2">
        <Label>Password</Label>
        <Input {...form.register("password")} type="password" className="bg-black/20 border-white/10" placeholder="••••••••" />
      </div>

      <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold" disabled={isLoading}>
        {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
        Initialize Session
      </Button>

      <div className="text-center pt-4">
        <button type="button" onClick={onToggle} className="text-sm text-muted-foreground hover:text-white transition-colors">
          Need access? <span className="text-primary underline decoration-primary/30 underline-offset-4">Request clearance</span>
        </button>
      </div>
    </motion.form>
  );
}

function RegisterForm({ onToggle, register, isLoading }: { onToggle: () => void, register: any, isLoading: boolean }) {
  const form = useForm({
    resolver: zodResolver(api.auth.register.input),
    defaultValues: { username: "", email: "", password: "", confirmPassword: "" }
  });

  return (
    <motion.form
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      onSubmit={form.handleSubmit((d) => register(d))}
      className="space-y-4"
    >
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Username</Label>
          <Input {...form.register("username")} className="bg-black/20 border-white/10" />
          {form.formState.errors.username && <p className="text-xs text-destructive">{form.formState.errors.username.message}</p>}
        </div>
        <div className="space-y-2">
          <Label>Email (@gmail.com)</Label>
          <Input {...form.register("email")} className="bg-black/20 border-white/10" />
          {form.formState.errors.email && <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Password</Label>
        <Input {...form.register("password")} type="password" className="bg-black/20 border-white/10" />
        {form.formState.errors.password && <p className="text-xs text-destructive">{form.formState.errors.password.message}</p>}
      </div>

      <div className="space-y-2">
        <Label>Confirm Password</Label>
        <Input {...form.register("confirmPassword")} type="password" className="bg-black/20 border-white/10" />
        {form.formState.errors.confirmPassword && <p className="text-xs text-destructive">{form.formState.errors.confirmPassword.message}</p>}
      </div>

      <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold" disabled={isLoading}>
        {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
        Create Profile
      </Button>

      <div className="text-center pt-4">
        <button type="button" onClick={onToggle} className="text-sm text-muted-foreground hover:text-white transition-colors">
          Already have an account? <span className="text-primary underline decoration-primary/30 underline-offset-4">Log in</span>
        </button>
      </div>
    </motion.form>
  );
}
