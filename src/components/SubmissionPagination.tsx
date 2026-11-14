import { Button } from '@/components/ui/button';
import { ChevronRight, ChevronLeft } from 'lucide-react';

export function SubmissionPagination({ page, setPage, hasNextPage, fetching }: {
  page: number; setPage: (page: number) => void; hasNextPage: boolean; fetching: boolean;
}) {
  return <nav aria-label="صفحه‌های ارسال‌ها" className="flex items-center justify-center gap-3">
    <Button variant="outline" size="sm" disabled={page === 0 || fetching} onClick={() => setPage(page - 1)} aria-label="صفحه قبلی"><ChevronRight className="h-4 w-4" /></Button>
    <span className="text-sm text-muted-foreground">صفحه {page + 1}</span>
    <Button variant="outline" size="sm" disabled={!hasNextPage || fetching} onClick={() => setPage(page + 1)} aria-label="صفحه بعدی"><ChevronLeft className="h-4 w-4" /></Button>
  </nav>;
}