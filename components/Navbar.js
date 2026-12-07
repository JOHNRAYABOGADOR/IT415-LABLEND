"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import FeedbackMessage from "@/components/FeedbackMessage";
import LogoutButton from "@/components/LogoutButton";

export default function Navbar() {
  const pathname = usePathname();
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
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  function closeMenu() {
    setIsMenuOpen(false);
  }

  function getLinkClass(href) {
    const isCurrentPage = pathname === href || pathname.startsWith(`${href}/`);
    return `rounded-xl px-3 py-2 transition ${
      isCurrentPage
        ? "bg-blue-50 text-blue-800 ring-1 ring-blue-100"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
    }`;
  }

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
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 shadow-sm shadow-slate-200/40 backdrop-blur-xl">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6"
      >
        <Link
          aria-current={pathname === "/" ? "page" : undefined}
          className="flex items-center gap-3 rounded-xl text-slate-950"
          href="/"
          onClick={closeMenu}
        >
          <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-blue-700 to-indigo-700 text-lg font-black text-white shadow-md shadow-blue-700/20">
            L
          </span>
          <span>
            <span className="block text-lg font-bold tracking-tight">
              LabLend
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              Institute of Computing
            </span>
          </span>
        </Link>
        <button
          aria-controls="primary-navigation"
          aria-expanded={isMenuOpen}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 lg:hidden"
          onClick={() => setIsMenuOpen((open) => !open)}
          type="button"
        >
          {isMenuOpen ? "Close menu" : "Menu"}
        </button>
        <div
          className={`${isMenuOpen ? "flex" : "hidden"} w-full flex-col items-start gap-2 border-t border-slate-200 pt-4 text-sm font-semibold lg:flex lg:w-auto lg:flex-row lg:flex-wrap lg:items-center lg:justify-end lg:gap-2 lg:border-0 lg:pt-0`}
          id="primary-navigation"
        >
          {profile?.role === "student" && (
            <Link
              aria-current={
                pathname.startsWith("/equipment") ? "page" : undefined
              }
              className={getLinkClass("/equipment")}
              href="/equipment"
              onClick={closeMenu}
            >
              Equipment
            </Link>
          )}
          {user && (
            <>
              {!isLoading && profile && (
                <Link
                  aria-current={
                    pathname.startsWith("/requests") ||
                    pathname.startsWith("/admin/requests")
                      ? "page"
                      : undefined
                  }
                  className={getLinkClass("/requests")}
                  href="/requests"
                  onClick={closeMenu}
                >
                  {profile.role === "admin" ? "Student requests" : "My requests"}
                </Link>
              )}
              <Link
                aria-current={pathname === "/dashboard" ? "page" : undefined}
                className={getLinkClass("/dashboard")}
                href="/dashboard"
                onClick={closeMenu}
              >
                Dashboard
              </Link>
              {profile?.role === "admin" && (
                <>
                  <Link
                    aria-current={
                      pathname.startsWith("/admin/equipment") ? "page" : undefined
                    }
                    className={getLinkClass("/admin/equipment")}
                    href="/admin/equipment"
                    onClick={closeMenu}
                  >
                    Admin equipment
                  </Link>
                </>
              )}
              <span className="max-w-56 break-all rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                {isLoading
                  ? "Loading account..."
                  : `${displayName} (${profile?.role || "role unavailable"})`}
              </span>
              <LogoutButton />
            </>
          )}
          {!user && !isLoading && (
            <>
              <Link
                className={getLinkClass("/login")}
                href="/login"
                onClick={closeMenu}
              >
                Log in
              </Link>
              <Link
                className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                href="/signup"
                onClick={closeMenu}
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
        <FeedbackMessage
          className="mx-4 mb-3 sm:mx-6 lg:mx-auto lg:max-w-7xl"
          message={accountError}
        />
      )}
    </header>
  );
}
