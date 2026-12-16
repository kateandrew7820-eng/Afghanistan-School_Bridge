import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from '@/contexts/LocalizationContext';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ThemeToggle } from '@/components/ThemeToggle';
import {
  ArrowLeft,
  ArrowUpLeft,
  BarChart3,
  BookOpen,
  Building2,
  Clock,
  Map,
  MapPin,
  Network,
  Play,
  School,
  Users,
} from 'lucide-react';
import schoolCourtyard from '@/assets/school-courtyard.jpg';

const educationLevels = [
  { icon: School, label: 'مکتب' },
  { icon: Users, label: 'ولسوالی' },
  { icon: MapPin, label: 'ولایت' },
  { icon: Building2, label: 'وزارت' },
];

export default function Index() {
  const { t } = useTranslation();
  const { user, profile, role } = useAuth();
  const resolvedRole = profile?.role || role;
  const homeRoute = resolvedRole === 'district_coordinator' || resolvedRole === 'district_admin' ? '/district'
    : resolvedRole === 'province_coordinator' || resolvedRole === 'province_admin' ? '/province'
    : resolvedRole === 'ministry_admin' ? '/ministry' : '/school';
  const stats = [
    { icon: Building2, label: t('afghanistan.stats.totalSchools'), value: '۱۸٬۰۰۰+' },
    { icon: Users, label: t('afghanistan.stats.totalStudents'), value: '۱۱٫۷ میلیون+' },
    { icon: BookOpen, label: t('afghanistan.stats.totalTeachers'), value: '۲۲۰٬۰۰۰+' },
    { icon: MapPin, label: t('afghanistan.stats.totalProvinces'), value: '۳۴' },
    { icon: BarChart3, label: t('afghanistan.stats.totalDistricts'), value: '۴۲۱' },
  ];
  const features = [
    {
      icon: School,
      eyebrow: 'از مکتب آغاز می‌شود',
      title: 'اطلاعات آموزشی، یک‌جا',
      description: 'فورم‌ها، گزارش‌ها و آمار مکتب را در یک پورتال روشن و منظم دنبال کنید.',
    },
    {
      icon: Network,
      eyebrow: 'هم‌آهنگی در همه سطح‌ها',
      title: 'از مکتب تا وزارت',
      description: 'مسیر اطلاعات میان مکتب، ولسوالی، ولایت و وزارت معارف پیوند می‌خورد.',
    },
    {
      icon: BarChart3,
      eyebrow: 'تصویر روشن‌تر',
      title: 'داده برای تصمیم بهتر',
      description: 'گزارش‌ها و تحلیل‌ها به درک بهتر وضعیت آموزش در سراسر کشور کمک می‌کنند.',
    },
  ];

  return (
    <div className="landing-page min-h-screen bg-background" dir="rtl">
      <Helmet>
        <title>پل آموزش افغانستان — پورتال داده‌های مکاتب</title>
        <meta name="description" content="پورتال دیجیتال داده‌های مکاتب افغانستان؛ یکپارچه‌سازی آمار، گزارش‌ها و فورم‌ها از مکتب تا وزارت معارف." />
        <link rel="canonical" href="https://schoolbridge-afg.lovable.app/" />
        <meta property="og:title" content="پل آموزش افغانستان — پورتال داده‌های مکاتب" />
        <meta property="og:description" content="پورتال دیجیتال داده‌های مکاتب افغانستان؛ یکپارچه‌سازی آمار، گزارش‌ها و فورم‌ها از مکتب تا وزارت معارف." />
        <meta property="og:url" content="https://schoolbridge-afg.lovable.app/" />
      </Helmet>

      <section className="landing-hero">
        <img
          src={schoolCourtyard}
          alt="تصویر بازآفرینی‌شده از شاگردان در صحن یک مکتب افغانستان"
          width={1536}
          height={1024}
          fetchPriority="high"
          className="landing-hero-image"
        />
        <div className="landing-hero-shade" />

        <header className="landing-header">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
            <Link to="/" className="landing-brand">
              <span className="landing-brand-mark"><School aria-hidden="true" /></span>
              <span className="min-w-0">
                <span className="block text-sm font-bold sm:text-base">پل آموزش افغانستان</span>
                <span className="hidden text-xs text-white/70 sm:block">پورتال داده‌های مکاتب</span>
              </span>
            </Link>
            <nav aria-label="منوی اصلی" className="flex shrink-0 items-center gap-1 sm:gap-3">
              <Button asChild variant="ghost" className="hidden text-white hover:bg-white/10 hover:text-white sm:inline-flex">
                <Link to="/roadmap">نقشه راه</Link>
              </Button>
              <ThemeToggle className="text-white hover:bg-white/10 hover:text-white" />
              {user ? (
                <Button asChild size="sm" className="landing-header-cta">
                  <Link to={homeRoute}>دشبورد من</Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="ghost" size="sm" className="text-white hover:bg-white/10 hover:text-white">
                    <Link to="/login">ورود</Link>
                  </Button>
                  <Button asChild size="sm" className="landing-header-cta">
                    <Link to="/signup">ثبت‌نام</Link>
                  </Button>
                </>
              )}
            </nav>
          </div>
        </header>

        <div className="landing-hero-inner mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-32 sm:px-8 sm:pb-24 sm:pt-36 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-32 lg:pt-40">
          <div className="landing-copy text-hero-foreground">
            <p className="landing-eyebrow">
              <span className="landing-eyebrow-dot" />
              از مکتب تا وزارت معارف
            </p>
            <h1 className="landing-title mt-5 text-4xl font-bold leading-[1.35] sm:text-5xl lg:text-6xl">
              آموزش را
              <span className="landing-title-accent">به هم پیوند می‌دهیم.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-white/85 sm:text-lg sm:leading-9">
              مکاتب، معلمان و مدیران را با اطلاعات دقیق و شفاف به هم پیوند می‌دهیم؛
              برای آینده‌ای روشن‌تر در سراسر افغانستان.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="landing-primary-cta">
                <Link to={user ? homeRoute : '/login'}>
                  {user ? 'دشبورد من' : 'ورود به پورتال'}
                  <ArrowLeft aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="ghost" size="lg" className="landing-secondary-cta">
                <Link to="/demo"><Play aria-hidden="true" />حالت نمایشی</Link>
              </Button>
            </div>
            <div className="landing-note mt-7">
              <span className="landing-note-line" />
              <span>یک مسیر روشن برای اطلاعات آموزشی</span>
            </div>
          </div>

          <div className="landing-flow-card" aria-label="پیوند سطوح آموزشی">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-white/70">یک پورتال، همه‌ی سطح‌ها</p>
                <p className="mt-1 text-xl font-bold text-white sm:text-2xl">هر گام، به هم پیوسته</p>
              </div>
              <span className="landing-flow-icon"><Network aria-hidden="true" /></span>
            </div>
            <div className="landing-flow-steps">
              {educationLevels.map(({ icon: Icon, label }, index) => (
                <div className="landing-flow-step" key={label}>
                  <span className="landing-flow-step-icon"><Icon aria-hidden="true" /></span>
                  <span>{label}</span>
                  {index < educationLevels.length - 1 && <span className="landing-flow-connector" aria-hidden="true" />}
                </div>
              ))}
            </div>
            <p className="mt-5 border-t border-white/15 pt-4 text-sm leading-7 text-white/70">
              اطلاعات از نزدیک‌ترین نقطه به شاگرد، تا تصویر ملی معارف.
            </p>
          </div>
        </div>
      </section>

      <main>
        <section className="landing-impact-wrap mx-auto max-w-7xl px-5 sm:px-8" aria-labelledby="impact-title">
          <div className="landing-impact-card">
            <div className="landing-impact-heading">
              <span className="landing-impact-kicker">معارف افغانستان در یک نگاه</span>
              <h2 id="impact-title" className="mt-2 text-xl font-bold sm:text-2xl">آینده‌ای که با هم می‌سازیم</h2>
            </div>
            <dl className="landing-stats">
              {stats.map(({ icon: Icon, label, value }) => (
                <div key={label} className="landing-stat">
                  <dt>
                    <Icon aria-hidden="true" />
                    <span>{label}</span>
                  </dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="landing-impact-footnote">آمار عمومی؛ نمایانگر داده‌های زنده پورتال نیست.</p>
          </div>
        </section>

        <section className="landing-story mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28" aria-labelledby="story-title">
          <div className="landing-story-heading">
            <div>
              <p className="landing-section-kicker">یک پیوند، یک آینده</p>
              <h2 id="story-title" className="mt-3 max-w-2xl text-3xl font-bold leading-relaxed sm:text-4xl">
                هر مکتب، بخشی از آینده
              </h2>
            </div>
            <p className="max-w-xl text-base leading-8 text-muted-foreground">
              اطلاعات آموزشی از مکتب و ولسوالی تا ولایت و وزارت معارف؛ با هدف
              تصمیم‌گیری بهتر و پشتیبانی از آموزش در سراسر افغانستان.
            </p>
          </div>

          <div className="landing-feature-grid">
            {features.map(({ icon: Icon, eyebrow, title, description }, index) => (
              <article className="landing-feature-card" key={title}>
                <div className="flex items-center justify-between gap-4">
                  <span className="landing-feature-icon"><Icon aria-hidden="true" /></span>
                  <span className="landing-feature-number">۰{index + 1}</span>
                </div>
                <p className="mt-7 text-sm font-semibold text-primary">{eyebrow}</p>
                <h3 className="mt-2 text-xl font-bold">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">{description}</p>
                <span className="landing-feature-rule" />
              </article>
            ))}
          </div>
        </section>

        <section className="landing-demo-wrap mx-auto max-w-7xl px-5 pb-16 sm:px-8 sm:pb-24" aria-labelledby="demo-title">
          <div className="landing-demo">
            <div className="landing-demo-mark"><Play aria-hidden="true" /></div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white/65">حالت نمایشی</p>
              <h2 id="demo-title" className="mt-2 text-2xl font-bold text-white sm:text-3xl">از نگاه نقش خود ببینید</h2>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-white/75">مکتب، ولسوالی، ولایت یا وزارت معارف؛ تجربه‌ی هر سطح را در پورتال ببینید.</p>
            </div>
            <Button asChild size="lg" className="landing-demo-cta">
              <Link to="/demo">شروع نمایش<ArrowUpLeft aria-hidden="true" /></Link>
            </Button>
          </div>
        </section>

        {user && profile && (
          <section className="mx-auto max-w-7xl space-y-4 px-5 pb-12 sm:px-8" aria-label="خلاصه حساب کاربری">
            {profile.status === 'pending' && (
              <Alert className="border-warning/30 bg-warning/10">
                <Clock className="h-4 w-4 text-warning" />
                <AlertDescription><strong>وضعیت حساب:</strong> {t('profileCompletion.awaitingApproval')}</AlertDescription>
              </Alert>
            )}
            <dl className="grid gap-4 rounded-2xl border bg-card p-5 text-sm shadow-elegant sm:grid-cols-3 sm:p-6">
              <div><dt className="text-muted-foreground">نام شما</dt><dd className="font-medium">{profile.full_name || 'ثبت نشده'}</dd></div>
              <div><dt className="text-muted-foreground">نقش شما</dt><dd className="font-medium">{typeof role === 'string' ? t(`roles.${role}`) : 'نامشخص'}</dd></div>
              <div><dt className="text-muted-foreground">مکتب</dt><dd className="font-medium">{profile.school_name || 'ثبت نشده'}</dd></div>
            </dl>
          </section>
        )}
      </main>

      <footer className="landing-footer">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8">
          <Link to="/" className="landing-footer-brand"><School aria-hidden="true" />پل آموزش افغانستان</Link>
          <p>پورتال داده‌های مکاتب · افغانستان</p>
          <Link to="/help" className="landing-footer-link">راهنمای پورتال<ArrowUpLeft aria-hidden="true" /></Link>
        </div>
      </footer>
    </div>
  );
}
