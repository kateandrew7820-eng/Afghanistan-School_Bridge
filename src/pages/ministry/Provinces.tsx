import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronDown, Map, School, Search } from 'lucide-react';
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
  is_active: boolean;
}

interface DistrictInfo extends DistrictRow {
  schools: SchoolRow[];
}

interface ProvinceInfo extends ProvinceRow {
  districts: DistrictInfo[];
  districtCount: number;
  schoolCount: number;
}

export default function MinistryProvinces() {
  const [search, setSearch] = useState('');
  const [openProvinceId, setOpenProvinceId] = useState<string | null>(null);
  const [openDistrictId, setOpenDistrictId] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['ministry-province-hierarchy'],
    queryFn: async () => {
      const [provinceResult, districtResult, schoolResult] = await Promise.all([
        supabase.from('provinces').select('id,name').order('name'),
        supabase.from('districts').select('id,name,province_id').order('name'),
        supabase.from('schools').select('id,name,code,province,district,is_active').order('name'),
      ]);

      if (provinceResult.error) throw provinceResult.error;
      if (districtResult.error) throw districtResult.error;
      if (schoolResult.error) throw schoolResult.error;

      const provinces = (provinceResult.data ?? []) as ProvinceRow[];
      const districts = (districtResult.data ?? []) as DistrictRow[];
      const schools = (schoolResult.data ?? []) as SchoolRow[];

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

      return provinceInfo;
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
            <Map className="h-6 w-6" />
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
