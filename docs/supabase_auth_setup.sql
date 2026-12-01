-- ============================================================================
-- Game Show Center (Web Online) — Supabase Auth & User Points Schema
-- ============================================================================
-- Run this script once in your Supabase Dashboard -> SQL Editor.
-- Also enable Google Provider in: Authentication -> Providers -> Google.
-- Add your app URL(s) (e.g. http://localhost:5173 and your production domain)
-- to Authentication -> URL Configuration -> Redirect URLs.
-- ============================================================================

-- 1. Create public.user_profiles table
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    display_name TEXT,
    avatar_url TEXT,
    points INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_user_profiles_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER trg_user_profiles_updated_at
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_user_profiles_updated_at();

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Explicit grants for authenticated role (Supabase Data API exposure)
REVOKE ALL ON TABLE public.user_profiles FROM anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.user_profiles TO authenticated;

-- 4. Strict Ownership RLS Policies (TO authenticated + auth.uid() check)
DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
CREATE POLICY "Users can view own profile"
    ON public.user_profiles
    FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;
CREATE POLICY "Users can insert own profile"
    ON public.user_profiles
    FOR INSERT
    TO authenticated
    WITH CHECK ((SELECT auth.uid()) = id AND points = 0);

DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
CREATE POLICY "Users can update own profile"
    ON public.user_profiles
    FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = id)
    WITH CHECK ((SELECT auth.uid()) = id AND points >= 0);

-- 5. Safe Atomic RPC to award +1 point (respects RLS via SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.award_user_points(delta_points INTEGER, max_cap INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    current_pts INTEGER;
    new_pts INTEGER;
BEGIN
    IF delta_points IS NULL OR delta_points <= 0 OR delta_points > 5 THEN
        RAISE EXCEPTION 'Invalid delta_points value';
    END IF;

    SELECT points INTO current_pts
    FROM public.user_profiles
    WHERE id = (SELECT auth.uid())
    FOR UPDATE;

    IF NOT FOUND THEN
        INSERT INTO public.user_profiles (id, points)
        VALUES ((SELECT auth.uid()), 0)
        RETURNING points INTO current_pts;
    END IF;

    new_pts := LEAST(GREATEST(0, max_cap), current_pts + delta_points);

    UPDATE public.user_profiles
    SET points = new_pts, updated_at = NOW()
    WHERE id = (SELECT auth.uid());

    RETURN new_pts;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.award_user_points(INTEGER, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_user_points(INTEGER, INTEGER) TO authenticated;
