import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Card } from "@/components/ui/card";
import { Navigation } from "@/components/Navigation";
import { Mail, Lock, Palette, Shield, Bell, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useUpdateProfile } from "@/hooks/use-onms";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";

export default function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { mutate: updateProfile } = useUpdateProfile();
  const [theme, setTheme] = useState<string>(user?.theme || "default");
  const [email, setEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showResetForm, setShowResetForm] = useState(false);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [privacyMode, setPrivacyMode] = useState(user?.isPrivate || false);

  useEffect(() => {
    if (user) {
      setTheme(user.theme || "default");
      setPrivacyMode(user.isPrivate || false);
    }
  }, [user]);

  const requestResetMutation = useMutation({
    mutationFn: async (email: string) => {
      const res = await fetch(api.auth.requestPasswordReset.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error("Failed to send reset email");
    },
    onSuccess: () => {
      toast({
        title: "Reset Code Sent",
        description: "Check your email for the reset code",
      });
      setShowResetForm(true);
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to send reset code",
      });
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async ({ code, newPassword }: { code: string; newPassword: string }) => {
      const res = await fetch(api.auth.resetPassword.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, newPassword }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to reset password");
      }
    },
    onSuccess: () => {
      toast({
        title: "Password Reset",
        description: "Your password has been reset successfully",
      });
      setShowResetForm(false);
      setEmail("");
      setResetCode("");
      setNewPassword("");
    },
    onError: (err: Error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: err.message,
      });
    },
  });

  const handleThemeChange = (newTheme: string) => {
    setTheme(newTheme);
    updateProfile({ theme: newTheme });
    toast({
      title: "Theme Updated",
      description: `Theme changed to ${newTheme}`,
    });
  };

  const handlePasswordResetRequest = () => {
    if (!email.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please enter your email",
      });
      return;
    }
    requestResetMutation.mutate(email);
  };

  const handlePasswordReset = () => {
    if (resetCode.length !== 6 || !newPassword || newPassword.length < 6) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please enter a valid 6-digit code and password (min 6 characters)",
      });
      return;
    }
    resetPasswordMutation.mutate({ code: resetCode, newPassword });
  };

  const handlePrivacyChange = (isPrivate: boolean) => {
    setPrivacyMode(isPrivate);
    updateProfile({ isPrivate });
    toast({
      title: "Privacy Updated",
      description: isPrivate ? "Your profile is now private" : "Your profile is now public",
    });
  };

  const themes = [
    { name: "Default", value: "default", icon: "🎨", desc: "Default dark theme" },
    { name: "Light", value: "light", icon: "☀️", desc: "Light mode" },
    { name: "Dark", value: "dark", icon: "🌙", desc: "Dark mode" },
    { name: "Blue", value: "blue", icon: "💙", desc: "Blue theme" },
    { name: "Purple", value: "purple", icon: "💜", desc: "Purple theme" },
    { name: "Green", value: "green", icon: "💚", desc: "Green theme" },
    { name: "Red", value: "red", icon: "❤️", desc: "Red theme" },
    { name: "Orange", value: "orange", icon: "🧡", desc: "Orange theme" },
    { name: "Pink", value: "pink", icon: "💗", desc: "Pink theme" },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <Navigation />
      
      <main className="flex-1 w-full max-w-4xl mx-auto p-4 lg:p-8">
        <h1 className="text-4xl font-bold mb-8">Settings</h1>

        {/* Theme Settings */}
        <Card className="p-6 mb-6 bg-secondary border-white/10">
          <div className="flex items-center gap-3 mb-4">
            <Palette className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold">Appearance</h2>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-3 text-gray-200">Theme</label>
              <div className="grid grid-cols-3 gap-3">
                {themes.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => handleThemeChange(t.value)}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${
                      theme === t.value
                        ? "border-primary bg-primary/10"
                        : "border-white/10 bg-background hover:border-white/20"
                    }`}
                  >
                    <div className="text-2xl mb-1">{t.icon}</div>
                    <div className="text-sm font-medium">{t.name}</div>
                    <div className="text-xs text-muted-foreground mt-1">{t.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Password & Security */}
        <Card className="p-6 mb-6 bg-secondary border-white/10">
          <div className="flex items-center gap-3 mb-4">
            <Lock className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold">Security</h2>
          </div>
          
          <div className="space-y-4">
            {!showResetForm ? (
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-200">Reset Password</label>
                <div className="flex gap-2">
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="flex-1 bg-background border-white/10 focus:border-primary"
                  />
                  <Button
                    onClick={handlePasswordResetRequest}
                    disabled={requestResetMutation.isPending}
                    className="bg-primary text-primary-foreground font-bold rounded-lg px-6"
                  >
                    {requestResetMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      "Send Code"
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  We'll send you a reset code via email
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-2 text-gray-200">Reset Code</label>
                  <div className="flex justify-center mb-4">
                    <InputOTP
                      maxLength={6}
                      value={resetCode}
                      onChange={(value) => setResetCode(value)}
                    >
                      <InputOTPGroup>
                        <InputOTPSlot index={0} />
                        <InputOTPSlot index={1} />
                        <InputOTPSlot index={2} />
                        <InputOTPSlot index={3} />
                        <InputOTPSlot index={4} />
                        <InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2 text-gray-200">New Password</label>
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password (min 6 characters)"
                    className="w-full bg-background border-white/10 focus:border-primary"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handlePasswordReset}
                    disabled={resetPasswordMutation.isPending || resetCode.length !== 6 || newPassword.length < 6}
                    className="bg-primary text-primary-foreground font-bold rounded-lg px-6"
                  >
                    {resetPasswordMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        Resetting...
                      </>
                    ) : (
                      "Reset Password"
                    )}
                  </Button>
                  <Button
                    onClick={() => {
                      setShowResetForm(false);
                      setResetCode("");
                      setNewPassword("");
                    }}
                    variant="outline"
                    className="bg-transparent"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Notifications */}
        <Card className="p-6 mb-6 bg-secondary border-white/10">
          <div className="flex items-center gap-3 mb-4">
            <Bell className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold">Notifications</h2>
          </div>
          
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="w-4 h-4 rounded cursor-pointer"
              />
              <span className="text-sm text-gray-200">Email Notifications</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={pushNotifications}
                onChange={(e) => setPushNotifications(e.target.checked)}
                className="w-4 h-4 rounded cursor-pointer"
              />
              <span className="text-sm text-gray-200">Push Notifications</span>
            </label>
          </div>
        </Card>

        {/* Privacy Settings */}
        <Card className="p-6 bg-secondary border-white/10">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold">Privacy</h2>
          </div>
          
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={privacyMode}
                onChange={(e) => handlePrivacyChange(e.target.checked)}
                className="w-4 h-4 rounded cursor-pointer"
              />
              <span className="text-sm text-gray-200">Private Profile</span>
            </label>
            <p className="text-xs text-muted-foreground">
              Your profile will only be visible to people you follow
            </p>
          </div>
        </Card>
      </main>
    </div>
  );
}