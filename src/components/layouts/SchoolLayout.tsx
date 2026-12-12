import { ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LocalizationContext';
import RoleLayout, { NavGroup } from './RoleLayout';
import { ScopeChip } from '@/components/ScopeChip';
import {
  LayoutDashboard, Send, MessageSquare,
  Bell, FileDown, Calendar, School, Users, UserCheck,
} from 'lucide-react';
import { ChartBar } from 'lucide-react';



interface SchoolLayoutProps {
  children: ReactNode;
  fullBleed?: boolean;
}

export default function SchoolLayout({ children, fullBleed = false }: SchoolLayoutProps) {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const openCommand = () => window.dispatchEvent(new Event('open-command-palette'));

  const groups: NavGroup[] = [
    {
      label: 'کار من',
      items: [
        { href: '/school', icon: LayoutDashboard, label: t('navigation.dashboard') },
        { href: '/school/submit', icon: Send, label: 'ارسال اطلاعات' },
        { href: '/school/students', icon: Users, label: 'شاگردان' },
        { href: '/school/profile-reviews', icon: UserCheck, label: 'تأیید کاربران' },
        { href: '/chat', icon: MessageSquare, label: 'گفتگو' },
      ],
    },
    {
      label: 'بینش‌ها',
      items: [
        { href: '/school/academic-insights', icon: ChartBar, label: 'بینش‌های تحصیلی' },
      ],
    },
    {
      label: 'منابع',
      items: [
        { href: '/school/announcements', icon: Bell, label: t('navigation.announcements') },
        { href: '/school/documents', icon: FileDown, label: t('navigation.documents') },
        { href: '/school/deadlines', icon: Calendar, label: t('navigation.deadlines') },
      ],
    },
  ];

  return (
    <>
      <RoleLayout
        homeHref="/school"
        navAriaLabel="منوی مکتب"
        brand={{
          icon: School,
          title: profile?.schools?.name || profile?.school_name || t('navigation.schoolName'),
          subtitle: t('roles.school'),
        }}
        scopeChip={<ScopeChip levels={[profile?.province, profile?.district]} />}
        groups={groups}
        onOpenCommand={openCommand}
        desktopNavigation="topbar"
        fullBleed={fullBleed}
      >
        {children}
      </RoleLayout>
    </>
  );
}
