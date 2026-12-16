import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/AuthShell";
import { EmailOtpInput } from "@/components/auth/EmailOtpInput";
import { useCooldown } from "@/hooks/useCooldown";
import { useAuth } from "@/contexts/AuthContext";
import { useLocalization } from "@/contexts/LocalizationContext";
import { supabase } from "@/integrations/supabase/client";
import { getPostAuthRoute } from "@/lib/authRouting";
import { maskEmail } from "@/lib/authOtp";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Step = "email" | "code" | "success";
type Action = "send" | "verify" | null;

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { user, profile, profileLoading, roleTier } = useAuth();
  const { language } = useLocalization();
  const isEnglish = language === "en";
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [verifiedUserId, setVerifiedUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<Action>(null);
  const guard = useRef(false);
  const cooldown = useCooldown(30);

  useEffect(() => {
    if (!verifiedUserId || user?.id !== verifiedUserId || profileLoading) return;
    navigate(getPostAuthRoute(profile, roleTier), { replace: true });
  }, [verifiedUserId, user?.id, profileLoading, profile, roleTier, navigate]);

  const sendCode = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (guard.current || cooldown.isActive) return;
    const normalizedEmail = email.trim();
    if (!normalizedEmail || !emailRe.test(normalizedEmail)) {
      setError(isEnglish ? "Enter a valid email address." : "لطفاً یک ایمیل معتبر وارد کنید.");
      return;
    }

    guard.current = true;
    setAction("send");
    setError(null);
    let requestFailed = false;
    try {
      const { error: requestError } = await supabase.auth.resetPasswordForEmail(normalizedEmail);
      requestFailed = !!requestError;
    } catch {
      requestFailed = true;
    }
    guard.current = false;
    setAction(null);

    if (requestFailed) {
      setError(isEnglish
        ? "We couldn't send a code right now. Check your connection and try again shortly."
        : "فعلاً ارسال کود ممکن نشد. اتصال اینترنت را بررسی کرده و دوباره تلاش کنید.");
      return;
    }

    setStep("code");
    setCode("");
    cooldown.start();
  };

  const verifyCode = async (event: React.FormEvent) => {
    event.preventDefault();
    if (guard.current || code.length !== 6) return;

    guard.current = true;
    setAction("verify");
    setError(null);
    let verifiedUserId: string | null = null;
    let verificationMessage: string | null = null;
    let requestFailed = false;
    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code,
        type: "recovery",
      });
      verifiedUserId = data.session?.user.id ?? null;
      verificationMessage = verifyError?.message ?? null;
    } catch {
      requestFailed = true;
    }
    guard.current = false;
    setAction(null);

    if (requestFailed || verificationMessage || !verifiedUserId) {
      const message = verificationMessage?.toLowerCase() ?? "";
      setError(requestFailed || message.includes("fetch") || message.includes("network")
        ? (isEnglish ? "Connection interrupted. Please try again." : "اتصال قطع شد. لطفاً دوباره تلاش کنید.")
        : (isEnglish ? "That code is incorrect or has expired. Request a new code and try again." : "این کود نادرست یا منقضی شده است. کود تازه بگیرید و دوباره تلاش کنید."));
      return;
    }

    setVerifiedUserId(verifiedUserId);
    setStep("success");
    setCode("");
  };

  const title = isEnglish ? "Reset password" : "بازنشانی رمز عبور";

  return (
    <AuthShell
      title={title}
      description={isEnglish ? "Recover access to your SchoolBridge account" : "بازیابی دسترسی به حساب پل آموزش"}
      minimal
    >
      <Card className="border-border/60 shadow-elegant">
        <CardHeader>
          <CardTitle className="text-2xl">
            {step === "email"
              ? (isEnglish ? "Forgot your password?" : "رمز عبور را فراموش کرده‌اید؟")
              : step === "code"
                ? (isEnglish ? "Check your email" : "ایمیل خود را بررسی کنید")
                : (isEnglish ? "Code verified" : "کود تأیید شد")}
          </CardTitle>
          <CardDescription>
            {step === "email"
              ? (isEnglish
                ? "Enter your account email. We'll send a six-digit verification code."
                : "ایمیل حساب خود را وارد کنید تا کود تأیید شش‌رقمی برایتان فرستاده شود.")
              : step === "code"
                ? (isEnglish
                  ? "Enter the six-digit code sent to"
                  : "کود شش‌رقمی فرستاده‌شده به این ایمیل را وارد کنید:")
                : (isEnglish
                  ? "Taking you to your SchoolBridge account…"
                  : "در حال انتقال به حساب پل آموزش شما…")}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <div role="alert" aria-live="polite" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === "email" && (
            <form onSubmit={sendCode} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="fp-email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  {isEnglish ? "Email address" : "ایمیل"}
                </Label>
                <Input
                  id="fp-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  dir="ltr"
                  placeholder="you@school.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError(null);
                  }}
                  disabled={action !== null}
                  className="h-11"
                />
              </div>

              <p className="text-xs text-muted-foreground">
                {isEnglish
                  ? "If you normally sign in with Google or another provider, continue with that provider."
                  : "اگر معمولاً با گوگل یا روش دیگری وارد می‌شوید، از همان روش استفاده کنید."}
              </p>

              <Button type="submit" disabled={action !== null || cooldown.isActive} className="h-11 w-full font-semibold">
                {action === "send" ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Mail className="ml-2 h-4 w-4" />}
                {action === "send"
                  ? (isEnglish ? "Sending code…" : "در حال ارسال کود…")
                  : (isEnglish ? "Send verification code" : "ارسال کود تأیید")}
              </Button>

              <Button asChild variant="ghost" className="h-10 w-full text-sm">
                <Link to="/login">
                  <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  {isEnglish ? "Back to sign in" : "بازگشت به ورود"}
                </Link>
              </Button>
            </form>
          )}

          {step === "code" && (
            <form onSubmit={verifyCode} className="space-y-5" noValidate>
              <p dir="ltr" className="text-center text-sm font-medium text-foreground">{maskEmail(email)}</p>
              <EmailOtpInput
                value={code}
                onChange={(next) => {
                  setCode(next);
                  setError(null);
                }}
                label={isEnglish ? "Six-digit recovery code" : "کود شش‌رقمی بازیابی رمز"}
                disabled={action === "verify"}
              />
              <p id="email-otp-help" className="text-center text-xs text-muted-foreground">
                {isEnglish ? "Enter the code from your email." : "کود فرستاده‌شده در ایمیل را وارد کنید."}
              </p>

              <Button type="submit" disabled={action !== null || code.length !== 6} className="h-11 w-full font-semibold">
                {action === "verify" && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                {action === "verify" ? (isEnglish ? "Verifying…" : "در حال بررسی…") : (isEnglish ? "Verify code" : "تأیید کود")}
              </Button>

              <div className="flex flex-col items-center gap-2">
                <Button type="button" variant="link" onClick={() => void sendCode()} disabled={action !== null || cooldown.isActive}>
                  {cooldown.isActive
                    ? (isEnglish ? `Resend in ${cooldown.remaining}s` : `ارسال دوباره پس از ${cooldown.remaining} ثانیه`)
                    : (isEnglish ? "Resend code" : "ارسال دوباره کود")}
                </Button>
                <Button type="button" variant="ghost" className="h-9 text-sm" onClick={() => { setStep("email"); setCode(""); setError(null); }}>
                  {isEnglish ? "Change email address" : "اصلاح ایمیل"}
                </Button>
              </div>
            </form>
          )}

          {step === "success" && (
            <div className="flex justify-center py-2" role="status" aria-live="polite">
              <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
            </div>
          )}
        </CardContent>
      </Card>
    </AuthShell>
  );
}
