import { ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LocalizationContext';
import RoleLayout, { NavGroup } from './RoleLayout';
import {
  LayoutDashboard, Inbox, Bell, FileDown,
  School, Map, Users, TrendingUp, Download, Building2, MessageSquare, UserCheck,
} from 'lucide-react';


interface Props {
  children: ReactNode;
  fullBleed?: boolean;
}

export default function MinistryLayout({ children, fullBleed = false }: Props) {
  const { t } = useTranslation();
  const openCommand = () => window.dispatchEvent(new Event('open-command-palette'));

  const groups: NavGroup[] = [
    {
      label: 'کار من',
      items: [
        { href: '/ministry', icon: LayoutDashboard, label: t('navigation.dashboard') },
        { href: '/ministry/inbox', icon: Inbox, label: 'صندوق تأیید' },
        { href: '/ministry/profile-reviews', icon: UserCheck, label: 'تأیید کاربران' },
        { href: '/chat', icon: MessageSquare, label: 'گفتگو' },
      ],
    },
    {
      label: 'بینش‌ها',
      items: [
        { href: '/ministry/analytics', icon: TrendingUp, label: t('province.analytics') },
        { href: '/ministry/provinces', icon: Map, label: t('ministry.allProvinces') },
        { href: '/ministry/regions', icon: Map, label: 'ولسوالی‌ها' },
        { href: '/ministry/export', icon: Download, label: t('ministry.reportExport') },
      ],
    },
    {
      label: 'مدیریت',
      items: [
        { href: '/ministry/schools', icon: School, label: t('ministry.allSchools') },
        { href: '/ministry/users', icon: Users, label: t('ministry.userManagement') },
        { href: '/ministry/announcements', icon: Bell, label: t('navigation.announcements') },
        { href: '/ministry/documents', icon: FileDown, label: t('navigation.documents') },
      ],
    },
  ];

  return (
    <>
      <RoleLayout
        homeHref="/ministry"
        navAriaLabel="منوی وزارت"
        brand={{
          icon: Building2,
          title: 'وزارت معارف',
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
