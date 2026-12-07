"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/formatDate";
import FeedbackMessage from "@/components/FeedbackMessage";
import LoadingMessage from "@/components/LoadingMessage";
import PageHeading from "@/components/PageHeading";
import StatusBadge from "@/components/StatusBadge";

const requestStatuses = [
  "pending",
  "approved",
  "rejected",
  "returned",
  "cancelled",
];

export default function AdminRequestQueue() {
  const [requests, setRequests] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");

    try {
      const supabase = createClient();
      const { data: requestRows, error: requestError } = await supabase
        .from("borrow_requests")
        .select(
          "id, student_id, equipment_id, status, date_needed, date_due, date_returned, remarks, created_at",
        )
        .order("created_at", { ascending: false });

      if (requestError) throw requestError;

      if (!requestRows.length) {
        setRequests([]);
        return;
      }

      const studentIds = [...new Set(requestRows.map((row) => row.student_id))];
      const equipmentIds = [...new Set(requestRows.map((row) => row.equipment_id))];
      const [profilesResult, equipmentResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", studentIds),
        supabase
          .from("equipment")
          .select("id, name")
          .in("id", equipmentIds),
      ]);

      if (profilesResult.error) throw profilesResult.error;
      if (equipmentResult.error) throw equipmentResult.error;

      const studentNames = new Map(
        profilesResult.data.map((profile) => [
          profile.id,
          profile.full_name || "Unnamed student",
        ]),
      );
      const equipmentNames = new Map(
        equipmentResult.data.map((item) => [item.id, item.name]),
      );

      setRequests(
        requestRows.map((request) => ({
          ...request,
          student_name: studentNames.get(request.student_id) || "Unknown student",
          equipment_name:
            equipmentNames.get(request.equipment_id) || "Unknown equipment",
        })),
      );
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Could not load requests.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadRequests();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadRequests]);

  const filteredRequests = useMemo(
    () =>
      filterStatus === "all"
        ? requests
        : requests.filter((request) => request.status === filterStatus),
    [filterStatus, requests],
  );

  async function updateRequest(request, action) {
    setFeedback(null);
    setProcessingId(request.id);

    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("admin_update_borrow_request", {
        p_request_id: request.id,
        p_action: action,
      });

      if (error) throw error;

      const actionLabel = {
        approve: "approved",
        reject: "rejected",
        return: "marked as returned",
      }[action];

      setFeedback({
        type: "success",
        message: `Request ${actionLabel} successfully.`,
      });
      await loadRequests();
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Could not update request.",
      });
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
      <PageHeading
        description="Review student requests, approve or reject them, and record returned equipment."
        eyebrow="Admin workspace"
        title="Student borrowing requests"
      />

      <div className="max-w-xs rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <label className="mb-1 block text-sm font-medium" htmlFor="request-status-filter">
          Filter by status
        </label>
        <select
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 shadow-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          id="request-status-filter"
          onChange={(event) => setFilterStatus(event.target.value)}
          value={filterStatus}
        >
          <option value="all">All statuses</option>
          {requestStatuses.map((status) => (
            <option key={status} value={status}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <FeedbackMessage className="mt-5" message={loadError} />
      <FeedbackMessage
        className="mt-4"
        message={feedback?.message}
        type={feedback?.type}
      />

      {isLoading ? (
        <LoadingMessage className="mt-8">Loading requests...</LoadingMessage>
      ) : filteredRequests.length ? (
        <div
          aria-label="Borrowing requests. Scroll horizontally to view all columns."
          className="mt-8 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm focus-visible:outline-2 focus-visible:outline-blue-700"
          role="region"
          tabIndex={0}
        >
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Equipment</th>
                <th className="px-4 py-3 font-semibold">Date needed</th>
                <th className="px-4 py-3 font-semibold">Expected return</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRequests.map((request) => (
                <tr key={request.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {request.student_name}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    <span>{request.equipment_name}</span>
                    {request.remarks && (
                      <span className="mt-1 block max-w-xs text-xs text-slate-500">
                        {request.remarks}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {formatDate(request.date_needed, "Not specified")}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {formatDate(request.date_due, "Not specified")}
                    {request.date_returned && (
                      <span className="mt-1 block text-xs text-slate-500">
                        Returned: {formatDate(request.date_returned, "Not specified")}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={request.status} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {request.status === "pending" && (
                        <>
                          <button
                            className="rounded-md bg-green-700 px-3 py-1.5 font-medium text-white hover:bg-green-800 disabled:opacity-60"
                            disabled={processingId !== null}
                            onClick={() => updateRequest(request, "approve")}
                            type="button"
                          >
                            {processingId === request.id
                              ? "Working..."
                              : "Approve"}
                          </button>
                          <button
                            className="rounded-md border border-red-300 px-3 py-1.5 font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                            disabled={processingId !== null}
                            onClick={() => updateRequest(request, "reject")}
                            type="button"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {request.status === "approved" && (
                        <button
                          className="rounded-md bg-blue-700 px-3 py-1.5 font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                          disabled={processingId !== null}
                          onClick={() => updateRequest(request, "return")}
                          type="button"
                        >
                          {processingId === request.id
                            ? "Working..."
                            : "Mark as Returned"}
                        </button>
                      )}
                      {!["pending", "approved"].includes(request.status) && (
                        <span className="text-slate-500">No actions</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-8 rounded-lg border border-dashed border-slate-300 p-6 text-slate-600">
          {filterStatus === "all"
            ? "There are no borrowing requests yet."
            : `There are no ${filterStatus} requests.`}
        </p>
      )}
    </section>
  );
}
