import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { untypedRpc } from '@/lib/untypedRpc';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronDown, Map as MapIcon, School, Search } from 'lucide-react';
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

const FALLBACK_PROVINCES: ProvinceRow[] = [
  'کابل', 'هرات', 'بلخ', 'قندهار', 'ننگرهار', 'بدخشان', 'غزنی', 'پکتیا',
  'بامیان', 'فاریاب', 'جوزجان', 'کندز', 'تخار', 'بغلان', 'سمنگان', 'سرپل',
  'دایکندی', 'غور', 'نورستان', 'بادغیس', 'هلمند', 'زابل', 'ارزگان', 'فراه',
  'نیمروز', 'پکتیکا', 'خوست', 'لغمان', 'کاپیسا', 'پروان', 'وردک', 'لوگر',
  'پنجشیر', 'کنر',
].map((name) => ({ id: `fallback-${name}`, name }));

export default function MinistryProvinces() {
  const [search, setSearch] = useState('');
  const [openProvinceId, setOpenProvinceId] = useState<string | null>(null);
  const [openDistrictId, setOpenDistrictId] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['ministry-province-hierarchy'],
    queryFn: async () => {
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
        supabase.from('schools').select('id,name,code,province,district,is_active').order('name'),
        supabase.from('provinces').select('id,name').order('name'),
        supabase.from('districts').select('id,name,province_id').order('name'),
      ]);

      if (schoolResult.status === 'rejected') throw schoolResult.reason;
      if (schoolResult.value.error) throw schoolResult.value.error;

      const schools = (schoolResult.value.data ?? []) as SchoolRow[];

      if (provinceResult.status === 'rejected') {
        console.warn('[MinistryProvinces] Province metadata unavailable; using the national province list.', provinceResult.reason);
      } else if (provinceResult.value.error) {
        console.warn('[MinistryProvinces] Province metadata unavailable; using the national province list.', provinceResult.value.error);
      }
      if (districtResult.status === 'rejected') {
        console.warn('[MinistryProvinces] District metadata unavailable; deriving districts from school records.', districtResult.reason);
      } else if (districtResult.value.error) {
        console.warn('[MinistryProvinces] District metadata unavailable; deriving districts from school records.', districtResult.value.error);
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

      const provinceInfo = provinces.map((province): ProvinceInfo => {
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
      });

      return provinceInfo.sort((a, b) =>
        b.schoolCount - a.schoolCount || a.name.localeCompare(b.name, 'fa')
      );
    },
    staleTime: 5 * 60_000,
  });

  const provinces = useMemo(() => data ?? [], [data]);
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

  const toggleProvince = (provinceId: string) => {
    setOpenProvinceId((current) => current === provinceId ? null : provinceId);
    setOpenDistrictId(null);
  };

  const toggleDistrict = (districtId: string) => {
    setOpenDistrictId((current) => current === districtId ? null : districtId);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <MapIcon className="h-6 w-6" />
            ولایات
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            از هر ولایت به ولسوالی‌ها و مکاتب آن سفر کنید
          </p>
        </div>
        <div className="relative w-full sm:w-72">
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
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <Card className="border-destructive/30">
          <CardContent className="p-6 text-sm text-destructive">
            معلومات ولایات بارگیری نشد. صفحه را تازه کنید و دوباره تلاش کنید.
          </CardContent>
        </Card>
      ) : filteredProvinces.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            نتیجه‌ای برای جستجوی شما پیدا نشد.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filteredProvinces.map((province) => {
            const provinceOpen = openProvinceId === province.id;
            const provinceContentId = `province-${province.id}`;

            return (
              <Card
                key={province.id}
                className={cn(
                  'overflow-hidden transition-colors',
                  provinceOpen && 'border-primary/40 bg-primary/[0.02]'
                )}
              >
                <button
                  type="button"
                  onClick={() => toggleProvince(province.id)}
                  aria-expanded={provinceOpen}
                  aria-controls={provinceContentId}
                  className="flex w-full items-start justify-between gap-4 p-4 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{province.name}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {province.schoolCount.toLocaleString('fa-AF')} مکتب ·{' '}
                      {province.districtCount.toLocaleString('fa-AF')} ولسوالی
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        'h-4 w-4 shrink-0 text-muted-foreground transition-transform',
                        provinceOpen && 'rotate-180'
                      )}
                    />
                  </span>
                </button>

                {provinceOpen && (
                  <div id={provinceContentId} className="border-t bg-muted/20 p-3">
                    {province.districts.length === 0 ? (
                      <p className="py-4 text-center text-xs text-muted-foreground">
                        برای این ولایت ولسوالی ثبت نشده است.
                      </p>
                    ) : (
                      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                        {province.districts.map((district) => {
                          const districtOpen = openDistrictId === district.id;
                          const districtContentId = `district-${district.id}`;

                          return (
                            <div key={district.id} className="overflow-hidden rounded-lg border bg-card">
                              <button
                                type="button"
                                onClick={() => toggleDistrict(district.id)}
                                aria-expanded={districtOpen}
                                aria-controls={districtContentId}
                                className="flex w-full items-center justify-between gap-3 px-3 py-3 text-right transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                              >
                                <span className="min-w-0">
                                  <span className="block truncate text-sm font-medium">{district.name}</span>
                                  <span className="mt-0.5 block text-xs text-muted-foreground">
                                    {district.schools.length.toLocaleString('fa-AF')} مکتب
                                  </span>
                                </span>
                                <ChevronDown
                                  aria-hidden="true"
                                  className={cn(
                                    'h-4 w-4 shrink-0 text-muted-foreground transition-transform',
                                    districtOpen && 'rotate-180'
                                  )}
                                />
                              </button>

                              {districtOpen && (
                                <div id={districtContentId} className="border-t p-2">
                                  {district.schools.length === 0 ? (
                                    <p className="py-3 text-center text-xs text-muted-foreground">
                                      برای این ولسوالی مکتب ثبت نشده است.
                                    </p>
                                  ) : (
                                    <ul className="space-y-1">
                                      {district.schools.map((school) => (
                                        <li
                                          key={school.id}
                                          className="flex items-center justify-between gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted/60"
                                        >
                                          <span className="flex min-w-0 items-center gap-2">
                                            <School className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                            <span className="truncate">{school.name}</span>
                                          </span>
                                          <span className="flex shrink-0 items-center gap-2">
                                            {school.code && (
                                              <span className="text-xs text-muted-foreground">{school.code}</span>
                                            )}
                                            <span
                                              className={cn(
                                                'h-2 w-2 rounded-full',
                                                school.is_active ? 'bg-emerald-500' : 'bg-muted-foreground/40'
                                              )}
                                              title={school.is_active ? 'فعال' : 'غیرفعال'}
                                            />
                                          </span>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
