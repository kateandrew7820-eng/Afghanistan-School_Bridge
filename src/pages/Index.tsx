import './landing.css';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from '@/contexts/LocalizationContext';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { AnimatedStatValue } from '@/components/AnimatedStatValue';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useLocalization } from '@/contexts/LocalizationContext';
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

export default function Index() {
  const { t } = useTranslation();
  const { language, isRTL } = useLocalization();
  const isEnglish = language === 'en';
  const educationLevels = [
    { icon: School, label: isEnglish ? 'School' : 'مکتب' },
    { icon: Users, label: isEnglish ? 'District' : 'ولسوالی' },
    { icon: MapPin, label: isEnglish ? 'Province' : 'ولایت' },
    { icon: Building2, label: isEnglish ? 'Ministry' : 'وزارت' },
  ];
  const { user, profile, role } = useAuth();
  const resolvedRole = profile?.role || role;
  const homeRoute = resolvedRole === 'district_coordinator' || resolvedRole === 'district_admin' ? '/district'
    : resolvedRole === 'province_coordinator' || resolvedRole === 'province_admin' ? '/province'
    : resolvedRole === 'ministry_admin' ? '/ministry' : '/school';
  const stats = [
    { icon: Building2, label: t('afghanistan.stats.totalSchools'), value: 18_000, suffix: '+' },
    { icon: Users, label: t('afghanistan.stats.totalStudents'), value: 11.7, suffix: isEnglish ? ' million+' : ' میلیون+', fractionDigits: 1 },
    { icon: BookOpen, label: t('afghanistan.stats.totalTeachers'), value: 220_000, suffix: '+' },
    { icon: MapPin, label: t('afghanistan.stats.totalProvinces'), value: 34, suffix: '' },
    { icon: BarChart3, label: t('afghanistan.stats.totalDistricts'), value: 421, suffix: '' },
  ];
  const features = [
    {
      icon: School,
      eyebrow: isEnglish ? 'It starts at the school' : 'از مکتب آغاز می‌شود',
      title: isEnglish ? 'Education information, together' : 'اطلاعات آموزشی، یک‌جا',
      description: isEnglish ? 'Manage school forms, reports, and statistics in one clear portal.' : 'فورم‌ها، گزارش‌ها و آمار مکتب را در یک پورتال روشن و منظم دنبال کنید.',
    },
    {
      icon: Network,
      eyebrow: isEnglish ? 'Connected at every level' : 'هم‌آهنگی در همه سطح‌ها',
      title: isEnglish ? 'From school to ministry' : 'از مکتب تا وزارت',
      description: isEnglish ? 'Information moves securely across schools, districts, provinces, and the Ministry.' : 'مسیر اطلاعات میان مکتب، ولسوالی، ولایت و وزارت معارف پیوند می‌خورد.',
    },
    {
      icon: BarChart3,
      eyebrow: isEnglish ? 'A clearer picture' : 'تصویر روشن‌تر',
      title: isEnglish ? 'Better data for better decisions' : 'داده برای تصمیم بهتر',
      description: isEnglish ? 'Reports and analysis help leaders understand education across the country.' : 'گزارش‌ها و تحلیل‌ها به درک بهتر وضعیت آموزش در سراسر کشور کمک می‌کنند.',
    },
  ];

  return (
    <div className="landing-page min-h-screen bg-background" dir={isRTL ? 'rtl' : 'ltr'}>
      <Helmet>
        <title>{isEnglish ? 'Afghanistan School Bridge — School data portal' : 'پل آموزش افغانستان — پورتال داده‌های مکاتب'}</title>
        <meta name="description" content={isEnglish ? 'Afghanistan’s digital school data portal for statistics, reports, and forms from school to ministry.' : 'پورتال دیجیتال داده‌های مکاتب افغانستان؛ یکپارچه‌سازی آمار، گزارش‌ها و فورم‌ها از مکتب تا وزارت معارف.'} />
        <link rel="canonical" href="https://schoolbridge-afg.lovable.app/" />
        <meta property="og:title" content={isEnglish ? 'Afghanistan School Bridge — School data portal' : 'پل آموزش افغانستان — پورتال داده‌های مکاتب'} />
        <meta property="og:description" content={isEnglish ? 'A connected view of school data across Afghanistan.' : 'پورتال دیجیتال داده‌های مکاتب افغانستان؛ یکپارچه‌سازی آمار، گزارش‌ها و فورم‌ها از مکتب تا وزارت معارف.'} />
        <meta property="og:url" content="https://schoolbridge-afg.lovable.app/" />
      </Helmet>

      <section className="landing-hero">
        <header className="landing-header">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
            <Link to="/" className="landing-brand">
              <span className="landing-brand-mark"><School aria-hidden="true" /></span>
              <span className="min-w-0">
                <span className="block text-sm font-bold sm:text-base">{isEnglish ? 'Afghanistan School Bridge' : 'پل آموزش افغانستان'}</span>
                <span className="hidden text-xs text-muted-foreground sm:block">{isEnglish ? 'School data portal' : 'پورتال داده‌های مکاتب'}</span>
              </span>
            </Link>
            <nav aria-label={isEnglish ? 'Main navigation' : 'منوی اصلی'} className="flex shrink-0 items-center gap-1 sm:gap-3">
              <Button asChild variant="ghost" className="hidden text-foreground hover:bg-muted sm:inline-flex">
                <Link to="/roadmap">{isEnglish ? 'Roadmap' : 'نقشه راه'}</Link>
              </Button>
              <ThemeToggle className="text-foreground hover:bg-muted" />
              <LanguageToggle />
              {user ? (
                <Button asChild size="sm" className="landing-header-cta">
                  <Link to={homeRoute}>{isEnglish ? 'My dashboard' : 'دشبورد من'}</Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="ghost" size="sm" className="text-foreground hover:bg-muted">
                    <Link to="/login">{isEnglish ? 'Sign in' : 'ورود'}</Link>
                  </Button>
                  <Button asChild size="sm" className="landing-header-cta">
                    <Link to="/signup">{isEnglish ? 'Sign up' : 'ثبت‌نام'}</Link>
                  </Button>
                </>
              )}
            </nav>
          </div>
        </header>

        <div className="landing-hero-inner mx-auto grid w-full max-w-7xl items-center gap-12 px-5 sm:px-8 md:grid-cols-[1.05fr_0.95fr] md:gap-8 lg:gap-16">
          <div className="landing-copy">
            <p className="landing-eyebrow">
              <span className="landing-eyebrow-dot" />
              {isEnglish ? 'A clear view of education in Afghanistan' : 'یک تصویر روشن از آموزش افغانستان'}
            </p>
            <h1 className="landing-title mt-5 font-bold">
              {isEnglish ? 'Every every school.' : 'از هر مکتب،'}
              <span className="landing-title-accent">{isEnglish ? 'To a clearer future.' : 'تا تصویری از آینده.'}</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg sm:leading-9">
              {isEnglish
                ? 'A single portal to collect and track education data across schools, districts, provinces, and the Ministry.'
                : 'یک پورتال برای گردآوری و پیگیری داده‌های آموزشی؛ از مکتب و ولسوالی تا ولایت و وزارت معارف.'}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="landing-primary-cta">
                <Link to={user ? homeRoute : '/login'}>
                  {isEnglish ? (user ? 'My dashboard' : 'Sign in to the portal') : (user ? 'دشبورد من' : 'ورود به پورتال')}
                  <ArrowLeft aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="ghost" size="lg" className="landing-secondary-cta">
                <Link to="/demo"><Play aria-hidden="true" />{isEnglish ? 'View demo' : 'حالت نمایشی'}</Link>
              </Button>
            </div>
            <div className="landing-note mt-7">
              <span className="landing-note-line" />
              <span>{isEnglish ? 'Reliable information for informed decisions' : 'اطلاعات دقیق، برای تصمیم‌گیری آگاهانه‌تر'}</span>
            </div>
          </div>

          <figure className="landing-visual">
            <img
              src={schoolCourtyard}
              alt={isEnglish ? 'Afghan school students gathered in a school courtyard' : 'تصویر بازآفرینی‌شده از شاگردان در صحن یک مکتب افغانستان'}
              width={1536}
              height={1024}
              fetchPriority="high"
              className="landing-hero-image"
            />
            <figcaption className="landing-visual-caption">
              <span className="landing-caption-icon"><Network aria-hidden="true" /></span>
              <span>
                <span className="block text-sm font-semibold">{isEnglish ? 'One connection across every level' : 'یک مسیر برای همه‌ی سطح‌ها'}</span>
                <span className="landing-caption-levels">
                  {educationLevels.map(({ icon: Icon, label }, index) => (
                    <span className="landing-caption-level" key={label}>
                      <Icon aria-hidden="true" />
                      {label}
                      {index < educationLevels.length - 1 && <span aria-hidden="true">·</span>}
                    </span>
                  ))}
                </span>
              </span>
            </figcaption>
            <span className="landing-visual-index" aria-hidden="true">{isEnglish ? 'Education · Afghanistan' : 'آموزش · افغانستان'}</span>
          </figure>
        </div>
      </section>

      <main>
        <section className="landing-impact-wrap mx-auto max-w-7xl px-5 sm:px-8" aria-labelledby="impact-title">
          <div className="landing-impact-card">
            <div className="landing-impact-heading">
              <span className="landing-impact-kicker">{isEnglish ? 'Education in Afghanistan at a glance' : 'معارف افغانستان در یک نگاه'}</span>
              <h2 id="impact-title" className="mt-2 text-xl font-bold sm:text-2xl">{isEnglish ? 'A future we build together' : 'آینده‌ای که با هم می‌سازیم'}</h2>
            </div>
            <dl className="landing-stats">
              {stats.map(({ icon: Icon, label, value, suffix, fractionDigits }, order) => (
                <div key={label} className="landing-stat">
                  <dt>
                    <Icon aria-hidden="true" />
                    <span>{label}</span>
                  </dt>
                  <AnimatedStatValue
                    value={value}
                    suffix={suffix}
                    fractionDigits={fractionDigits}
                    order={order}
                  />
                </div>
              ))}
            </dl>
            <p className="landing-impact-footnote">{isEnglish ? 'General estimates; not live portal data.' : 'آمار عمومی؛ نمایانگر داده‌های زنده پورتال نیست.'}</p>
          </div>
        </section>

        <section className="landing-story mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28" aria-labelledby="story-title">
          <div className="landing-story-heading">
            <div>
              <p className="landing-section-kicker">{isEnglish ? 'One connection, one future' : 'یک پیوند، یک آینده'}</p>
              <h2 id="story-title" className="mt-3 max-w-2xl text-3xl font-bold leading-relaxed sm:text-4xl">
                {isEnglish ? 'Every school shapes the future' : 'هر مکتب، بخشی از آینده'}
              </h2>
            </div>
            <p className="max-w-xl text-base leading-8 text-muted-foreground">
              {isEnglish
                ? 'Education information connects schools, districts, provinces, and the Ministry, supporting better decisions across Afghanistan.'
                : 'اطلاعات آموزشی از مکتب و ولسوالی تا ولایت و وزارت معارف؛ با هدف تصمیم‌گیری بهتر و پشتیبانی از آموزش در سراسر افغانستان.'}
            </p>
          </div>

          <div className="landing-feature-grid">
            {features.map(({ icon: Icon, eyebrow, title, description }) => (
              <article className="landing-feature-card" key={title}>
                <div className="flex items-center justify-between gap-4">
                  <span className="landing-feature-icon"><Icon aria-hidden="true" /></span>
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
              <p className="landing-demo-kicker text-sm font-semibold">{isEnglish ? 'Interactive demo' : 'حالت نمایشی'}</p>
              <h2 id="demo-title" className="landing-demo-title mt-2 text-2xl font-bold sm:text-3xl">{isEnglish ? 'Explore from your role’s perspective' : 'از نگاه نقش خود ببینید'}</h2>
              <p className="landing-demo-description mt-2 max-w-2xl text-sm leading-7">{isEnglish ? 'Try the portal from a school, district, provincial, or ministry perspective.' : 'مکتب، ولسوالی، ولایت یا وزارت معارف؛ تجربه‌ی هر سطح را در پورتال ببینید.'}</p>
            </div>
            <Button asChild size="lg" className="landing-demo-cta">
              <Link to="/demo">{isEnglish ? 'Start demo' : 'شروع نمایش'}<ArrowUpLeft aria-hidden="true" /></Link>
            </Button>
          </div>
        </section>

        {user && profile && (
          <section className="mx-auto max-w-7xl space-y-4 px-5 pb-12 sm:px-8" aria-label={isEnglish ? 'Account summary' : 'خلاصه حساب کاربری'}>
            {profile.status === 'pending' && (
              <Alert className="border-warning/30 bg-warning/10">
                <Clock className="h-4 w-4 text-warning" />
                <AlertDescription><strong>وضعیت حساب:</strong> {t('profileCompletion.awaitingApproval')}</AlertDescription>
              </Alert>
            )}
            <dl className="grid gap-4 rounded-2xl border bg-card p-5 text-sm shadow-elegant sm:grid-cols-3 sm:p-6">
              <div><dt className="text-muted-foreground">{isEnglish ? 'Your name' : 'نام شما'}</dt><dd className="font-medium">{profile.full_name || (isEnglish ? 'Not provided' : 'ثبت نشده')}</dd></div>
              <div><dt className="text-muted-foreground">{isEnglish ? 'Your role' : 'نقش شما'}</dt><dd className="font-medium">{typeof role === 'string' ? t(`roles.${role}`) : (isEnglish ? 'Unknown' : 'نامشخص')}</dd></div>
              <div><dt className="text-muted-foreground">{isEnglish ? 'School' : 'مکتب'}</dt><dd className="font-medium">{profile.school_name || (isEnglish ? 'Not provided' : 'ثبت نشده')}</dd></div>
            </dl>
          </section>
        )}
      </main>

      <footer className="landing-footer">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8">
          <Link to="/" className="landing-footer-brand"><School aria-hidden="true" />{isEnglish ? 'Afghanistan School Bridge' : 'پل آموزش افغانستان'}</Link>
          <p>{isEnglish ? 'School data portal · Afghanistan' : 'پورتال داده‌های مکاتب · افغانستان'}</p>
          <Link to="/help" className="landing-footer-link">{isEnglish ? 'Portal help' : 'راهنمای پورتال'}<ArrowUpLeft aria-hidden="true" /></Link>
        </div>
      </footer>
    </div>
  );
}
