"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LogoutButton() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");

  async function handleLogout() {
    setErrorMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();

      if (error) throw error;
      router.push("/");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not log out.",
      );
    }
  }

  return (
    <div>
      <button
        className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100"
        onClick={handleLogout}
        type="button"
      >
        Log out
      </button>
      {errorMessage && (
        <span aria-live="polite" className="ml-2 text-xs text-red-700" role="alert">
          {errorMessage}
        </span>
      )}
    </div>
  );
}
