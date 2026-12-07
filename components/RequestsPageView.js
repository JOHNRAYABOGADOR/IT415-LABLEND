"use client";

import { useEffect, useState } from "react";
import AdminRequestQueue from "@/components/AdminRequestQueue";
import FeedbackMessage from "@/components/FeedbackMessage";
import LoadingMessage from "@/components/LoadingMessage";
import MyBorrowRequests from "@/components/MyBorrowRequests";
import { createClient } from "@/lib/supabase/client";

export default function RequestsPageView() {
  const [role, setRole] = useState(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadRole() {
      try {
        const supabase = createClient();
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;
        if (!user) {
          if (active) setRole("student");
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) throw profileError;
        if (!profile) throw new Error("Your profile could not be found.");

        if (active) setRole(profile.role);
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : error?.message || "Could not determine your account role.",
          );
        }
      }
    }

    void loadRole();

    return () => {
      active = false;
    };
  }, []);

  if (loadError) {
    return (
      <FeedbackMessage
        className="mx-auto mt-8 max-w-5xl px-4"
        message={loadError}
      />
    );
  }

  if (!role) {
    return (
      <LoadingMessage className="mx-auto mt-8 max-w-5xl px-4">
        Loading your requests...
      </LoadingMessage>
    );
  }

  return role === "admin" ? <AdminRequestQueue /> : <MyBorrowRequests />;
}
