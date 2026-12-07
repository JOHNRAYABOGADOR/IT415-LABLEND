"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/formatDate";
import FeedbackMessage from "@/components/FeedbackMessage";
import LoadingMessage from "@/components/LoadingMessage";
import PageHeading from "@/components/PageHeading";
import StatusBadge from "@/components/StatusBadge";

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
  const [cancellingId, setCancellingId] = useState(null);

  const refreshRequests = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");

    try {
      const supabase = createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("Please log in to view your borrowing requests.");

      const { data: requestRows, error: requestError } = await supabase
        .from("borrow_requests")
        .select(
          "id, equipment_id, status, date_needed, date_due, date_returned, remarks, created_at",
        )
        .eq("student_id", user.id)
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
    setCancellingId(request.id);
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
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
      <PageHeading
        description="Review your requests and update or cancel those that are still pending."
        eyebrow="Personal workspace"
        title="My borrowing requests"
      />

      <FeedbackMessage className="mt-6" message={loadError} />
      <FeedbackMessage
        className="mt-4"
        message={feedback?.message}
        type={feedback?.type}
      />

      {isLoading ? (
        <LoadingMessage className="mt-8">
          Loading your requests...
        </LoadingMessage>
      ) : requests.length ? (
        <div className="mt-8 space-y-4">
          {requests.map((request) => (
            <article
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50 sm:p-6"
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
                <StatusBadge status={request.status} />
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
                      disabled={isSaving}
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
                        disabled={isSaving || cancellingId !== null}
                        onClick={() => startEditing(request)}
                        type="button"
                      >
                        Edit request
                      </button>
                      <button
                        className="rounded-lg border border-red-300 px-4 py-2 text-red-700 hover:bg-red-50 disabled:opacity-60"
                        disabled={isSaving || cancellingId !== null}
                        onClick={() => cancelRequest(request)}
                        type="button"
                      >
                        {cancellingId === request.id
                          ? "Cancelling..."
                          : "Cancel request"}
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
