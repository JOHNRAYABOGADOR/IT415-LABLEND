"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/formatDate";
import FeedbackMessage from "@/components/FeedbackMessage";
import LoadingMessage from "@/components/LoadingMessage";
import PageHeading from "@/components/PageHeading";
import StatusBadge from "@/components/StatusBadge";

function getLocalDate() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export default function DashboardView() {
  const [role, setRole] = useState("");
  const [studentName, setStudentName] = useState("");
  const [studentHistory, setStudentHistory] = useState([]);
  const [adminSummary, setAdminSummary] = useState({
    pending: 0,
    borrowed: 0,
    overdue: 0,
    latestRequests: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("Please log in to view your dashboard.");

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) throw profileError;
      if (!profile) throw new Error("Your profile could not be found.");

      setRole(profile.role);
      setStudentName(profile.full_name || user.email || "Student");

      if (profile.role === "admin") {
        const today = getLocalDate();
        const [pendingResult, borrowedResult, overdueResult, latestResult] =
          await Promise.all([
            supabase
              .from("borrow_requests")
              .select("id", { count: "exact", head: true })
              .eq("status", "pending"),
            supabase
              .from("equipment")
              .select("id", { count: "exact", head: true })
              .eq("status", "borrowed"),
            supabase
              .from("borrow_requests")
              .select("id", { count: "exact", head: true })
              .eq("status", "approved")
              .lt("date_due", today)
              .is("date_returned", null),
            supabase
              .from("borrow_requests")
              .select(
                "id, student_id, equipment_id, status, date_needed, date_due, date_returned, created_at",
              )
              .order("created_at", { ascending: false })
              .limit(5),
          ]);

        if (pendingResult.error) throw pendingResult.error;
        if (borrowedResult.error) throw borrowedResult.error;
        if (overdueResult.error) throw overdueResult.error;
        if (latestResult.error) throw latestResult.error;

        let latestRequests = [];
        if (latestResult.data.length) {
          const studentIds = [
            ...new Set(latestResult.data.map((request) => request.student_id)),
          ];
          const equipmentIds = [
            ...new Set(latestResult.data.map((request) => request.equipment_id)),
          ];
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

          const namesByStudent = new Map(
            profilesResult.data.map((item) => [
              item.id,
              item.full_name || "Unnamed student",
            ]),
          );
          const namesByEquipment = new Map(
            equipmentResult.data.map((item) => [item.id, item.name]),
          );

          latestRequests = latestResult.data.map((request) => ({
            ...request,
            student_name:
              namesByStudent.get(request.student_id) || "Unknown student",
            equipment_name:
              namesByEquipment.get(request.equipment_id) || "Unknown equipment",
          }));
        }

        setAdminSummary({
          pending: pendingResult.count ?? 0,
          borrowed: borrowedResult.count ?? 0,
          overdue: overdueResult.count ?? 0,
          latestRequests,
        });
      } else if (profile.role === "student") {
        const { data: requestRows, error: requestsError } = await supabase
          .from("borrow_requests")
          .select(
            "id, equipment_id, status, date_needed, date_due, date_returned, remarks, created_at",
          )
          .eq("student_id", user.id)
          .order("created_at", { ascending: false });

        if (requestsError) throw requestsError;

        let history = [];
        if (requestRows.length) {
          const equipmentIds = [
            ...new Set(requestRows.map((request) => request.equipment_id)),
          ];
          const { data: equipmentRows, error: equipmentError } = await supabase
            .from("equipment")
            .select("id, name")
            .in("id", equipmentIds);

          if (equipmentError) throw equipmentError;

          const namesByEquipment = new Map(
            equipmentRows.map((item) => [item.id, item.name]),
          );
          history = requestRows.map((request) => ({
            ...request,
            equipment_name:
              namesByEquipment.get(request.equipment_id) || "Unknown equipment",
          }));
        }

        setStudentHistory(history);
      } else {
        throw new Error("Your profile has an unsupported role.");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not load the dashboard.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadDashboard();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadDashboard]);

  if (isLoading) {
    return (
      <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
        <LoadingMessage>Loading dashboard...</LoadingMessage>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
      <PageHeading
        description={
          role === "admin"
            ? "A clear overview of requests, active loans, and overdue equipment."
            : `Welcome, ${studentName}. Your borrowing activity will appear here.`
        }
        eyebrow={role === "admin" ? "Admin workspace" : "Student workspace"}
        title={role === "admin" ? "Admin dashboard" : "My dashboard"}
      />
      <FeedbackMessage className="mt-5" message={errorMessage} />

      {!errorMessage && role === "admin" && (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <SummaryCard label="Pending requests" value={adminSummary.pending} />
            <SummaryCard
              label="Currently borrowed"
              value={adminSummary.borrowed}
            />
            <SummaryCard label="Overdue items" value={adminSummary.overdue} />
          </div>

          <section className="mt-10">
            <h2 className="text-xl font-semibold text-slate-950">
              Latest requests
            </h2>
            {adminSummary.latestRequests.length ? (
              <div
                aria-label="Latest requests. Scroll horizontally to view all columns."
                className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white focus-visible:outline-2 focus-visible:outline-blue-700"
                role="region"
                tabIndex={0}
              >
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Student</th>
                      <th className="px-4 py-3 font-semibold">Equipment</th>
                      <th className="px-4 py-3 font-semibold">Date needed</th>
                      <th className="px-4 py-3 font-semibold">Due date</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {adminSummary.latestRequests.map((request) => (
                      <tr key={request.id}>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {request.student_name}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {request.equipment_name}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {formatDate(request.date_needed)}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {formatDate(request.date_due)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={request.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-4 rounded-lg border border-dashed border-slate-300 p-6 text-slate-600">
                There are no requests yet.
              </p>
            )}
          </section>
        </>
      )}

      {!errorMessage && role === "student" && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold text-slate-950">
            Borrowing history
          </h2>
          {studentHistory.length ? (
            <div
              aria-label="Borrowing history. Scroll horizontally to view all columns."
              className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white focus-visible:outline-2 focus-visible:outline-blue-700"
              role="region"
              tabIndex={0}
            >
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Equipment</th>
                    <th className="px-4 py-3 font-semibold">Date needed</th>
                    <th className="px-4 py-3 font-semibold">Due date</th>
                    <th className="px-4 py-3 font-semibold">Returned</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {studentHistory.map((request) => (
                    <tr key={request.id}>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {request.equipment_name}
                        {request.remarks && (
                          <span className="mt-1 block max-w-xs text-xs font-normal text-slate-500">
                            {request.remarks}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {formatDate(request.date_needed)}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {formatDate(request.date_due)}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {formatDate(request.date_returned)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={request.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 rounded-lg border border-dashed border-slate-300 p-6 text-slate-600">
              Your borrowing history will appear here.
            </p>
          )}
        </section>
      )}
    </section>
  );
}

function SummaryCard({ label, value }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50">
      <p className="text-sm font-semibold text-slate-600">{label}</p>
      <p className="mt-3 text-4xl font-bold tracking-tight text-slate-950">
        {value}
      </p>
    </article>
  );
}
