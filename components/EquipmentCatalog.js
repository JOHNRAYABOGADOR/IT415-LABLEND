"use client";

import { useMemo, useState } from "react";
import { useEquipmentData } from "@/hooks/useEquipmentData";
import BorrowRequestForm from "@/components/BorrowRequestForm";
import FeedbackMessage from "@/components/FeedbackMessage";
import LoadingMessage from "@/components/LoadingMessage";
import PageHeading from "@/components/PageHeading";
import StatusBadge from "@/components/StatusBadge";

export default function EquipmentCatalog() {
  const { equipment, categories, isLoading, errorMessage, refresh } =
    useEquipmentData();
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [selectedEquipment, setSelectedEquipment] = useState(null);

  const filteredEquipment = useMemo(() => {
    const query = search.trim().toLowerCase();

    return equipment.filter((item) => {
      const matchesCategory =
        categoryId === "all" || item.category_id === categoryId;
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        (item.description || "").toLowerCase().includes(query) ||
        item.category_name.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [categoryId, equipment, search]);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
      <PageHeading
        description="Browse equipment available from the Institute of Computing lab."
        eyebrow="Equipment library"
        title="Lab equipment"
      />

      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 sm:p-5">
        <div>
          <label
            className="mb-1 block text-sm font-medium"
            htmlFor="equipment-search"
          >
            Search equipment
          </label>
          <input
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 shadow-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            id="equipment-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, category, or description"
            type="search"
            value={search}
          />
        </div>
        <div>
          <label
            className="mb-1 block text-sm font-medium"
            htmlFor="category-filter"
          >
            Filter by category
          </label>
          <select
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 shadow-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            id="category-filter"
            onChange={(event) => setCategoryId(event.target.value)}
            value={categoryId}
          >
            <option value="all">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <FeedbackMessage className="mt-6" message={errorMessage} />
      {isLoading ? (
        <LoadingMessage className="mt-8">Loading equipment...</LoadingMessage>
      ) : filteredEquipment.length ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEquipment.map((item) => (
            <article
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50 transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/10"
              key={item.id}
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-semibold text-slate-950 group-hover:text-blue-800">
                  {item.name}
                </h2>
                <StatusBadge status={item.status} />
              </div>
              <p className="mt-2 text-sm text-slate-600">
                Category: {item.category_name}
              </p>
              {item.description && (
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {item.description}
                </p>
              )}
              <button
                className="mt-5 w-full rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 px-4 py-2.5 font-semibold text-white shadow-sm shadow-blue-700/20 hover:from-blue-800 hover:to-indigo-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:bg-none disabled:text-slate-600 disabled:shadow-none"
                disabled={item.status !== "available"}
                onClick={() => setSelectedEquipment(item)}
                type="button"
              >
                {item.status === "available"
                  ? "Request to borrow"
                  : "Not available"}
              </button>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-8 rounded-lg border border-dashed border-slate-300 p-6 text-slate-600">
          No equipment matches your search.
        </p>
      )}
      {selectedEquipment && (
        <BorrowRequestForm
          equipment={selectedEquipment}
          onClose={() => setSelectedEquipment(null)}
          onSubmitted={refresh}
        />
      )}
    </section>
  );
}
