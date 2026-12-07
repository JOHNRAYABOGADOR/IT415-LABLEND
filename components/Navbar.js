"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import FeedbackMessage from "@/components/FeedbackMessage";
import LogoutButton from "@/components/LogoutButton";

export default function Navbar({ children }) {
  const pathname = usePathname();
  const router = useRouter();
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
    return `block w-full rounded-xl px-3 py-2.5 transition ${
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

  useEffect(() => {
    if (user && pathname === "/") {
      router.replace("/dashboard");
    }
  }, [pathname, router, user]);

  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email;

  const navigationLinks = [{ href: "/dashboard", label: "Dashboard" }];
  if (profile?.role === "student") {
    navigationLinks.push({ href: "/equipment", label: "Equipment" });
  }
  if (user && !isLoading && profile) {
    navigationLinks.push({
      href: "/requests",
      label: profile.role === "admin" ? "Student requests" : "My requests",
    });
    if (profile.role === "admin") {
      navigationLinks.push({
        href: "/admin/equipment",
        label: "Admin equipment",
      });
    }
  }
  const navLink = (href, label) => (
    <Link
      aria-current={
        pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined
      }
      className={getLinkClass(href)}
      href={href}
      onClick={closeMenu}
    >
      {label}
    </Link>
  );

  const renderNavigationLinks = () => (
    <div className="space-y-1">
      {navigationLinks.map(({ href, label }) => (
        <div key={href}>{navLink(href, label)}</div>
      ))}
    </div>
  );

  const renderAccountDetails = () =>
    user && (
      <div className="mt-4 border-t border-slate-200 pt-4 lg:mt-auto">
        <p className="break-all rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-600">
          {isLoading
            ? "Loading account..."
            : `${displayName} (${profile?.role || "role unavailable"})`}
        </p>
        <div className="mt-2">
          <LogoutButton />
        </div>
      </div>
    );

  return user ? (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="sticky top-0 z-40 w-full shrink-0 border-b border-slate-200/80 bg-white shadow-sm shadow-slate-200/40 lg:sticky lg:h-screen lg:w-64 lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:hidden">
          <Link
            aria-current={pathname === "/dashboard" ? "page" : undefined}
            className="flex items-center gap-3 rounded-xl text-slate-950"
            href="/dashboard"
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
            aria-controls="mobile-sidebar-navigation"
            aria-expanded={isMenuOpen}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 lg:hidden"
            onClick={() => setIsMenuOpen((open) => !open)}
            type="button"
          >
            Menu
          </button>
        </div>
        <div className="hidden lg:flex lg:min-h-full lg:flex-col lg:px-4 lg:py-6">
          <Link
            aria-current={pathname === "/dashboard" ? "page" : undefined}
            className="flex items-center gap-3 rounded-xl text-slate-950"
            href="/dashboard"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-blue-700 to-indigo-700 text-lg font-black text-white shadow-md shadow-blue-700/20">
              L
            </span>
            <span>
              <span className="block text-lg font-bold tracking-tight">
                LabLend
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Institute of Computing
              </span>
            </span>
          </Link>
          <nav
            aria-label="Main navigation"
            className="mt-8 flex flex-1 flex-col gap-1 text-sm font-semibold"
          >
            {renderNavigationLinks()}
            {renderAccountDetails()}
            {accountError && (
              <FeedbackMessage className="mt-4" message={accountError} />
            )}
          </nav>
        </div>
      </aside>

      <div
        className={`${isMenuOpen ? "fixed inset-0 z-50" : "hidden"} lg:hidden`}
      >
        <button
          aria-label="Close navigation menu"
          className="absolute inset-0 size-full bg-slate-950/50"
          onClick={closeMenu}
          type="button"
        />
        <aside
          aria-label="Mobile sidebar"
          aria-modal="true"
          className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white p-4 shadow-2xl"
          id="mobile-sidebar-navigation"
          role="dialog"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <Link
              aria-current={pathname === "/dashboard" ? "page" : undefined}
              className="flex items-center gap-3 rounded-xl text-slate-950"
              href="/dashboard"
              onClick={closeMenu}
            >
              <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-blue-700 to-indigo-700 text-lg font-black text-white shadow-md shadow-blue-700/20">
                L
              </span>
              <span>
                <span className="block text-lg font-bold tracking-tight">
                  LabLend
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  Institute of Computing
                </span>
              </span>
            </Link>
            <button
              aria-label="Close menu"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              onClick={closeMenu}
              type="button"
            >
              Close
            </button>
          </div>
          <nav
            aria-label="Mobile navigation"
            className="mt-4 flex flex-1 flex-col gap-1 overflow-y-auto text-sm font-semibold"
          >
            {renderNavigationLinks()}
            {renderAccountDetails()}
            {accountError && (
              <FeedbackMessage className="mt-4" message={accountError} />
            )}
          </nav>
        </aside>
      </div>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  ) : (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-blue-950/30 bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-900 shadow-sm shadow-blue-950/20">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            aria-current={pathname === "/" ? "page" : undefined}
            className="flex items-center gap-3 rounded-xl text-white"
            href="/"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-white text-lg font-black text-blue-900 shadow-md shadow-blue-950/20">
              L
            </span>
            <span>
              <span className="block text-lg font-bold tracking-tight">
                LabLend
              </span>
              <span className="hidden text-[11px] font-medium text-blue-200 sm:block">
                Institute of Computing
              </span>
            </span>
          </Link>
          <nav
            aria-label="Public navigation"
            className="flex items-center gap-2 text-sm font-semibold"
          >
            <Link
              className="rounded-xl px-3 py-2 text-blue-100 hover:bg-white/10 hover:text-white"
              href="/login"
            >
              Log in
            </Link>
            <Link
              className="rounded-xl bg-white px-3 py-2 text-blue-900 hover:bg-blue-50"
              href="/signup"
            >
              Sign up
            </Link>
          </nav>
        </div>
      </header>
      {accountError && (
        <FeedbackMessage
          className="mx-4 mt-3 sm:mx-6 lg:mx-auto lg:max-w-7xl"
          message={accountError}
        />
      )}
      <main className="flex-1">{children}</main>
    </div>
  );
}
