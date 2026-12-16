import { ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LocalizationContext';
import RoleLayout, { NavGroup } from './RoleLayout';
import { ScopeChip } from '@/components/ScopeChip';
import {
  LayoutDashboard, Inbox, Bell, FileDown, Calendar, MessageSquare,
  MapPin, Map, TrendingUp, Building2, UserCheck,
} from 'lucide-react';
import { useLocalization } from '@/contexts/LocalizationContext';


interface Props {
  children: ReactNode;
  fullBleed?: boolean;
}

export default function ProvinceLayout({ children, fullBleed = false }: Props) {
  const { t } = useTranslation();
  const { language } = useLocalization();
  const isEnglish = language === 'en';
  const { profile } = useAuth();
  const openCommand = () => window.dispatchEvent(new Event('open-command-palette'));

  const groups: NavGroup[] = [
    {
      label: isEnglish ? 'My work' : 'کار من',
      items: [
        { href: '/province', icon: LayoutDashboard, label: t('navigation.dashboard') },
        { href: '/province/inbox', icon: Inbox, label: isEnglish ? 'Approval inbox' : 'صندوق تأیید' },
        { href: '/province/profile-reviews', icon: UserCheck, label: isEnglish ? 'User approvals' : 'تأیید کاربران' },
        { href: '/chat', icon: MessageSquare, label: isEnglish ? 'Chat' : 'گفتگو' },
      ],
    },
    {
      label: isEnglish ? 'Data' : 'داده‌ها',
      items: [
        { href: '/map', icon: Map, label: isEnglish ? 'Education map' : 'نقشه معارف' },
        { href: '/province/districts', icon: MapPin, label: t('province.districtOverview') },
        { href: '/province/schools', icon: Building2, label: isEnglish ? 'Provincial schools' : 'مکاتب ولایت' },
        { href: '/province/analytics', icon: TrendingUp, label: t('province.analytics') },
      ],
    },
    {
      label: isEnglish ? 'Resources' : 'منابع',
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
        navAriaLabel={isEnglish ? 'Provincial menu' : 'منوی ولایت'}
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
