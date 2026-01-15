import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@shared/routes";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useToast } from "@/hooks/use-toast";
import { useLocation, Redirect } from "wouter";
import { Loader2, Mail } from "lucide-react";

export default function VerifyOTP() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  if (!user) {
    return <Redirect to="/auth" />;
  }

  if (user.emailVerified) {
    return <Redirect to="/select-language" />;
  }

  const handleVerify = async () => {
    if (code.length !== 6) {
      toast({
        variant: "destructive",
        title: "Invalid Code",
        description: "Please enter a 6-digit code",
      });
      return;
    }

    setIsVerifying(true);
    try {
      const res = await fetch(api.auth.verify.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });

      if (res.ok) {
        toast({
          title: "Email Verified!",
          description: "Redirecting to language selection...",
        });
        setTimeout(() => {
          setLocation("/select-language");
        }, 1000);
      } else {
        const error = await res.json();
        toast({
          variant: "destructive",
          title: "Verification Failed",
          description: error.message || "Invalid code",
        });
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to verify code",
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    try {
      const res = await fetch(api.auth.resend.path, {
        method: "POST",
      });

      if (res.ok) {
        toast({
          title: "Code Resent",
          description: "Check your email for the new code",
        });
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to resend code",
        });
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to resend code",
      });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md p-8 border-white/10 bg-card/50 backdrop-blur-xl">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Mail className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Verify Your Email</h1>
          <p className="text-muted-foreground">
            We sent a verification code to <br />
            <span className="font-semibold text-white">{user.email}</span>
          </p>
        </div>

        <div className="space-y-6">
          <div className="flex justify-center">
            <InputOTP
              maxLength={6}
              value={code}
              onChange={(value) => setCode(value)}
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

          <Button
            onClick={handleVerify}
            disabled={isVerifying || code.length !== 6}
            className="w-full bg-primary text-primary-foreground font-bold"
          >
            {isVerifying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Verifying...
              </>
            ) : (
              "Verify Email"
            )}
          </Button>

          <div className="text-center">
            <button
              onClick={handleResend}
              disabled={isResending}
              className="text-sm text-muted-foreground hover:text-white transition-colors"
            >
              {isResending ? "Sending..." : "Didn't receive code? Resend"}
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
