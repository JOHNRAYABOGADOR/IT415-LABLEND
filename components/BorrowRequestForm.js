"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function BorrowRequestForm({ equipment, onClose, onSubmitted }) {
  const [dateNeeded, setDateNeeded] = useState("");
  const [dateDue, setDateDue] = useState("");
  const [remarks, setRemarks] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    if (dateDue < dateNeeded) {
      setErrorMessage("The due date must be on or after the date needed.");
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("Please log in before requesting equipment.");

      const { data: currentEquipment, error: equipmentError } = await supabase
        .from("equipment")
        .select("status")
        .eq("id", equipment.id)
        .single();

      if (equipmentError) throw equipmentError;
      if (currentEquipment.status !== "available") {
        throw new Error("This equipment is no longer available.");
      }

      const { error } = await supabase.from("borrow_requests").insert({
        student_id: user.id,
        equipment_id: equipment.id,
        status: "pending",
        date_needed: dateNeeded,
        date_due: dateDue,
        remarks: remarks.trim() || null,
      });

      if (error) throw error;

      setSuccessMessage("Your borrowing request was submitted.");
      onSubmitted();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not submit your borrowing request.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      aria-labelledby="borrow-request-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 py-8"
      role="dialog"
    >
      <section className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              className="text-xl font-semibold text-slate-950"
              id="borrow-request-title"
            >
              Request to borrow
            </h2>
            <p className="mt-1 text-slate-600">{equipment.name}</p>
          </div>
          <button
            aria-label="Close request form"
            className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>

        {successMessage ? (
          <div className="mt-6">
            <p className="text-sm text-green-700" role="status">
              {successMessage}
            </p>
            <button
              className="mt-5 rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800"
              onClick={onClose}
              type="button"
            >
              Done
            </button>
          </div>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div>
              <label
                className="mb-1 block text-sm font-medium"
                htmlFor="date-needed"
              >
                Date needed
              </label>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                id="date-needed"
                onChange={(event) => setDateNeeded(event.target.value)}
                required
                type="date"
                value={dateNeeded}
              />
            </div>
            <div>
              <label
                className="mb-1 block text-sm font-medium"
                htmlFor="date-due"
              >
                Expected return date
              </label>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                id="date-due"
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
                htmlFor="request-remarks"
              >
                Remarks
              </label>
              <textarea
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                id="request-remarks"
                onChange={(event) => setRemarks(event.target.value)}
                placeholder="Add any details for the lab admin (optional)"
                rows={3}
                value={remarks}
              />
            </div>
            {errorMessage && (
              <p
                aria-live="polite"
                className="text-sm text-red-700"
                role="alert"
              >
                {errorMessage}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <button
                className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting ? "Submitting..." : "Submit request"}
              </button>
              <button
                className="rounded-lg border border-slate-300 px-4 py-2 hover:bg-slate-100"
                disabled={isSubmitting}
                onClick={onClose}
                type="button"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
