-- Run this in Supabase → SQL Editor to see what's actually live for the
-- `profiles` table — useful when the schema file *looks* right but
-- something didn't apply the way you expect.

-- 1. Is Row Level Security actually turned on for this table?
select relrowsecurity as rls_enabled
from pg_class
where relname = 'profiles';

-- 2. Every policy currently attached to `profiles`, and exactly what each
--    one checks. You should see three rows: select, insert, update.
--    For the insert row, "with_check" should read: (id = auth.uid())
select policyname, cmd, qual, with_check
from pg_policies
where tablename = 'profiles';
