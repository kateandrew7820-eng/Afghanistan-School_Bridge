import { ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LocalizationContext';
import RoleLayout, { NavGroup } from './RoleLayout';
import { ScopeChip } from '@/components/ScopeChip';
import {
  LayoutDashboard, Send, MessageSquare,
  Bell, FileDown, Calendar, School, Users, UserCheck, MapPin,
} from 'lucide-react';
import { ChartBar } from 'lucide-react';
import { useLocalization } from '@/contexts/LocalizationContext';



interface SchoolLayoutProps {
  children: ReactNode;
  fullBleed?: boolean;
}

export default function SchoolLayout({ children, fullBleed = false }: SchoolLayoutProps) {
  const { t } = useTranslation();
  const { language } = useLocalization();
  const isEnglish = language === 'en';
  const { profile } = useAuth();
  const openCommand = () => window.dispatchEvent(new Event('open-command-palette'));

  const groups: NavGroup[] = [
    {
      label: isEnglish ? 'My work' : 'کار من',
      items: [
        { href: '/school', icon: LayoutDashboard, label: t('navigation.dashboard') },
        { href: '/school/submit', icon: Send, label: isEnglish ? 'Submit information' : 'ارسال اطلاعات' },
        { href: '/school/students', icon: Users, label: isEnglish ? 'Students' : 'شاگردان' },
        { href: '/school/profile-reviews', icon: UserCheck, label: isEnglish ? 'User approvals' : 'تأیید کاربران' },
        { href: '/chat', icon: MessageSquare, label: isEnglish ? 'Chat' : 'گفتگو' },
      ],
    },
    {
      label: isEnglish ? 'Insights' : 'بینش‌ها',
      items: [
        { href: '/school/academic-insights', icon: ChartBar, label: isEnglish ? 'Academic insights' : 'بینش‌های تحصیلی' },
        { href: '/map', icon: MapPin, label: isEnglish ? 'School location' : 'موقعیت مکتب' },
      ],
    },
    {
      label: isEnglish ? 'Resources' : 'منابع',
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
        navAriaLabel={isEnglish ? 'School menu' : 'منوی مکتب'}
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
