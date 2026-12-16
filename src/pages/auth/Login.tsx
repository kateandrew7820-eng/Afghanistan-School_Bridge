import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, Loader2, Mail, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { sanitizeError } from "@/lib/sanitizeError";
import { AuthShell } from "@/components/auth/AuthShell";
import { PasswordField } from "@/components/auth/PasswordField";
import { getPostAuthRoute } from "@/lib/authRouting";
import { useLocalization } from "@/contexts/LocalizationContext";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const navigate = useNavigate();
  const { signIn, signOut, user, profile, profileLoading, roleTier, setDevQuickMode } = useAuth();
  const { toast } = useToast();
  const { language } = useLocalization();
  const isEnglish = language === 'en';

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);
  const submitGuard = useRef(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const postAuthRoute = user && !profileLoading ? getPostAuthRoute(profile, roleTier) : null;

  useEffect(() => {
    if (postAuthRoute) navigate(postAuthRoute, { replace: true });
  }, [postAuthRoute, navigate]);

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (submitGuard.current) return;

      const next: typeof errors = {};
      const em = email.trim();
      if (!em || !emailRe.test(em)) next.email = isEnglish ? "Enter a valid email address" : "لطفاً یک ایمیل معتبر وارد کنید";
      if (!password) next.password = isEnglish ? "Password is required" : "رمز عبور لازم است";
      else if (password.length < 6) next.password = isEnglish ? "Password must contain at least 6 characters" : "رمز عبور حداقل ۶ حرف باشد";
      if (Object.keys(next).length) {
        setErrors(next);
        if (next.email) emailRef.current?.focus();
        return;
      }

      submitGuard.current = true;
      setLoading(true);
      setErrors({});

      const { error } = await signIn(em, password);

      setLoading(false);
      submitGuard.current = false;

      if (error) {
        const msg = sanitizeError(error);
        if (/تأیید/.test(msg) || /confirm/i.test(error.message)) {
          navigate(`/verify-email?email=${encodeURIComponent(em)}`);
          return;
        }
        setErrors({ form: msg });
        return;
      }

      toast({ title: isEnglish ? "Welcome" : "خوش آمدید 🎉", description: isEnglish ? "Opening your dashboard…" : "در حال انتقال به داشبورد…" });
      return;
    },
    [email, password, signIn, navigate, toast]
  );

  return (
    <AuthShell
      title={isEnglish ? "Sign in" : "ورود"}
      description={isEnglish ? "Sign in to the Afghanistan School Data Portal" : "ورود به پورتال داده‌های مکاتب افغانستان"}
      showStats
    >
      <Card className="border-border/60 shadow-elegant backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl">{isEnglish ? "Welcome" : "خوش آمدید"}</CardTitle>
          <CardDescription>{isEnglish ? "Sign in to access your dashboard" : "برای دسترسی به داشبورد وارد شوید"}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {(profile?.status === "rejected" || profile?.status === "denied") && (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-col items-start gap-3 rounded-lg border border-warning/30 bg-warning/10 px-3 py-3 text-sm text-foreground"
            >
              <p>{isEnglish ? "Your previous account was rejected. Sign in with another account or sign out." : "حساب قبلی شما رد شده است. لطفاً با یک حساب دیگر وارد شوید یا از دکمه خروج استفاده نمایید."}</p>
              <Button type="button" variant="outline" size="sm" onClick={signOut}>
                {isEnglish ? "Sign out of previous account" : "خروج از حساب قبلی"}
              </Button>
            </div>
          )}

          {errors.form && (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{errors.form}</span>
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="signin-email" className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                {isEnglish ? "Email" : "ایمیل"}
              </Label>
              <Input
                ref={emailRef}
                id="signin-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                dir="ltr"
                placeholder="you@school.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                }}
                disabled={loading}
                className={`h-11 ${errors.email ? "border-destructive" : ""}`}
                aria-invalid={!!errors.email}
              />
              {errors.email && (
                <p className="text-sm text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.email}
                </p>
              )}
            </div>

            <PasswordField
              id="signin-password"
              label={isEnglish ? "Password" : "رمز عبور"}
              placeholder="••••••••"
              autoComplete="current-password"
              showCapsLockWarning
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
              }}
              disabled={loading}
              error={errors.password}
            />

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs text-muted-foreground hover:text-primary transition"
              >
                {isEnglish ? "Forgot password?" : "رمز عبور را فراموش کرده‌اید؟"}
              </Link>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 font-semibold shadow-glow"
            >
              {loading ? (
                <>
                  <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                  {isEnglish ? "Signing in…" : "در حال ورود…"}
                </>
              ) : (
                <>
                  {isEnglish ? "Sign in" : "ورود"}
                  <ArrowLeft className="mr-2 h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <div className="relative my-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-card px-2 text-muted-foreground">{isEnglish ? "Don't have an account?" : "حساب ندارید؟"}</span>
            </div>
          </div>

          <Button asChild variant="outline" className="w-full h-11">
            <Link to="/signup">{isEnglish ? "Create an account" : "ایجاد حساب جدید"}</Link>
          </Button>

          {import.meta.env.DEV && (
            <div className="flex items-center justify-between pt-2 text-[11px] text-muted-foreground">
              <button
                type="button"
                onClick={() => {
                  setDevQuickMode();
                  setTimeout(() => navigate("/setup-profile?quickMode=true"), 100);
                }}
                className="hover:text-warning transition"
              >
                {isEnglish ? "⚡ Developer quick sign-in" : "⚡ ورود سریع توسعه‌دهنده"}
              </button>
              <button
                type="button"
                onClick={() => navigate("/demo")}
                className="hover:text-primary transition inline-flex items-center gap-1"
              >
                <Play className="h-3 w-3" />
                {isEnglish ? "Demo mode" : "حالت نمایشی"}
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      <p className="text-center text-[11px] text-muted-foreground">
        با ورود، شما با{" "}
        <a href="#" className="hover:text-primary transition">شرایط استفاده</a>
        {" "}و{" "}
        <a href="#" className="hover:text-primary transition">حریم خصوصی</a>
        {" "}موافقت می‌کنید.
      </p>
    </AuthShell>
  );
}
