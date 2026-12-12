ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS shift text;

UPDATE public.schools
SET shift = 'morning'
WHERE shift IS NULL;

ALTER TABLE public.schools
  DROP CONSTRAINT IF EXISTS schools_shift_check;

ALTER TABLE public.schools
  ADD CONSTRAINT schools_shift_check
  CHECK (shift IN ('morning', 'evening', 'both'));

ALTER TABLE public.schools
  ALTER COLUMN shift SET NOT NULL,
  ALTER COLUMN shift SET DEFAULT 'morning';
