import { ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LocalizationContext';
import RoleLayout, { NavGroup } from './RoleLayout';
import { ScopeChip } from '@/components/ScopeChip';
import {
  LayoutDashboard, Bell, FileDown, Calendar, MessageSquare,
  School, Inbox, MapPin, UserCheck,
} from 'lucide-react';


interface Props {
  children: ReactNode;
  fullBleed?: boolean;
}

export default function DistrictLayout({ children, fullBleed = false }: Props) {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const openCommand = () => window.dispatchEvent(new Event('open-command-palette'));

  const groups: NavGroup[] = [
    {
      label: 'کار من',
      items: [
        { href: '/district', icon: LayoutDashboard, label: t('navigation.dashboard') },
        { href: '/district/inbox', icon: Inbox, label: 'صندوق تأیید' },
        { href: '/district/profile-reviews', icon: UserCheck, label: 'تأیید کاربران' },
        { href: '/chat', icon: MessageSquare, label: 'گفتگو' },
      ],
    },
    {
      label: 'داده‌ها',
      items: [
        { href: '/district/schools', icon: School, label: t('district.schoolsManagement') },
      ],
    },
    {
      label: 'منابع',
      items: [
        { href: '/district/announcements', icon: Bell, label: t('navigation.announcements') },
        { href: '/district/documents', icon: FileDown, label: t('navigation.documents') },
        { href: '/district/deadlines', icon: Calendar, label: t('navigation.deadlines') },
      ],
    },
  ];

  return (
    <>
      <RoleLayout
        homeHref="/district"
        navAriaLabel="منوی ولسوالی"
        brand={{
          icon: MapPin,
          title: profile?.district || t('navigation.districtName'),
          subtitle: t('roles.district_admin'),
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
