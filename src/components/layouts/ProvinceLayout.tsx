import { ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LocalizationContext';
import RoleLayout, { NavGroup } from './RoleLayout';
import { ScopeChip } from '@/components/ScopeChip';
import {
  LayoutDashboard, Inbox, Bell, FileDown, Calendar, MessageSquare,
  MapPin, TrendingUp, Building2, UserCheck,
} from 'lucide-react';


interface Props {
  children: ReactNode;
  fullBleed?: boolean;
}

export default function ProvinceLayout({ children, fullBleed = false }: Props) {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const openCommand = () => window.dispatchEvent(new Event('open-command-palette'));

  const groups: NavGroup[] = [
    {
      label: 'کار من',
      items: [
        { href: '/province', icon: LayoutDashboard, label: t('navigation.dashboard') },
        { href: '/province/inbox', icon: Inbox, label: 'صندوق تأیید' },
        { href: '/province/profile-reviews', icon: UserCheck, label: 'تأیید کاربران' },
        { href: '/chat', icon: MessageSquare, label: 'گفتگو' },
      ],
    },
    {
      label: 'داده‌ها',
      items: [
        { href: '/province/districts', icon: MapPin, label: t('province.districtOverview') },
        { href: '/province/schools', icon: Building2, label: 'مکاتب ولایت' },
        { href: '/province/analytics', icon: TrendingUp, label: t('province.analytics') },
      ],
    },
    {
      label: 'منابع',
      items: [
        { href: '/province/announcements', icon: Bell, label: t('navigation.announcements') },
        { href: '/province/documents', icon: FileDown, label: t('navigation.documents') },
        { href: '/province/deadlines', icon: Calendar, label: t('navigation.deadlines') },
      ],
    },
  ];

  return (
    <>
      <RoleLayout
        homeHref="/province"
        navAriaLabel="منوی ولایت"
        brand={{
          icon: MapPin,
          title: profile?.province || t('navigation.provinceName'),
          subtitle: t('roles.province_admin'),
        }}
        scopeChip={<ScopeChip levels={[profile?.province]} />}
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
