import { ReactNode, useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate, matchPath } from 'react-router-dom';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import NavigationBackButton from '@/components/NavigationBackButton';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useLocalization } from '@/contexts/LocalizationContext';
import { NotificationBell } from '@/components/NotificationBell';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { getRoleLabel } from '@/lib/verificationHierarchy';
import { ChevronDown, LogOut, Menu, X, Search, Command as CmdIcon, LucideIcon, LayoutDashboard, MessageSquare } from 'lucide-react';

export interface NavItem {
  href: string;
  icon: LucideIcon;
  label: string;
  badge?: number;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

interface RoleLayoutProps {
  children: ReactNode;
  brand: { icon: LucideIcon; title: string; subtitle: string };
  groups: NavGroup[];
  scopeChip?: ReactNode;
  homeHref: string;
  navAriaLabel: string;
  onOpenCommand?: () => void;
  desktopNavigation?: 'sidebar' | 'topbar';
  fullBleed?: boolean;
}

/**
 * Unified shell for all 5 roles. Grouped sidebar, breadcrumb-aware top bar,
 * scope chip, command palette trigger. RTL-first, mobile-aware.
 */
export default function RoleLayout({
  children, brand, groups, scopeChip, homeHref, navAriaLabel, onOpenCommand,
  desktopNavigation = 'sidebar', fullBleed = false,
}: RoleLayoutProps) {
  const { profile, signOut, isDemoMode, exitDemoMode } = useAuth();
  const { language, isRTL } = useLocalization();
  const isEnglish = language === 'en';
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  useEffect(() => setOpen(false), [location.pathname]);

  // Keyboard shortcut ⌘K / Ctrl+K opens command palette
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        onOpenCommand?.();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onOpenCommand]);

  const allItems = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const chatItem = allItems.find((item) => item.href === '/chat');
  const currentItem = [...allItems].sort((a, b) => b.href.length - a.href.length).find((i) =>
    i.href === location.pathname || matchPath({ path: i.href, end: false }, location.pathname)
  );
  const isItemActive = (item: NavItem) =>
    location.pathname === item.href
    || (item.href !== homeHref && location.pathname.startsWith(item.href + '/'));
  const activeGroup = groups.find((group) => group.items.some(isItemActive));
  const Brand = brand.icon;
  const dockItems = useMemo(() => {
    const home = allItems.find((item) => item.href === homeHref) ?? { href: homeHref, icon: LayoutDashboard, label: isEnglish ? 'Dashboard' : 'دشبورد' };
    const primary = allItems.find((item) => /\/(submit|inbox)$/.test(item.href));
    const insights = allItems.find((item) => /\/(academic-insights|analytics)$/.test(item.href))
      ?? allItems.find((item) => /\/(schools|districts)$/.test(item.href));
    const chat = allItems.find((item) => item.href === '/chat');
    return [home, primary, insights, chat].filter((item): item is NavItem => item !== undefined);
  }, [allItems, homeHref, isEnglish]);

  useEffect(() => {
    if (!open) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = oldOverflow; window.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div className="min-h-screen bg-background" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Top bar */}
      <header
        className={cn(
          'fixed top-0 right-0 left-0 h-16 bg-card border-b border-border z-40 flex items-center justify-between px-3 sm:px-6',
          desktopNavigation === 'sidebar' && 'md:right-64'
        )}
        role="banner"
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Button
            variant="ghost" size="icon"
            className="md:hidden h-10 w-10 shrink-0"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? (isEnglish ? 'Close menu' : 'بستن منو') : (isEnglish ? 'Open menu' : 'باز کردن منو')}
            aria-expanded={open}
            aria-controls="role-sidebar"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>

          {desktopNavigation === 'topbar' && (
            <Link
              to="/profile"
              aria-label={isEnglish ? `${brand.title} — View profile` : `${brand.title} — مشاهده پروفایل`}
              className="press hidden md:flex items-center gap-3 min-w-0 rounded-lg px-2 py-1 -mx-2 transition-colors duration-[130ms] ease-out hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Brand className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0 text-right">
                <p className="font-heading font-bold text-sm leading-tight truncate">{brand.title}</p>
                <p className="text-[11px] text-muted-foreground truncate">{profile?.full_name || brand.subtitle}</p>
              </div>
            </Link>
          )}

          {location.pathname !== homeHref && (
            <div className="md:hidden">
              <NavigationBackButton fallback={homeHref} />
            </div>
          )}

          <div className="min-w-0 flex items-center gap-2 md:hidden">
            <h1 className="font-heading font-semibold text-sm sm:text-base truncate">
              {currentItem?.label ?? (isEnglish ? 'Dashboard' : 'داشبورد')}
            </h1>
            {scopeChip && <div className="hidden md:flex">{scopeChip}</div>}
          </div>
        </div>

        {desktopNavigation === 'topbar' && (
          <nav className="hidden md:flex items-center gap-1 mx-6" role="navigation" aria-label={navAriaLabel}>
            {groups.map((group, index) => {
              const groupActive = activeGroup?.label === group.label;
              const topbarItems = group.items.filter((item) => item.href !== '/chat');
              if (topbarItems.length === 0) return null;
              return (
                <div key={group.label} className="contents">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        className={cn(
                          'h-10 gap-2 rounded-lg px-3 text-sm',
                          groupActive
                            ? 'bg-primary/10 text-primary font-semibold'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                        aria-label={isEnglish ? `Open ${group.label} menu` : `باز کردن منوی ${group.label}`}
                      >
                        {group.label}
                        <ChevronDown className="h-3.5 w-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" sideOffset={8} className="min-w-56 rounded-xl p-2">
                      <DropdownMenuLabel className="px-2 pb-2 text-xs font-medium text-muted-foreground">
                        {group.label}
                      </DropdownMenuLabel>
                      {topbarItems.map((item) => {
                        const active = isItemActive(item);
                        return (
                          <DropdownMenuItem key={item.href} asChild>
                            <Link
                              to={item.href}
                              aria-current={active ? 'page' : undefined}
                              className={cn(
                                'flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm',
                                active && 'bg-primary/10 text-primary font-semibold'
                              )}
                            >
                              <item.icon className="h-4 w-4 shrink-0" />
                              <span>{item.label}</span>
                            </Link>
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  {index === 0 && chatItem && (
                    <Button
                      variant="ghost"
                      asChild
                      className={cn(
                        'h-10 gap-2 rounded-lg px-3 text-sm',
                        isItemActive(chatItem)
                          ? 'bg-primary/10 text-primary font-semibold'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <Link to={chatItem.href} aria-current={isItemActive(chatItem) ? 'page' : undefined}>
                        <MessageSquare className="h-4 w-4" />
                        {chatItem.label}
                      </Link>
                    </Button>
                  )}
                </div>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <LanguageToggle className="h-9" />
          {onOpenCommand && (
            <>
              <Button
                variant="outline" size="sm"
                onClick={onOpenCommand}
                className="hidden md:flex h-8 gap-2 text-xs text-muted-foreground"
                aria-label={isEnglish ? 'Quick search' : 'جستجو سریع'}
              >
                <Search className="h-3.5 w-3.5" />
                <span>جستجو…</span>
                <kbd className="ms-2 hidden lg:inline-flex items-center gap-0.5 rounded border bg-muted px-1.5 text-[10px] font-mono">
                  <CmdIcon className="h-2.5 w-2.5" />K
                </kbd>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={onOpenCommand}
                className="flex md:hidden h-9 w-9 text-muted-foreground"
                aria-label={isEnglish ? 'Quick search' : 'جستجو سریع'}
              >
                <Search className="h-4 w-4" />
              </Button>
            </>
          )}
          <NotificationBell
            className={cn(
              'h-9 w-9 text-muted-foreground',
              desktopNavigation === 'topbar' && 'md:hidden'
            )}
            align="end"
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setConfirmSignOut(true)}
            className={cn(
              'h-10 w-10 text-muted-foreground',
              desktopNavigation === 'topbar' && 'md:hidden'
            )}
            aria-label={isEnglish ? 'Sign out' : 'خروج از سیستم'}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Mobile overlay */}
      {open && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-foreground/30"
          onClick={() => setOpen(false)}
          role="presentation"
        />
      )}

      {/* Sidebar */}
      <aside
        id="role-sidebar"
        className={cn(
          'fixed top-0 right-0 h-full w-64 bg-sidebar-background border-l border-sidebar-border z-50',
          desktopNavigation === 'sidebar'
            ? 'md:visible md:translate-x-0'
            : 'md:hidden',
          open ? 'visible translate-x-0' : 'invisible translate-x-full'
        )}
      >
        <div className="flex flex-col h-full">
          {/* Brand */}
          <div className="h-16 flex items-center gap-2 px-3 border-b border-border">
            <button
              type="button"
              onClick={() => { setOpen(false); navigate('/profile'); }}
              aria-label={isEnglish ? `${brand.title} — View profile` : `${brand.title} — مشاهده پروفایل`}
              className="press flex flex-1 items-center gap-3 min-w-0 rounded-lg px-1 py-1 text-right transition-colors duration-[130ms] ease-out hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Brand className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="font-heading font-bold text-sm leading-tight truncate">{brand.title}</p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {profile?.full_name ? `${profile.full_name}${profile.role ? ` (${getRoleLabel(profile.role)})` : ''}` : brand.subtitle}
                </p>
              </div>
            </button>
            <Button variant="ghost" size="icon-sm" className="md:hidden shrink-0" aria-label={isEnglish ? 'Close menu' : 'بستن منو'} onClick={() => setOpen(false)}><X /></Button>
          </div>
          {/* Grouped nav */}
          <nav
            className="flex-1 px-3 py-4 space-y-6 overflow-y-auto"
            role="navigation"
            aria-label={navAriaLabel}
          >
            {groups.map((group) => (
              <div key={group.label}>
                <div className="px-3 mb-2 text-xs font-medium text-muted-foreground">
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = location.pathname === item.href
                      || (item.href !== homeHref && location.pathname.startsWith(item.href + '/'));
                    return (
                      <Link
                        key={item.href} to={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'group flex min-h-11 items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                          active
                            ? 'bg-primary/10 text-primary font-semibold border-s-2 border-primary'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        )}
                      >
                        <item.icon className={cn('h-4 w-4 shrink-0', active ? '' : 'text-muted-foreground group-hover:text-foreground')} />
                        <span className="truncate flex-1">{item.label}</span>
                        {item.badge != null && item.badge > 0 && (
                          <span className={cn(
                            'text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center',
                            'bg-primary/10 text-primary'
                          )}>
                            {item.badge > 99 ? '99+' : item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
              <span className="text-sm text-muted-foreground">{isEnglish ? 'Appearance' : 'حالت تاریک'}</span>
              <ThemeToggle className="h-9 w-9 text-muted-foreground" />
            </div>
            <p className="pt-2 pb-1 text-[10px] text-muted-foreground text-center">
              {isEnglish ? 'Afghanistan School Bridge' : 'پل آموزش افغانستان'}
            </p>
          </nav>
        </div>
      </aside>

      <Dialog open={confirmSignOut} onOpenChange={setConfirmSignOut}>
        <DialogContent dir={isRTL ? 'rtl' : 'ltr'} className="max-w-md gap-6 rounded-xl p-6">
          <DialogHeader className="space-y-3 pt-1 text-right sm:text-right">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                <LogOut className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
            <DialogDescription>
              {isEnglish ? 'Your session will end and you will return to the sign-in page.' : 'نشست شما پایان می‌یابد و به صفحه ورود برمی‌گردید.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => setConfirmSignOut(false)}>{isEnglish ? 'Cancel' : 'انصراف'}</Button>
            <Button
              variant="destructive"
              onClick={async () => {
                setConfirmSignOut(false);
                void signOut();
                navigate('/login', { replace: true });
              }}
            >
              <LogOut className="ms-2 h-4 w-4" aria-hidden="true" />
              {isEnglish ? 'Sign out' : 'خروج از حساب'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Main */}
      <main
        className={cn(
          'role-content pt-16 min-h-screen',
          desktopNavigation === 'sidebar' && 'md:mr-64'
        )}
        role="main"
      >
        {isDemoMode && (
          <div className="bg-warning/10 border-b border-warning/30 px-4 py-2 flex items-center justify-between text-xs">
            <span className="text-warning font-medium">{isEnglish ? 'Demo mode — changes are not saved' : '⚡ حالت نمایشی — تغییرات ذخیره نمی‌شود'}</span>
            <Button variant="ghost" size="sm" onClick={() => { exitDemoMode(); navigate('/'); }} className="text-warning hover:text-warning h-6 text-xs px-2">
              {isEnglish ? 'Exit' : 'خروج'}
            </Button>
          </div>
        )}
        <div
          key={location.pathname}
          className={cn(
            'page-enter',
            fullBleed
              ? 'h-[calc(100vh-4rem)]'
              : 'p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto'
          )}
        >
          <ErrorBoundary>{children}</ErrorBoundary>
        </div>
      </main>
      <nav aria-label={isEnglish ? 'Quick navigation' : 'دسترسی سریع'} className="mobile-dock fixed bottom-0 inset-x-0 z-30 flex items-stretch justify-around gap-1 border-t border-border bg-card px-2 pt-2 md:hidden">
        {dockItems.map((item) => {
          const active = location.pathname === item.href || (item.href !== homeHref && location.pathname.startsWith(item.href + '/'));
          return <Button key={item.href} asChild variant="ghost" className={cn('h-14 min-w-0 flex-1 flex-col gap-1 px-1 text-[11px]', active ? 'bg-primary/10 text-primary' : 'text-muted-foreground')}>
            <Link to={item.href} title={item.label} aria-label={item.label} aria-current={active ? 'page' : undefined}><span className="relative"><item.icon className="h-5 w-5" />{item.badge != null && item.badge > 0 && <span className="absolute -top-2 -end-3 rounded-full bg-primary px-1 text-[9px] leading-4 text-primary-foreground">{item.badge > 99 ? '99+' : item.badge}</span>}</span><span className="max-w-full truncate">{item.href === homeHref ? (isEnglish ? 'Dashboard' : 'دشبورد') : item.href === '/chat' ? (isEnglish ? 'Chat' : 'گفتگو') : item.href.endsWith('/submit') ? (isEnglish ? 'Submit' : 'ارسال') : item.href.endsWith('/inbox') ? (isEnglish ? 'Inbox' : 'صندوق') : /\/(schools|districts)$/.test(item.href) ? (isEnglish ? 'Manage' : 'مدیریت') : (isEnglish ? 'Insights' : 'بینش‌ها')}</span></Link>
          </Button>;
        })}
        <Button variant="ghost" className="h-14 min-w-0 flex-1 flex-col gap-1 px-1 text-[11px] text-muted-foreground" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="role-sidebar"><Menu className="h-5 w-5" /><span>{isEnglish ? 'More' : 'بیشتر'}</span></Button>
      </nav>
    </div>
  );
}
