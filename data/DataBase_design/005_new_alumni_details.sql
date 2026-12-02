-- ============================================================================
-- IRTTAA NuzhAI — 005 Extra details for new alumni registered at the desk
-- Run in Supabase SQL Editor after 001-004. Safe to re-run.
--
-- New alumni (not on the attendee or alumni list) give gender, date of birth
-- and address at the desk. Until this runs, adding a new alumnus fails.
-- ============================================================================

ALTER TABLE "public"."event_registrations"
  ADD COLUMN IF NOT EXISTS "gender" varchar(20),
  ADD COLUMN IF NOT EXISTS "date_of_birth" date,
  ADD COLUMN IF NOT EXISTS "address" text;

ALTER TABLE "public"."event_registrations"
  DROP CONSTRAINT IF EXISTS "chk_reg_gender",
  ADD CONSTRAINT "chk_reg_gender"
    CHECK ("gender" IS NULL OR "gender" IN ('Male', 'Female', 'Other')) NOT VALID;

ALTER TABLE "public"."event_registrations"
  DROP CONSTRAINT IF EXISTS "chk_reg_address_length",
  ADD CONSTRAINT "chk_reg_address_length"
    CHECK ("address" IS NULL OR char_length("address") <= 500) NOT VALID;

COMMENT ON COLUMN "public"."event_registrations"."gender" IS 'Given by new alumni at the desk';
COMMENT ON COLUMN "public"."event_registrations"."date_of_birth" IS 'Given by new alumni at the desk';
COMMENT ON COLUMN "public"."event_registrations"."address" IS 'Postal address given by new alumni at the desk';

NOTIFY pgrst, 'reload schema';
