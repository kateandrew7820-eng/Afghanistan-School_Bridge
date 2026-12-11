import { useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { untypedRpc } from '@/lib/untypedRpc';
import { sanitizeError } from '@/lib/sanitizeError';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ChevronLeft,
  GraduationCap,
  Map,
  School,
  Search,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProvinceRow {
  id: string;
  name: string;
}

interface DistrictRow {
  id: string;
  name: string;
  province_id: string;
}

interface SchoolRow {
  id: string;
  name: string;
  code: string | null;
  province: string | null;
  district: string | null;
  is_active: boolean | null;
  contact_email?: string | null;
  contact_phone?: string | null;
}

interface DistrictInfo extends DistrictRow {
  schools: SchoolRow[];
}

interface ProvinceInfo extends ProvinceRow {
  districts: DistrictInfo[];
  districtCount: number;
  schoolCount: number;
}

interface RpcProvince {
  id: string;
  name: string;
  districts: Array<DistrictRow & { schools: SchoolRow[] }>;
  unassignedSchools: SchoolRow[];
}

interface SchoolDetails {
  statistics: {
    academic_year: string | null;
    total_students: number | null;
    male_students: number | null;
    female_students: number | null;
    total_teachers: number | null;
    attendance_rate: number | null;
  } | null;
  approvedStudents: number;
  pendingStudents: number;
  assessmentCount: number;
}

const FALLBACK_PROVINCES: ProvinceRow[] = [
  'کابل', 'هرات', 'بلخ', 'قندهار', 'ننگرهار', 'بدخشان', 'غزنی', 'پکتیا',
  'بامیان', 'فاریاب', 'جوزجان', 'کندز', 'تخار', 'بغلان', 'سمنگان', 'سرپل',
  'دایکندی', 'غور', 'نورستان', 'بادغیس', 'هلمند', 'زابل', 'ارزگان', 'فراه',
  'نیمروز', 'پکتیکا', 'خوست', 'لغمان', 'کاپیسا', 'پروان', 'وردک', 'لوگر',
  'پنجشیر', 'کنر',
].map((name) => ({ id: `fallback-${name}`, name }));

export default function MinistryProvinces() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const selectedProvinceId = searchParams.get('province');
  const selectedDistrictId = searchParams.get('district');
  const selectedSchoolId = searchParams.get('school');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['ministry-province-hierarchy'],
    queryFn: loadProvinceHierarchy,
    staleTime: 5 * 60_000,
  });

  const provinces = useMemo(() => data ?? [], [data]);
  const selectedProvince = provinces.find((province) => province.id === selectedProvinceId);
  const selectedDistrict = selectedProvince?.districts.find((district) => district.id === selectedDistrictId);
  const selectedSchool = selectedDistrict?.schools.find((school) => school.id === selectedSchoolId);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredProvinces = useMemo(() => {
    if (!normalizedSearch) return provinces;
    return provinces.filter((province) =>
      province.name.toLowerCase().includes(normalizedSearch)
      || province.districts.some((district) =>
        district.name.toLowerCase().includes(normalizedSearch)
        || district.schools.some((school) =>
          school.name.toLowerCase().includes(normalizedSearch)
          || school.code?.toLowerCase().includes(normalizedSearch)
        )
      )
    );
  }, [normalizedSearch, provinces]);

  const openProvince = (provinceId: string) => {
    setSearchParams({ province: provinceId });
  };

  const openDistrict = (districtId: string) => {
    if (!selectedProvince) return;
    setSearchParams({ province: selectedProvince.id, district: districtId });
  };

  const openSchool = (schoolId: string) => {
    if (!selectedProvince || !selectedDistrict) return;
    setSearchParams({
      province: selectedProvince.id,
      district: selectedDistrict.id,
      school: schoolId,
    });
  };

  const backToProvinces = () => setSearchParams({});
  const backToProvince = () => {
    if (selectedProvince) setSearchParams({ province: selectedProvince.id });
  };
  const backToDistrict = () => {
    if (selectedProvince && selectedDistrict) {
      setSearchParams({ province: selectedProvince.id, district: selectedDistrict.id });
    }
  };

  if (selectedSchool && selectedProvince && selectedDistrict) {
    return (
      <SchoolDetailPage
        school={selectedSchool}
        province={selectedProvince}
        district={selectedDistrict}
        onBackToDistrict={backToDistrict}
        onBackToProvince={backToProvince}
        onBackToProvinces={backToProvinces}
      />
    );
  }

  if (selectedDistrict && selectedProvince) {
    return (
      <DistrictPage
        province={selectedProvince}
        district={selectedDistrict}
        onOpenSchool={openSchool}
        onBackToProvince={backToProvince}
        onBackToProvinces={backToProvinces}
      />
    );
  }

  if (selectedProvince) {
    return (
      <ProvincePage
        province={selectedProvince}
        onOpenDistrict={openDistrict}
        onBackToProvinces={backToProvinces}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Map className="h-6 w-6" />
            ولایات
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            انتخاب ولایت برای مشاهده ولسوالی‌ها و مکاتب
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="جستجوی ولایت، ولسوالی یا مکتب..."
            className="pr-10"
          />
        </div>
      </div>

      {isLoading ? (
        <ProvinceGridSkeleton />
      ) : isError ? (
        <Card className="border-destructive/30">
          <CardContent className="p-6 text-sm text-destructive">
            معلومات ولایات بارگیری نشد. صفحه را تازه کنید و دوباره تلاش کنید.
          </CardContent>
        </Card>
      ) : filteredProvinces.length === 0 ? (
        <EmptyResult />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProvinces.map((province, index) => (
            <button
              key={province.id}
              type="button"
              onClick={() => openProvince(province.id)}
              className="group relative overflow-hidden rounded-2xl border bg-card p-5 text-right shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="absolute -left-8 -top-8 h-24 w-24 rounded-full bg-primary/[0.04] transition-transform group-hover:scale-125" />
              <div className="relative flex items-start justify-between gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Map className="h-5 w-5" />
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full border text-muted-foreground transition-colors group-hover:border-primary/30 group-hover:text-primary">
                  <ChevronLeft className="h-4 w-4" />
                </span>
              </div>
              <div className="relative mt-5">
                <p className="text-lg font-semibold">{province.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">ولایت شماره {toPersianNumber(index + 1)}</p>
              </div>
              <div className="relative mt-5 flex items-center gap-2">
                <MetricPill icon={<School className="h-3.5 w-3.5" />} label={`${toPersianNumber(province.schoolCount)} مکتب`} />
                <MetricPill icon={<Map className="h-3.5 w-3.5" />} label={`${toPersianNumber(province.districtCount)} ولسوالی`} />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ProvincePage({
  province,
  onOpenDistrict,
  onBackToProvinces,
}: {
  province: ProvinceInfo;
  onOpenDistrict: (districtId: string) => void;
  onBackToProvinces: () => void;
}) {
  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="ولایت"
        title={province.name}
        description={`${toPersianNumber(province.districtCount)} ولسوالی و ${toPersianNumber(province.schoolCount)} مکتب`}
        onBack={onBackToProvinces}
        backLabel="بازگشت به ولایات"
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <SummaryCard label="ولسوالی‌ها" value={province.districtCount} icon={<Map />} />
        <SummaryCard label="مکاتب" value={province.schoolCount} icon={<School />} />
      </div>

      {province.districts.length === 0 ? (
        <EmptyResult message="برای این ولایت ولسوالی ثبت نشده است." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {province.districts.map((district) => (
            <button
              key={district.id}
              type="button"
              onClick={() => onOpenDistrict(district.id)}
              className="group rounded-2xl border bg-card p-5 text-right shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Map className="h-5 w-5" />
                </span>
                <ChevronLeft className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-x-1" />
              </div>
              <p className="mt-5 text-base font-semibold">{district.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {toPersianNumber(district.schools.length)} مکتب
              </p>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.min(100, district.schools.length * 8)}%` }}
                />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function DistrictPage({
  province,
  district,
  onOpenSchool,
  onBackToProvince,
  onBackToProvinces,
}: {
  province: ProvinceInfo;
  district: DistrictInfo;
  onOpenSchool: (schoolId: string) => void;
  onBackToProvince: () => void;
  onBackToProvinces: () => void;
}) {
  const [schoolSearch, setSchoolSearch] = useState('');
  const normalizedSearch = schoolSearch.trim().toLowerCase();
  const schools = district.schools.filter((school) =>
    school.name.toLowerCase().includes(normalizedSearch)
    || school.code?.toLowerCase().includes(normalizedSearch)
  );

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow={province.name}
        title={district.name}
        description={`${toPersianNumber(district.schools.length)} مکتب در این ولسوالی`}
        onBack={onBackToProvince}
        backLabel={`بازگشت به ${province.name}`}
        onBackToRoot={onBackToProvinces}
      />

      <div className="relative max-w-md">
        <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={schoolSearch}
          onChange={(event) => setSchoolSearch(event.target.value)}
          placeholder="جستجوی مکتب..."
          className="pr-10"
        />
      </div>

      {schools.length === 0 ? (
        <EmptyResult message="مکتبی برای این جستجو پیدا نشد." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {schools.map((school) => (
            <button
              key={school.id}
              type="button"
              onClick={() => onOpenSchool(school.id)}
              className="group rounded-2xl border bg-card p-5 text-right shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <School className="h-5 w-5" />
                </span>
                <Badge variant={school.is_active ? 'default' : 'secondary'}>
                  {school.is_active ? 'تأیید شده' : 'در انتظار تأیید'}
                </Badge>
              </div>
              <p className="mt-5 truncate text-base font-semibold">{school.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {school.code ? `کد ${school.code}` : 'بدون کد مکتب'}
              </p>
              <div className="mt-5 flex items-center justify-between text-xs text-primary">
                <span>مشاهده معلومات و آمار</span>
                <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SchoolDetailPage({
  school,
  province,
  district,
  onBackToDistrict,
  onBackToProvince,
  onBackToProvinces,
}: {
  school: SchoolRow;
  province: ProvinceInfo;
  district: DistrictInfo;
  onBackToDistrict: () => void;
  onBackToProvince: () => void;
  onBackToProvinces: () => void;
}) {
  const details = useQuery({
    queryKey: ['ministry-school-details', school.id],
    queryFn: () => loadSchoolDetails(school.id),
    staleTime: 5 * 60_000,
  });

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow={`${province.name} · ${district.name}`}
        title={school.name}
        description={school.code ? `کد مکتب ${school.code}` : 'معلومات و آمار مکتب'}
        onBack={onBackToDistrict}
        backLabel={`بازگشت به ${district.name}`}
        onBackToRoot={onBackToProvinces}
        extraBack={{
          label: `بازگشت به ${province.name}`,
          action: onBackToProvince,
        }}
      />

      <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-primary/[0.06] to-card">
        <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <School className="h-7 w-7" />
            </span>
            <div>
              <p className="text-lg font-semibold">{school.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {province.name} · {district.name}
              </p>
            </div>
          </div>
          <Badge variant={school.is_active ? 'default' : 'secondary'} className="w-fit">
            {school.is_active ? 'مکتب تأیید شده' : 'منتظر تأیید ولایت'}
          </Badge>
        </CardContent>
      </Card>

      {details.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-32 rounded-xl" />)}
        </div>
      ) : details.isError ? (
        <Card className="border-destructive/30">
          <CardContent className="p-6 text-sm text-destructive">
            {sanitizeError(details.error)}
          </CardContent>
        </Card>
      ) : (
        <SchoolStatistics details={details.data} />
      )}
    </div>
  );
}

function SchoolStatistics({ details }: { details?: SchoolDetails }) {
  const stats = details?.statistics;
  const cards = [
    {
      label: 'شاگردان ثبت‌شده',
      value: stats?.total_students ?? details?.approvedStudents ?? 0,
      icon: Users,
      note: stats?.academic_year ? `سال تحصیلی ${stats.academic_year}` : 'آخرین داده ثبت‌شده',
    },
    {
      label: 'معلمان',
      value: stats?.total_teachers ?? 0,
      icon: GraduationCap,
      note: 'از آخرین گزارش مکتب',
    },
    {
      label: 'نرخ حضور',
      value: stats?.attendance_rate == null ? '—' : `${stats.attendance_rate}%`,
      icon: BarChart3,
      note: 'آخرین نرخ ثبت‌شده',
    },
    {
      label: 'ارزیابی‌ها',
      value: details?.assessmentCount ?? 0,
      icon: BookOpen,
      note: 'رکوردهای ارزیابی',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{card.label}</span>
                <span className="rounded-lg bg-primary/10 p-2 text-primary">
                  <card.icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-4 text-3xl font-bold">{toPersianNumber(card.value)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{card.note}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">ترکیب شاگردان</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-3">
              <DistributionItem label="کل" value={stats?.total_students ?? details?.approvedStudents ?? 0} />
              <DistributionItem label="پسران" value={stats?.male_students ?? 0} />
              <DistributionItem label="دختران" value={stats?.female_students ?? 0} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">وضعیت شاگردان</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <StatusRow label="تأیید شده" value={details?.approvedStudents ?? 0} tone="bg-emerald-500" />
            <StatusRow label="در انتظار تأیید" value={details?.pendingStudents ?? 0} tone="bg-amber-500" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function PageHeading({
  eyebrow,
  title,
  description,
  onBack,
  backLabel,
  onBackToRoot,
  extraBack,
}: {
  eyebrow: string;
  title: string;
  description: string;
  onBack: () => void;
  backLabel: string;
  onBackToRoot?: () => void;
  extraBack?: { label: string; action: () => void };
}) {
  return (
    <div className="space-y-4">
      <nav aria-label="مسیر برگشت" className="flex flex-wrap items-center gap-2 text-xs">
        <Button variant="ghost" size="sm" onClick={onBackToRoot ?? onBack} className="h-8 px-2 text-muted-foreground">
          ولایات
        </Button>
        {extraBack && (
          <>
            <ChevronLeft className="h-3 w-3 text-muted-foreground" />
            <Button variant="ghost" size="sm" onClick={extraBack.action} className="h-8 px-2 text-muted-foreground">
              {extraBack.label}
            </Button>
          </>
        )}
      </nav>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-primary">{eyebrow}</p>
          <h1 className="mt-1 text-2xl font-bold">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
        <Button variant="outline" onClick={onBack} className="w-fit gap-2">
          <ArrowRight className="h-4 w-4" />
          {backLabel}
        </Button>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-bold">{toPersianNumber(value)}</p>
        </div>
        <span className="rounded-xl bg-primary/10 p-3 text-primary">{icon}</span>
      </CardContent>
    </Card>
  );
}

function MetricPill({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs text-muted-foreground">
      {icon}
      {label}
    </span>
  );
}

function DistributionItem({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border bg-muted/30 p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold">{toPersianNumber(value)}</p>
    </div>
  );
}

function StatusRow({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="flex items-center gap-2 text-muted-foreground">
        <span className={cn('h-2.5 w-2.5 rounded-full', tone)} />
        {label}
      </span>
      <span className="font-semibold">{toPersianNumber(value)}</span>
    </div>
  );
}

function ProvinceGridSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-52 rounded-2xl" />)}
    </div>
  );
}

function EmptyResult({ message = 'نتیجه‌ای پیدا نشد.' }: { message?: string }) {
  return (
    <Card>
      <CardContent className="p-10 text-center text-sm text-muted-foreground">{message}</CardContent>
    </Card>
  );
}

function toPersianNumber(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
}

async function loadProvinceHierarchy(): Promise<ProvinceInfo[]> {
  const rpcResult = await untypedRpc('get_ministry_province_hierarchy');
  if (!rpcResult.error && Array.isArray(rpcResult.data)) {
    return (rpcResult.data as RpcProvince[]).map((province): ProvinceInfo => {
      const districts = [...province.districts];
      if (province.unassignedSchools.length > 0) {
        districts.push({
          id: `unassigned-${province.id}`,
          name: 'ولسوالی ثبت‌نشده',
          province_id: province.id,
          schools: province.unassignedSchools,
        });
      }
      return {
        id: province.id,
        name: province.name,
        districts,
        districtCount: province.districts.length,
        schoolCount: districts.reduce((total, district) => total + district.schools.length, 0),
      };
    }).sort((a, b) => b.schoolCount - a.schoolCount || a.name.localeCompare(b.name, 'fa'));
  }

  if (rpcResult.error) {
    console.warn('[MinistryProvinces] Hierarchy RPC unavailable; using direct reads.', rpcResult.error);
  }

  const [schoolResult, provinceResult, districtResult] = await Promise.allSettled([
    supabase.from('schools').select('*').order('name'),
    supabase.from('provinces').select('id,name').order('name'),
    supabase.from('districts').select('id,name,province_id').order('name'),
  ]);

  let schools: SchoolRow[] = [];
  if (schoolResult.status === 'fulfilled' && !schoolResult.value.error) {
    schools = (schoolResult.value.data ?? []) as SchoolRow[];
  } else {
    const profileResult = await supabase
      .from('profiles')
      .select('school_id,school_name,province,district')
      .not('school_id', 'is', null);

    if (profileResult.error) {
      console.warn('[MinistryProvinces] School records unavailable; showing province metadata only.', profileResult.error);
    } else {
      const uniqueSchools = new Map<string, SchoolRow>();
      for (const profile of profileResult.data ?? []) {
        if (!profile.school_id || !profile.school_name) continue;
        uniqueSchools.set(profile.school_id, {
          id: profile.school_id,
          name: profile.school_name,
          code: null,
          province: profile.province,
          district: profile.district,
          is_active: true,
        });
      }
      schools = [...uniqueSchools.values()].sort((a, b) => a.name.localeCompare(b.name, 'fa'));
    }
  }
  const masterProvinces = provinceResult.status === 'fulfilled'
    ? (provinceResult.value.data ?? []) as ProvinceRow[]
    : [];
  const provinces = masterProvinces.length > 0 ? masterProvinces : FALLBACK_PROVINCES;
  const masterDistricts = districtResult.status === 'fulfilled'
    ? (districtResult.value.data ?? []) as DistrictRow[]
    : [];

  const districts = masterProvinces.length > 0 && masterDistricts.length > 0
    ? masterDistricts
    : provinces.flatMap((province) => {
      const districtNames = [...new Set(
        schools
          .filter((school) => school.province === province.name && school.district)
          .map((school) => school.district as string)
      )];
      return districtNames.map((name) => ({
        id: `derived-${province.id}-${name}`,
        name,
        province_id: province.id,
      }));
    });

  const provinceNames = new Map(provinces.map((province) => [province.id, province.name]));
  const districtsByProvince = new Map<string, DistrictInfo[]>();

  for (const district of districts) {
    const districtSchools = schools.filter(
      (school) => school.district === district.name
        && school.province === provinceNames.get(district.province_id)
    );
    const current = districtsByProvince.get(district.province_id) ?? [];
    current.push({ ...district, schools: districtSchools });
    districtsByProvince.set(district.province_id, current);
  }

  return provinces.map((province): ProvinceInfo => {
    const provinceDistricts = districtsByProvince.get(province.id) ?? [];
    const districtNames = new Set(provinceDistricts.map((district) => district.name));
    const unassignedSchools = schools.filter(
      (school) => school.province === province.name && !districtNames.has(school.district ?? '')
    );

    if (unassignedSchools.length > 0) {
      provinceDistricts.push({
        id: `unassigned-${province.id}`,
        name: 'ولسوالی ثبت‌نشده',
        province_id: province.id,
        schools: unassignedSchools,
      });
    }

    return {
      ...province,
      districts: provinceDistricts,
      districtCount: provinceDistricts.filter((district) => !district.id.startsWith('unassigned-')).length,
      schoolCount: provinceDistricts.reduce((total, district) => total + district.schools.length, 0),
    };
  }).sort((a, b) => b.schoolCount - a.schoolCount || a.name.localeCompare(b.name, 'fa'));
}

async function loadSchoolDetails(schoolId: string): Promise<SchoolDetails> {
  const [statisticsResult, studentsResult, assessmentsResult] = await Promise.all([
    supabase
      .from('statistics_submissions')
      .select('academic_year,total_students,male_students,female_students,total_teachers,attendance_rate')
      .eq('school_id', schoolId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from('students').select('status').eq('school_id', schoolId),
    supabase
      .from('form_submissions')
      .select('id', { count: 'exact', head: true })
      .eq('school_id', schoolId)
      .eq('form_type', 'student_assessment'),
  ]);

  if (statisticsResult.error) throw statisticsResult.error;
  if (studentsResult.error) throw studentsResult.error;
  if (assessmentsResult.error) throw assessmentsResult.error;

  const students = studentsResult.data ?? [];
  return {
    statistics: statisticsResult.data,
    approvedStudents: students.filter((student) => student.status === 'approved').length,
    pendingStudents: students.filter((student) => student.status === 'pending').length,
    assessmentCount: assessmentsResult.count ?? 0,
  };
}
