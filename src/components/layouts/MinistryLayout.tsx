import { ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LocalizationContext';
import RoleLayout, { NavGroup } from './RoleLayout';
import {
  LayoutDashboard, Inbox, Bell, FileDown,
  School, Map, Users, TrendingUp, Download, Building2, MessageSquare,
} from 'lucide-react';
import { useLocalization } from '@/contexts/LocalizationContext';


interface Props {
  children: ReactNode;
  fullBleed?: boolean;
}

export default function MinistryLayout({ children, fullBleed = false }: Props) {
  const { t } = useTranslation();
  const { language } = useLocalization();
  const isEnglish = language === 'en';
  const openCommand = () => window.dispatchEvent(new Event('open-command-palette'));

  const groups: NavGroup[] = [
    {
      label: isEnglish ? 'My work' : 'کار من',
      items: [
        { href: '/ministry', icon: LayoutDashboard, label: t('navigation.dashboard') },
        { href: '/ministry/inbox', icon: Inbox, label: isEnglish ? 'Approval inbox' : 'صندوق تأیید' },
        { href: '/chat', icon: MessageSquare, label: isEnglish ? 'Chat' : 'گفتگو' },
      ],
    },
    {
      label: isEnglish ? 'Insights' : 'بینش‌ها',
      items: [
        { href: '/ministry/analytics', icon: TrendingUp, label: t('province.analytics') },
        { href: '/ministry/provinces', icon: Map, label: t('ministry.allProvinces') },
        { href: '/map', icon: Map, label: isEnglish ? 'Afghanistan map' : 'نقشه معارف' },
      ],
    },
    {
      label: isEnglish ? 'Management' : 'مدیریت',
      items: [
        { href: '/ministry/schools', icon: School, label: t('ministry.allSchools') },
        { href: '/ministry/users', icon: Users, label: t('ministry.userManagement') },
        { href: '/ministry/export', icon: Download, label: t('ministry.reportExport') },
        { href: '/ministry/announcements', icon: Bell, label: t('navigation.announcements') },
        { href: '/ministry/documents', icon: FileDown, label: t('navigation.documents') },
      ],
    },
  ];

  return (
    <>
      <RoleLayout
        homeHref="/ministry"
        navAriaLabel={isEnglish ? 'Ministry menu' : 'منوی وزارت'}
        brand={{
          icon: Building2,
          title: isEnglish ? 'Ministry of Education' : 'وزارت معارف',
          subtitle: t('roles.ministry_admin'),
        }}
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
