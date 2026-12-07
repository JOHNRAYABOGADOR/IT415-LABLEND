"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import FeedbackMessage from "@/components/FeedbackMessage";

export default function LogoutButton() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setErrorMessage("");
    setIsLoggingOut(true);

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
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div>
      <button
        className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100 disabled:opacity-60"
        disabled={isLoggingOut}
        onClick={handleLogout}
        type="button"
      >
        {isLoggingOut ? "Logging out..." : "Log out"}
      </button>
      <FeedbackMessage
        className="mt-2"
        message={errorMessage}
      />
    </div>
  );
}
