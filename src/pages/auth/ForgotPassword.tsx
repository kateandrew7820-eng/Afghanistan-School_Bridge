import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/AuthShell";
import { EmailOtpInput } from "@/components/auth/EmailOtpInput";
import { PasswordField } from "@/components/auth/PasswordField";
import { PasswordStrengthMeter, getPasswordStrength } from "@/components/auth/PasswordStrengthMeter";
import { useCooldown } from "@/hooks/useCooldown";
import { useAuth } from "@/contexts/AuthContext";
import { useLocalization } from "@/contexts/LocalizationContext";
import { supabase } from "@/integrations/supabase/client";
import { getPostAuthRoute } from "@/lib/authRouting";
import { maskEmail } from "@/lib/authOtp";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Step = "email" | "code" | "password" | "success";
type Action = "send" | "verify" | "update" | null;

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { user, profile, profileLoading, roleTier } = useAuth();
  const { language } = useLocalization();
  const isEnglish = language === "en";
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<Action>(null);
  const guard = useRef(false);
  const cooldown = useCooldown(30);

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
    let hasSession = false;
    let verificationMessage: string | null = null;
    let requestFailed = false;
    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code,
        type: "recovery",
      });
      hasSession = !!data.session;
      verificationMessage = verifyError?.message ?? null;
    } catch {
      requestFailed = true;
    }
    guard.current = false;
    setAction(null);

    if (requestFailed || verificationMessage || !hasSession) {
      const message = verificationMessage?.toLowerCase() ?? "";
      setError(requestFailed || message.includes("fetch") || message.includes("network")
        ? (isEnglish ? "Connection interrupted. Please try again." : "اتصال قطع شد. لطفاً دوباره تلاش کنید.")
        : (isEnglish ? "That code is incorrect or has expired. Request a new code and try again." : "این کود نادرست یا منقضی شده است. کود تازه بگیرید و دوباره تلاش کنید."));
      return;
    }

    setStep("password");
    setCode("");
  };

  const updatePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (guard.current) return;

    if (password.length < 6 || getPasswordStrength(password).score < 2) {
      setError(isEnglish
        ? "Use at least 6 characters and add a mix of letters, numbers, or symbols."
        : "رمز عبور باید حداقل ۶ حرف باشد و ترکیبی از حروف، اعداد یا نشانه‌ها داشته باشد.");
      return;
    }
    if (password !== confirm) {
      setError(isEnglish ? "Passwords do not match." : "رمزهای عبور مطابقت ندارند.");
      return;
    }

    guard.current = true;
    setAction("update");
    setError(null);
    let updateMessage: string | null = null;
    let requestFailed = false;
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      updateMessage = updateError?.message ?? null;
    } catch {
      requestFailed = true;
    }
    guard.current = false;
    setAction(null);

    if (requestFailed || updateMessage) {
      const message = updateMessage?.toLowerCase() ?? "";
      if (requestFailed || message.includes("fetch") || message.includes("network")) {
        setError(isEnglish
          ? "Connection interrupted. Your password was not changed; please try again."
          : "اتصال قطع شد. رمز عبور تغییر نکرد؛ لطفاً دوباره تلاش کنید.");
        return;
      }
      if (message.includes("session") || message.includes("expired") || message.includes("token")) {
        setPassword("");
        setConfirm("");
        setCode("");
        setStep("email");
        setError(isEnglish
          ? "Your verification session expired. Request a new code to restart."
          : "نشست تأیید شما منقضی شده است. برای شروع دوباره کود تازه بگیرید.");
      } else {
        setError(isEnglish
          ? "We couldn't update your password. Check the requirements and try again."
          : "تغییر رمز عبور ممکن نشد. شرایط رمز عبور را بررسی کرده و دوباره تلاش کنید.");
      }
      return;
    }

    setPassword("");
    setConfirm("");
    setStep("success");
  };

  const continueToSchoolBridge = () => {
    navigate(user ? getPostAuthRoute(profile, roleTier) : "/login", { replace: true });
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
                : step === "password"
                  ? (isEnglish ? "Create a new password" : "رمز عبور جدید بسازید")
                  : (isEnglish ? "Password updated successfully" : "رمز عبور با موفقیت تغییر کرد")}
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
                : step === "password"
                  ? (isEnglish
                    ? "Your email is verified. Choose a strong password for your account."
                    : "ایمیل شما تأیید شد. برای حساب خود رمز عبور قوی انتخاب کنید.")
                  : (isEnglish
                    ? "Your SchoolBridge account is ready to use."
                    : "حساب پل آموزش شما آماده استفاده است.")}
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

          {step === "password" && (
            <form onSubmit={updatePassword} className="space-y-4" noValidate>
              <PasswordField
                id="recovery-password"
                label={isEnglish ? "New password" : "رمز عبور جدید"}
                autoComplete="new-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError(null);
                }}
                disabled={action === "update"}
                showCapsLockWarning
                hint={isEnglish ? "At least 6 characters; use a mix of letters, numbers, or symbols." : "حداقل ۶ حرف؛ از ترکیب حروف، اعداد یا نشانه‌ها استفاده کنید."}
              />
              <PasswordStrengthMeter password={password} />
              <PasswordField
                id="recovery-password-confirm"
                label={isEnglish ? "Confirm new password" : "تأیید رمز عبور جدید"}
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => {
                  setConfirm(event.target.value);
                  setError(null);
                }}
                disabled={action === "update"}
                error={confirm && password !== confirm ? (isEnglish ? "Passwords do not match." : "رمزهای عبور مطابقت ندارند.") : undefined}
              />
              <Button type="submit" disabled={action !== null || !password || !confirm || password !== confirm} className="h-11 w-full font-semibold">
                {action === "update" && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                {action === "update" ? (isEnglish ? "Updating password…" : "در حال تغییر رمز عبور…") : (isEnglish ? "Reset password" : "تغییر رمز عبور")}
              </Button>
            </form>
          )}

          {step === "success" && (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-success" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">
                {isEnglish ? "Your SchoolBridge account is ready." : "حساب پل آموزش شما آماده است."}
              </p>
              <Button
                type="button"
                onClick={continueToSchoolBridge}
                disabled={profileLoading}
                className="h-11 w-full font-semibold"
              >
                {profileLoading && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                {isEnglish ? "Continue to SchoolBridge" : "ادامه به پل آموزش"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </AuthShell>
  );
}
