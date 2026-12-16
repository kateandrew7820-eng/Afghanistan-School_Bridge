import { useCallback, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Loader2, Mail, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { sanitizeError } from "@/lib/sanitizeError";
import { AuthShell } from "@/components/auth/AuthShell";
import { EmailOtpInput } from "@/components/auth/EmailOtpInput";
import { PasswordField } from "@/components/auth/PasswordField";
import { PasswordStrengthMeter, getPasswordStrength } from "@/components/auth/PasswordStrengthMeter";
import { useCooldown } from "@/hooks/useCooldown";
import { useLocalization } from "@/contexts/LocalizationContext";
import { supabase } from "@/integrations/supabase/client";
import { maskEmail } from "@/lib/authOtp";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Step = 0 | 1 | 2 | 3;

export default function SignupPage() {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const { toast } = useToast();
  const { language } = useLocalization();
  const isEnglish = language === "en";
  const guard = useRef(false);
  const [step, setStep] = useState<Step>(0);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [sentEmail, setSentEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const resend = useCooldown(30);

  const validateStep0 = () => {
    if (!fullName.trim() || fullName.trim().split(/\s+/).length < 2) {
      setError(isEnglish ? "Enter your first and last name." : "نام و تخلص خود را وارد کنید.");
      return false;
    }
    if (!email.trim() || !emailRe.test(email.trim())) {
      setError(isEnglish ? "Enter a valid email address." : "لطفاً یک ایمیل معتبر وارد کنید.");
      return false;
    }
    setError(null);
    return true;
  };

  const validatePassword = useCallback(() => {
    if (password.length < 6 || getPasswordStrength(password).score < 2) {
      setError(isEnglish
        ? "Use at least 6 characters and add a mix of letters, numbers, or symbols."
        : "رمز عبور باید حداقل ۶ حرف باشد و ترکیبی از حروف، اعداد یا نشانه‌ها داشته باشد.");
      return false;
    }
    if (password !== confirm) {
      setError(isEnglish ? "Passwords do not match." : "رمزهای عبور مطابقت ندارند.");
      return false;
    }
    setError(null);
    return true;
  }, [password, confirm, isEnglish]);

  const submit = useCallback(async () => {
    if (guard.current || !validatePassword()) return;

    guard.current = true;
    setLoading(true);
    const result = await signUp(email.trim(), password, fullName.trim());
    setLoading(false);
    guard.current = false;

    if (result.error) {
      const message = sanitizeError(result.error);
      if (/ثبت شده|already registered/i.test(message)) {
        setStep(0);
        setError(message);
      } else {
        setError(message);
      }
      return;
    }

    setPassword("");
    setConfirm("");
    setSentEmail(email.trim());
    if (result.requiresEmailVerification) {
      resend.start();
      setStep(3);
      return;
    }

    toast({
      title: isEnglish ? "Account created" : "حساب ایجاد شد",
      description: isEnglish ? "Continue with your profile setup." : "به تکمیل مشخصات حساب خود ادامه دهید.",
    });
    setStep(2);
  }, [email, password, fullName, signUp, toast, resend, isEnglish, validatePassword]);

  const onResend = async () => {
    if (guard.current || resend.isActive) return;
    guard.current = true;
    setLoading(true);
    setError(null);
    let resendFailed = false;
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: sentEmail,
      });
      resendFailed = !!resendError;
    } catch {
      resendFailed = true;
    }
    guard.current = false;
    setLoading(false);

    if (resendFailed) {
      setError(isEnglish
        ? "We couldn't send a code right now. Check your connection or try again later."
        : "فعلاً ارسال کود ممکن نشد. اتصال اینترنت را بررسی کرده یا بعداً دوباره تلاش کنید.");
      return;
    }

    setCode("");
    resend.start();
  };

  const verifyEmail = async (event: React.FormEvent) => {
    event.preventDefault();
    if (guard.current || code.length !== 6) return;

    guard.current = true;
    setLoading(true);
    setError(null);
    let hasSession = false;
    let verificationMessage: string | null = null;
    let requestFailed = false;
    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email: sentEmail,
        token: code,
        type: "signup",
      });
      hasSession = !!data.session;
      verificationMessage = verifyError?.message ?? null;
    } catch {
      requestFailed = true;
    }
    guard.current = false;
    setLoading(false);

    if (requestFailed || verificationMessage || !hasSession) {
      const message = verificationMessage?.toLowerCase() ?? "";
      setError(requestFailed || message.includes("fetch") || message.includes("network")
        ? (isEnglish ? "Connection interrupted. Please try again." : "اتصال قطع شد. لطفاً دوباره تلاش کنید.")
        : (isEnglish ? "That code is incorrect or has expired. Request a new code and try again." : "این کود نادرست یا منقضی شده است. کود تازه بگیرید و دوباره تلاش کنید."));
      return;
    }

    setCode("");
    toast({
      title: isEnglish ? "Email verified" : "ایمیل تأیید شد",
      description: isEnglish ? "Continue with your profile setup." : "به تکمیل مشخصات حساب خود ادامه دهید.",
    });
    navigate("/setup-profile", { replace: true });
  };

  return (
    <AuthShell
      title={isEnglish ? "Create account" : "ایجاد حساب"}
      description={isEnglish ? "Create a new SchoolBridge account" : "ساخت حساب جدید در پل آموزش"}
      minimal
    >
      <Card className="border-border/60 shadow-elegant">
        <CardHeader className="space-y-3">
          <Steps current={step} />
          <CardTitle className="text-2xl">
            {isEnglish
              ? (step === 0 ? "Create an account" : step === 1 ? "Secure your account" : step === 2 ? "Check your email" : "Verify your email")
              : (step === 0 ? "حساب جدید" : step === 1 ? "ایمنی حساب" : step === 2 ? "ایمیل خود را بررسی کنید" : "تأیید ایمیل")}
          </CardTitle>
          <CardDescription>
            {step === 0
              ? (isEnglish ? "Enter your name and email address." : "نام و ایمیل خود را وارد کنید.")
              : step === 1
                ? (isEnglish ? "Choose a strong password for your account." : "برای حساب خود رمز عبور قوی انتخاب کنید.")
                : step === 2
                  ? (isEnglish ? "Your account is ready. Continue to profile setup." : "حساب شما آماده است. به تکمیل مشخصات ادامه دهید.")
                  : (isEnglish ? "Enter the six-digit code sent to your email." : "کود شش‌رقمی فرستاده‌شده به ایمیل خود را وارد کنید.")}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <div role="alert" aria-live="polite" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 0 && (
            <form onSubmit={(event) => { event.preventDefault(); if (validateStep0()) setStep(1); }} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="signup-name" className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  {isEnglish ? "Full name" : "نام مکمل"}
                </Label>
                <Input
                  id="signup-name"
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => { setFullName(event.target.value); setError(null); }}
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  {isEnglish ? "Email address" : "ایمیل"}
                </Label>
                <Input
                  id="signup-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  dir="ltr"
                  value={email}
                  onChange={(event) => { setEmail(event.target.value); setError(null); }}
                  className="h-11"
                />
              </div>
              <Button type="submit" className="h-11 w-full font-semibold">
                {isEnglish ? "Continue" : "ادامه"}
                <ArrowLeft className="mr-2 h-4 w-4" />
              </Button>
              <Button asChild variant="ghost" className="h-10 w-full text-sm">
                <Link to="/login">
                  <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  {isEnglish ? "Back to sign in" : "بازگشت به ورود"}
                </Link>
              </Button>
            </form>
          )}

          {step === 1 && (
            <form onSubmit={(event) => { event.preventDefault(); void submit(); }} className="space-y-4" noValidate>
              <PasswordField
                id="signup-password"
                label={isEnglish ? "Password" : "رمز عبور"}
                autoComplete="new-password"
                value={password}
                onChange={(event) => { setPassword(event.target.value); setError(null); }}
                showCapsLockWarning
                disabled={loading}
                hint={isEnglish ? "At least 6 characters; use a mix of letters, numbers, or symbols." : "حداقل ۶ حرف؛ از ترکیب حروف، اعداد یا نشانه‌ها استفاده کنید."}
              />
              <PasswordStrengthMeter password={password} />
              <PasswordField
                id="signup-password-confirm"
                label={isEnglish ? "Confirm password" : "تأیید رمز عبور"}
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => { setConfirm(event.target.value); setError(null); }}
                disabled={loading}
                error={confirm && password !== confirm ? (isEnglish ? "Passwords do not match." : "رمزهای عبور مطابقت ندارند.") : undefined}
              />
              <Button type="submit" disabled={loading} className="h-11 w-full font-semibold">
                {loading && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                {loading ? (isEnglish ? "Creating account…" : "در حال ایجاد حساب…") : (isEnglish ? "Create account" : "ایجاد حساب")}
              </Button>
              <Button type="button" variant="ghost" onClick={() => { setError(null); setStep(0); }} disabled={loading} className="h-10 w-full text-sm">
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
                {isEnglish ? "Previous step" : "مرحله قبل"}
              </Button>
            </form>
          )}

          {step === 2 && (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-success" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">
                {isEnglish ? "Your account is ready to set up." : "حساب شما برای تکمیل مشخصات آماده است."}
              </p>
              <Button type="button" onClick={() => navigate("/setup-profile", { replace: true })} className="h-11 w-full">
                {isEnglish ? "Continue setup" : "ادامه تکمیل حساب"}
              </Button>
            </div>
          )}

          {step === 3 && (
            <form onSubmit={verifyEmail} className="space-y-5" noValidate>
              <div className="space-y-2 text-center">
                <p dir="ltr" className="text-sm font-medium text-foreground">{maskEmail(sentEmail)}</p>
                <p className="text-xs text-muted-foreground">
                  {isEnglish ? "Enter the code from your email to verify your account." : "برای تأیید حساب، کود فرستاده‌شده در ایمیل را وارد کنید."}
                </p>
              </div>
              <EmailOtpInput
                value={code}
                onChange={(next) => { setCode(next); setError(null); }}
                label={isEnglish ? "Six-digit email verification code" : "کود شش‌رقمی تأیید ایمیل"}
                disabled={loading}
              />
              <p id="email-otp-help" className="text-center text-xs text-muted-foreground">
                {isEnglish ? "Check your spam folder if the email is missing." : "اگر ایمیل را نمی‌بینید، پوشه هرزنامه را بررسی کنید."}
              </p>
              <Button type="submit" disabled={loading || code.length !== 6} className="h-11 w-full font-semibold">
                {loading && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                {loading ? (isEnglish ? "Verifying…" : "در حال بررسی…") : (isEnglish ? "Verify email" : "تأیید ایمیل")}
              </Button>
              <div className="flex flex-col items-center gap-2">
                <Button type="button" variant="link" onClick={() => void onResend()} disabled={loading || resend.isActive}>
                  {resend.isActive
                    ? (isEnglish ? `Resend in ${resend.remaining}s` : `ارسال دوباره پس از ${resend.remaining} ثانیه`)
                    : (isEnglish ? "Resend code" : "ارسال دوباره کود")}
                </Button>
                <Button type="button" variant="ghost" className="h-9 text-sm" onClick={() => { setEmail(sentEmail); setStep(0); setCode(""); setError(null); }} disabled={loading}>
                  {isEnglish ? "Change email address" : "اصلاح ایمیل"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </AuthShell>
  );
}

function Steps({ current }: { current: Step }) {
  const { language } = useLocalization();
  const isEnglish = language === "en";
  return (
    <div className="flex items-center justify-center gap-2" aria-label={isEnglish ? "Sign-up progress" : "پیشرفت ثبت‌نام"}>
      {[0, 1, 2, 3].map((step) => (
        <div
          key={step}
          className={`h-1.5 rounded-full transition-all ${
            step === current ? "w-8 bg-primary" : step < current ? "w-6 bg-primary/60" : "w-6 bg-muted"
          }`}
          style={{ transitionDuration: "var(--dur-tab)" }}
        />
      ))}
    </div>
  );
}
