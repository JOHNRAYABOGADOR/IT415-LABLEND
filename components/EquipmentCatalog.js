"use client";

import { useMemo, useState } from "react";
import { useEquipmentData } from "@/hooks/useEquipmentData";
import BorrowRequestForm from "@/components/BorrowRequestForm";

const statusStyles = {
  available: "bg-green-100 text-green-800",
  borrowed: "bg-amber-100 text-amber-800",
  maintenance: "bg-slate-200 text-slate-700",
};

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
    <section className="mx-auto w-full max-w-7xl px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950">
        Lab equipment
      </h1>
      <p className="mt-3 max-w-2xl text-slate-600">
        Browse equipment available from the Institute of Computing lab.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="equipment-search">
            Search equipment
          </label>
          <input
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
            id="equipment-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, category, or description"
            type="search"
            value={search}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="category-filter">
            Filter by category
          </label>
          <select
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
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

      {errorMessage && (
        <p aria-live="polite" className="mt-6 text-sm text-red-700" role="alert">
          {errorMessage}
        </p>
      )}
      {isLoading ? (
        <p className="mt-8 text-slate-600">Loading equipment...</p>
      ) : filteredEquipment.length ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEquipment.map((item) => (
            <article
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              key={item.id}
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-semibold text-slate-950">
                  {item.name}
                </h2>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    statusStyles[item.status] || "bg-slate-100 text-slate-700"
                  }`}
                >
                  {item.status}
                </span>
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
                className="mt-5 w-full rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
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
