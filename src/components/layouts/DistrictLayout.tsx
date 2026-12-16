import { ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LocalizationContext';
import RoleLayout, { NavGroup } from './RoleLayout';
import { ScopeChip } from '@/components/ScopeChip';
import {
  LayoutDashboard, Bell, FileDown, Calendar, MessageSquare,
  School, Inbox, MapPin, Map, UserCheck,
} from 'lucide-react';
import { useLocalization } from '@/contexts/LocalizationContext';


interface Props {
  children: ReactNode;
  fullBleed?: boolean;
}

export default function DistrictLayout({ children, fullBleed = false }: Props) {
  const { t } = useTranslation();
  const { language } = useLocalization();
  const isEnglish = language === 'en';
  const { profile } = useAuth();
  const openCommand = () => window.dispatchEvent(new Event('open-command-palette'));

  const groups: NavGroup[] = [
    {
      label: isEnglish ? 'My work' : 'کار من',
      items: [
        { href: '/district', icon: LayoutDashboard, label: t('navigation.dashboard') },
        { href: '/district/inbox', icon: Inbox, label: isEnglish ? 'Approval inbox' : 'صندوق تأیید' },
        { href: '/district/profile-reviews', icon: UserCheck, label: isEnglish ? 'User approvals' : 'تأیید کاربران' },
        { href: '/chat', icon: MessageSquare, label: isEnglish ? 'Chat' : 'گفتگو' },
      ],
    },
    {
      label: isEnglish ? 'Data' : 'داده‌ها',
      items: [
        { href: '/map', icon: Map, label: isEnglish ? 'Education map' : 'نقشه معارف' },
        { href: '/district/schools', icon: School, label: t('district.schoolsManagement') },
      ],
    },
    {
      label: isEnglish ? 'Resources' : 'منابع',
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
        navAriaLabel={isEnglish ? 'District menu' : 'منوی ولسوالی'}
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
