-- Run this migration in your Supabase SQL editor

-- Allow applications to be marked as closed
ALTER TABLE applications DROP CONSTRAINT applications_status_check;
ALTER TABLE applications ADD CONSTRAINT applications_status_check
  CHECK (status in ('interested', 'applied', 'phone_screen', 'interview', 'offer', 'accepted', 'rejected', 'closed'));
