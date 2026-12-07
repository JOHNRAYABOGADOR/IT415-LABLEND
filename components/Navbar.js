"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import LogoutButton from "@/components/LogoutButton";

export default function Navbar() {
  const hasSupabaseConfig = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(hasSupabaseConfig);
  const [accountError, setAccountError] = useState(
    hasSupabaseConfig
      ? ""
      : "Set your Supabase URL and anon key in .env.local.",
  );

  useEffect(() => {
    if (!hasSupabaseConfig) return;

    let active = true;
    const supabase = createClient();
    let subscription;
    let updateTimer;

    async function updateAccount(nextUser) {
      if (!active) return;

      setUser(nextUser);
      setAccountError("");

      if (!nextUser) {
        setProfile(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("full_name, role")
          .eq("id", nextUser.id)
          .maybeSingle();

        if (!active) return;
        if (error) throw error;

        setProfile(data);
        if (!data) {
          setAccountError("Your profile could not be found.");
        }
      } catch (error) {
        if (active) {
          setProfile(null);
          setAccountError(
            error instanceof Error
              ? error.message
              : "Could not load your account details.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      clearTimeout(updateTimer);
      updateTimer = setTimeout(() => {
        void updateAccount(session?.user || null);
      }, 0);
    });
    subscription = data.subscription;

    return () => {
      active = false;
      clearTimeout(updateTimer);
      subscription?.unsubscribe();
    };
  }, [hasSupabaseConfig]);

  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email;

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4"
      >
        <Link className="text-xl font-bold tracking-tight text-blue-800" href="/">
          LabLend
        </Link>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-slate-700">
          <Link className="hover:text-blue-700" href="/equipment">
            Equipment
          </Link>
          {user && (
            <>
              <Link className="hover:text-blue-700" href="/requests">
                My requests
              </Link>
              <Link className="hover:text-blue-700" href="/dashboard">
                Dashboard
              </Link>
              {profile?.role === "admin" && (
                <>
                  <Link className="hover:text-blue-700" href="/admin/equipment">
                    Admin equipment
                  </Link>
                  <Link className="hover:text-blue-700" href="/admin/requests">
                    Admin requests
                  </Link>
                </>
              )}
              <span className="text-slate-600">
                {isLoading
                  ? "Loading account..."
                  : `${displayName} (${profile?.role || "role unavailable"})`}
              </span>
              <LogoutButton />
            </>
          )}
          {!user && !isLoading && (
            <>
              <Link className="hover:text-blue-700" href="/login">
                Log in
              </Link>
              <Link
                className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800"
                href="/signup"
              >
                Sign up
              </Link>
            </>
          )}
          {!user && isLoading && (
            <span className="text-slate-500">Checking account...</span>
          )}
        </div>
      </nav>
      {accountError && (
        <p
          aria-live="polite"
          className="mx-auto max-w-7xl px-6 pb-3 text-sm text-red-700"
          role="alert"
        >
          {accountError}
        </p>
      )}
    </header>
  );
}
