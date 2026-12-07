"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AuthForm({ mode }) {
  const isSignup = mode === "signup";
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const fullName = String(formData.get("fullName") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");

    try {
      const supabase = createClient();

      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        });

        if (error) throw error;

        setSuccessMessage(
          data.session
            ? "Your account is ready. You are now signed in."
            : "Your account was created. Check your email to confirm it, then log in.",
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        setSuccessMessage("You are now signed in.");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
      {isSignup && (
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="fullName">
            Full name
          </label>
          <input
            autoComplete="name"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
            id="fullName"
            minLength={2}
            name="fullName"
            required
          />
        </div>
      )}
      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="email">
          Email
        </label>
        <input
          autoComplete="email"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
          id="email"
          name="email"
          required
          type="email"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium" htmlFor="password">
          Password
        </label>
        <input
          autoComplete={isSignup ? "new-password" : "current-password"}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
          id="password"
          minLength={8}
          name="password"
          required
          type="password"
        />
        {isSignup && (
          <p className="mt-1 text-xs text-slate-500">
            Use at least 8 characters.
          </p>
        )}
      </div>
      {errorMessage && (
        <p aria-live="polite" className="text-sm text-red-700" role="alert">
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <p aria-live="polite" className="text-sm text-green-700" role="status">
          {successMessage}
        </p>
      )}
      <button
        className="w-full rounded-lg bg-blue-700 px-4 py-2.5 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting
          ? "Please wait..."
          : isSignup
            ? "Create account"
            : "Log in"}
      </button>
    </form>
  );
}
