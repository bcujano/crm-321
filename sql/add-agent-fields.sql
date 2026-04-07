-- Migration: Add profile fields to agents table
-- Run this in Supabase Dashboard > SQL Editor

ALTER TABLE agents ADD COLUMN IF NOT EXISTS telefono TEXT;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS bio TEXT;
