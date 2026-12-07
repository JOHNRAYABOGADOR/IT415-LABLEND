"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const statusStyles = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-blue-100 text-blue-800",
  rejected: "bg-red-100 text-red-800",
  returned: "bg-green-100 text-green-800",
  cancelled: "bg-slate-200 text-slate-700",
};

function formatDate(value) {
  if (!value) return "Not set";
  return new Date(`${value}T00:00:00`).toLocaleDateString();
}

export default function MyBorrowRequests() {
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [dateNeeded, setDateNeeded] = useState("");
  const [dateDue, setDateDue] = useState("");
  const [remarks, setRemarks] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const refreshRequests = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");

    try {
      const supabase = createClient();
      const { data: requestRows, error: requestError } = await supabase
        .from("borrow_requests")
        .select(
          "id, equipment_id, status, date_needed, date_due, date_returned, remarks, created_at",
        )
        .order("created_at", { ascending: false });

      if (requestError) throw requestError;

      let equipmentNames = new Map();
      if (requestRows.length) {
        const equipmentIds = [...new Set(requestRows.map((row) => row.equipment_id))];
        const { data: equipmentRows, error: equipmentError } = await supabase
          .from("equipment")
          .select("id, name")
          .in("id", equipmentIds);

        if (equipmentError) throw equipmentError;
        equipmentNames = new Map(
          equipmentRows.map((item) => [item.id, item.name]),
        );
      }

      setRequests(
        requestRows.map((row) => ({
          ...row,
          equipment_name: equipmentNames.get(row.equipment_id) || "Unknown equipment",
        })),
      );
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Could not load your requests.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void refreshRequests();
    }, 0);

    return () => clearTimeout(timer);
  }, [refreshRequests]);

  function startEditing(request) {
    setEditingId(request.id);
    setDateNeeded(request.date_needed || "");
    setDateDue(request.date_due || "");
    setRemarks(request.remarks || "");
    setFeedback(null);
  }

  async function saveRequest(event, requestId) {
    event.preventDefault();
    setFeedback(null);

    if (!dateNeeded) {
      setFeedback({ type: "error", message: "Choose a date needed." });
      return;
    }
    if (!dateDue || dateDue < dateNeeded) {
      setFeedback({
        type: "error",
        message: "Choose an expected return date on or after the date needed.",
      });
      return;
    }

    setIsSaving(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("borrow_requests")
        .update({
          date_needed: dateNeeded,
          date_due: dateDue,
          remarks: remarks.trim() || null,
        })
        .eq("id", requestId)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        throw new Error("This request is no longer pending and could not be edited.");
      }

      setEditingId(null);
      setFeedback({ type: "success", message: "Request updated successfully." });
      await refreshRequests();
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Could not update your request.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function cancelRequest(request) {
    if (!window.confirm(`Cancel your request for "${request.equipment_name}"?`)) {
      return;
    }

    setFeedback(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("borrow_requests")
        .update({ status: "cancelled" })
        .eq("id", request.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        throw new Error("This request is no longer pending and could not be cancelled.");
      }

      setEditingId(null);
      setFeedback({ type: "success", message: "Request cancelled successfully." });
      await refreshRequests();
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Could not cancel your request.",
      });
    }
  }

  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950">
        My borrowing requests
      </h1>
      <p className="mt-3 text-slate-600">
        Review your requests and update or cancel those that are still pending.
      </p>

      {loadError && (
        <p aria-live="polite" className="mt-6 text-sm text-red-700" role="alert">
          {loadError}
        </p>
      )}
      {feedback && (
        <p
          aria-live="polite"
          className={`mt-4 text-sm ${
            feedback.type === "success" ? "text-green-700" : "text-red-700"
          }`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          {feedback.message}
        </p>
      )}

      {isLoading ? (
        <p className="mt-8 text-slate-600">Loading your requests...</p>
      ) : requests.length ? (
        <div className="mt-8 space-y-4">
          {requests.map((request) => (
            <article
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              key={request.id}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-950">
                    {request.equipment_name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Date needed: {formatDate(request.date_needed)}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Expected return: {formatDate(request.date_due)}
                  </p>
                  {request.date_returned && (
                    <p className="mt-1 text-sm text-slate-600">
                      Date returned: {formatDate(request.date_returned)}
                    </p>
                  )}
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    statusStyles[request.status] || "bg-slate-100 text-slate-700"
                  }`}
                >
                  {request.status}
                </span>
              </div>

              {editingId === request.id ? (
                <form
                  className="mt-5 grid gap-4 sm:grid-cols-2"
                  onSubmit={(event) => saveRequest(event, request.id)}
                >
                  <div>
                    <label
                      className="mb-1 block text-sm font-medium"
                      htmlFor={`date-needed-${request.id}`}
                    >
                      Date needed
                    </label>
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      id={`date-needed-${request.id}`}
                      onChange={(event) => setDateNeeded(event.target.value)}
                      required
                      type="date"
                      value={dateNeeded}
                    />
                  </div>
                  <div>
                    <label
                      className="mb-1 block text-sm font-medium"
                      htmlFor={`date-due-${request.id}`}
                    >
                      Expected return date
                    </label>
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      id={`date-due-${request.id}`}
                      min={dateNeeded}
                      onChange={(event) => setDateDue(event.target.value)}
                      required
                      type="date"
                      value={dateDue}
                    />
                  </div>
                  <div>
                    <label
                      className="mb-1 block text-sm font-medium"
                      htmlFor={`remarks-${request.id}`}
                    >
                      Remarks
                    </label>
                    <textarea
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      id={`remarks-${request.id}`}
                      onChange={(event) => setRemarks(event.target.value)}
                      rows={2}
                      value={remarks}
                    />
                  </div>
                  <div className="flex gap-3 sm:col-span-2">
                    <button
                      className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                      disabled={isSaving}
                      type="submit"
                    >
                      {isSaving ? "Saving..." : "Save changes"}
                    </button>
                    <button
                      className="rounded-lg border border-slate-300 px-4 py-2 hover:bg-slate-100"
                      onClick={() => setEditingId(null)}
                      type="button"
                    >
                      Stop editing
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  {request.remarks && (
                    <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">
                      Remarks: {request.remarks}
                    </p>
                  )}
                  {request.status === "pending" && (
                    <div className="mt-5 flex flex-wrap gap-3">
                      <button
                        className="rounded-lg border border-slate-300 px-4 py-2 hover:bg-slate-100"
                        onClick={() => startEditing(request)}
                        type="button"
                      >
                        Edit request
                      </button>
                      <button
                        className="rounded-lg border border-red-300 px-4 py-2 text-red-700 hover:bg-red-50"
                        onClick={() => cancelRequest(request)}
                        type="button"
                      >
                        Cancel request
                      </button>
                    </div>
                  )}
                </>
              )}
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-8 rounded-lg border border-dashed border-slate-300 p-6 text-slate-600">
          You have not made any borrowing requests yet.
        </p>
      )}
    </section>
  );
}
