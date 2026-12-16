import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/AuthShell";
import { EmailOtpInput } from "@/components/auth/EmailOtpInput";
import { useCooldown } from "@/hooks/useCooldown";
import { useLocalization } from "@/contexts/LocalizationContext";
import { supabase } from "@/integrations/supabase/client";
import { maskEmail } from "@/lib/authOtp";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Step = "email" | "code" | "success";

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { language } = useLocalization();
  const isEnglish = language === "en";
  const initialEmail = useRef(params.get("email") ?? "");
  const [email, setEmail] = useState(initialEmail.current);
  const [step, setStep] = useState<Step>(initialEmail.current ? "code" : "email");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<"send" | "verify" | null>(null);
  const [hasSession, setHasSession] = useState(false);
  const guard = useRef(false);
  const { start: startCooldown, isActive: cooldownActive, remaining: cooldownRemaining } = useCooldown(30);

  useEffect(() => {
    if (initialEmail.current) startCooldown();
  }, [startCooldown]);

  const sendCode = async () => {
    if (guard.current || cooldownActive) return;
    const normalizedEmail = email.trim();
    if (!normalizedEmail || !emailRe.test(normalizedEmail)) {
      setError(isEnglish ? "Enter a valid email address." : "لطفاً یک ایمیل معتبر وارد کنید.");
      return;
    }

    guard.current = true;
    setAction("send");
    setError(null);
    let resendFailed = false;
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: normalizedEmail,
      });
      resendFailed = !!resendError;
    } catch {
      resendFailed = true;
    }
    guard.current = false;
    setAction(null);

    if (resendFailed) {
      setError(isEnglish
        ? "We couldn't send a code right now. Check your connection or try again later."
        : "فعلاً ارسال کود ممکن نشد. اتصال اینترنت را بررسی کرده یا بعداً دوباره تلاش کنید.");
      return;
    }

    setStep("code");
    setCode("");
    startCooldown();
  };

  const verifyCode = async (event: React.FormEvent) => {
    event.preventDefault();
    if (guard.current || code.length !== 6) return;

    guard.current = true;
    setAction("verify");
    setError(null);
    let hasSession = false;
    let verificationMessage: string | null = null;
    let requestFailed = false;
    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code,
        type: "signup",
      });
      hasSession = !!data.session;
      verificationMessage = verifyError?.message ?? null;
    } catch {
      requestFailed = true;
    }
    guard.current = false;
    setAction(null);

    if (requestFailed || verificationMessage) {
      const message = verificationMessage?.toLowerCase() ?? "";
      setError(requestFailed || message.includes("fetch") || message.includes("network")
        ? (isEnglish ? "Connection interrupted. Please try again." : "اتصال قطع شد. لطفاً دوباره تلاش کنید.")
        : (isEnglish ? "That code is incorrect or has expired. Request a new code and try again." : "این کود نادرست یا منقضی شده است. کود تازه بگیرید و دوباره تلاش کنید."));
      return;
    }

    setHasSession(hasSession);
    setCode("");
    setStep("success");
  };

  return (
    <AuthShell
      title={isEnglish ? "Verify email" : "تأیید ایمیل"}
      description={isEnglish ? "Verify your SchoolBridge account email" : "تأیید ایمیل حساب پل آموزش"}
      minimal
    >
      <Card className="border-border/60 shadow-elegant">
        <CardHeader>
          <CardTitle className="text-2xl">
            {step === "success"
              ? (isEnglish ? "Email verified" : "ایمیل تأیید شد")
              : step === "code"
                ? (isEnglish ? "Check your email" : "ایمیل خود را بررسی کنید")
                : (isEnglish ? "Verify your email" : "ایمیل خود را تأیید کنید")}
          </CardTitle>
          <CardDescription>
            {step === "success"
              ? (isEnglish
                ? "Your email is verified. Continue to set up your SchoolBridge profile."
                : "ایمیل شما تأیید شد. برای تکمیل حساب به ادامه بروید.")
              : step === "code"
                ? (isEnglish ? "Enter the six-digit code sent to" : "کود شش‌رقمی فرستاده‌شده به این ایمیل را وارد کنید:")
                : (isEnglish ? "Enter your signup email to receive a six-digit verification code." : "ایمیل ثبت‌نام خود را وارد کنید تا کود تأیید شش‌رقمی دریافت کنید.")}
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
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="verify-email-address" className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  {isEnglish ? "Email address" : "ایمیل"}
                </Label>
                <Input
                  id="verify-email-address"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  dir="ltr"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError(null);
                  }}
                  disabled={action !== null}
                  className="h-11"
                />
              </div>
              <Button type="button" onClick={() => void sendCode()} disabled={action !== null || cooldownActive} className="h-11 w-full">
                {action === "send" && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                {action === "send" ? (isEnglish ? "Sending code…" : "در حال ارسال کود…") : (isEnglish ? "Send verification code" : "ارسال کود تأیید")}
              </Button>
              <Button asChild variant="ghost" className="h-10 w-full text-sm">
                <Link to="/login">
                  <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  {isEnglish ? "Back to sign in" : "بازگشت به ورود"}
                </Link>
              </Button>
            </div>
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
                label={isEnglish ? "Six-digit email verification code" : "کود شش‌رقمی تأیید ایمیل"}
                disabled={action === "verify"}
              />
              <p id="email-otp-help" className="text-center text-xs text-muted-foreground">
                {isEnglish ? "Enter the code from your email." : "کود فرستاده‌شده در ایمیل را وارد کنید."}
              </p>
              <Button type="submit" disabled={action !== null || code.length !== 6} className="h-11 w-full font-semibold">
                {action === "verify" && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                {action === "verify" ? (isEnglish ? "Verifying…" : "در حال بررسی…") : (isEnglish ? "Verify email" : "تأیید ایمیل")}
              </Button>
              <div className="flex flex-col items-center gap-2">
                <Button type="button" variant="link" onClick={() => void sendCode()} disabled={action !== null || cooldownActive}>
                  {cooldownActive
                    ? (isEnglish ? `Resend in ${cooldownRemaining}s` : `ارسال دوباره پس از ${cooldownRemaining} ثانیه`)
                    : (isEnglish ? "Resend code" : "ارسال دوباره کود")}
                </Button>
                <Button type="button" variant="ghost" className="h-9 text-sm" onClick={() => { setStep("email"); setCode(""); setError(null); }}>
                  {isEnglish ? "Change email address" : "اصلاح ایمیل"}
                </Button>
                <Button asChild variant="ghost" className="h-9 text-sm">
                  <Link to="/login">
                    <ArrowRight className="ml-1 h-3.5 w-3.5" />
                    {isEnglish ? "Back to sign in" : "بازگشت به ورود"}
                  </Link>
                </Button>
              </div>
            </form>
          )}

          {step === "success" && (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-success" aria-hidden="true" />
              <Button
                type="button"
                onClick={() => navigate(hasSession ? "/setup-profile" : "/login", { replace: true })}
                className="h-11 w-full font-semibold"
              >
                {hasSession
                  ? (isEnglish ? "Continue setup" : "ادامه تکمیل حساب")
                  : (isEnglish ? "Continue to sign in" : "ادامه به ورود")}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </AuthShell>
  );
}
