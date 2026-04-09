-- Run once if `slots` has no price column (per-slot price for owners).
ALTER TABLE slots ADD COLUMN IF NOT EXISTS price numeric(12, 2);
