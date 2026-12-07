"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useEquipmentData } from "@/hooks/useEquipmentData";

const emptyEquipmentForm = {
  name: "",
  description: "",
  category_id: "",
  status: "available",
};

const statuses = ["available", "borrowed", "maintenance"];

function FeedbackMessage({ feedback }) {
  if (!feedback) return null;

  const color =
    feedback.type === "success" ? "text-green-700" : "text-red-700";

  return (
    <p
      aria-live="polite"
      className={`mt-4 text-sm ${color}`}
      role={feedback.type === "error" ? "alert" : "status"}
    >
      {feedback.message}
    </p>
  );
}

export default function AdminEquipmentManager() {
  const { equipment, categories, isLoading, errorMessage, refresh } =
    useEquipmentData();
  const [equipmentForm, setEquipmentForm] = useState(emptyEquipmentForm);
  const [editingEquipmentId, setEditingEquipmentId] = useState(null);
  const [equipmentFeedback, setEquipmentFeedback] = useState(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryFeedback, setCategoryFeedback] = useState(null);

  async function handleEquipmentSubmit(event) {
    event.preventDefault();
    setEquipmentFeedback(null);

    const name = equipmentForm.name.trim();
    if (!name) {
      setEquipmentFeedback({ type: "error", message: "Enter an equipment name." });
      return;
    }

    try {
      const supabase = createClient();
      const payload = {
        name,
        description: equipmentForm.description.trim() || null,
        category_id: equipmentForm.category_id,
        status: equipmentForm.status,
      };
      const query = editingEquipmentId
        ? supabase
            .from("equipment")
            .update(payload)
            .eq("id", editingEquipmentId)
        : supabase.from("equipment").insert(payload);
      const { data, error } = await query.select("id").maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("No equipment record was saved.");

      setEquipmentFeedback({
        type: "success",
        message: editingEquipmentId
          ? "Equipment updated successfully."
          : "Equipment added successfully.",
      });
      setEquipmentForm(emptyEquipmentForm);
      setEditingEquipmentId(null);
      await refresh();
    } catch (error) {
      setEquipmentFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Could not save equipment.",
      });
    }
  }

  function startEditingEquipment(item) {
    setEditingEquipmentId(item.id);
    setEquipmentForm({
      name: item.name,
      description: item.description || "",
      category_id: item.category_id,
      status: item.status,
    });
    setEquipmentFeedback(null);
  }

  async function deleteEquipment(item) {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) return;

    setEquipmentFeedback(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("equipment")
        .delete()
        .eq("id", item.id)
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("No equipment record was deleted.");

      setEquipmentFeedback({
        type: "success",
        message: "Equipment deleted successfully.",
      });
      if (editingEquipmentId === item.id) {
        setEditingEquipmentId(null);
        setEquipmentForm(emptyEquipmentForm);
      }
      await refresh();
    } catch (error) {
      setEquipmentFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Could not delete equipment.",
      });
    }
  }

  async function addCategory(event) {
    event.preventDefault();
    setCategoryFeedback(null);
    const name = newCategoryName.trim();

    if (!name) {
      setCategoryFeedback({ type: "error", message: "Enter a category name." });
      return;
    }

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("categories")
        .insert({ name })
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("No category was created.");

      setNewCategoryName("");
      setCategoryFeedback({
        type: "success",
        message: "Category added successfully.",
      });
      await refresh();
    } catch (error) {
      setCategoryFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Could not add category.",
      });
    }
  }

  async function saveCategory(event) {
    event.preventDefault();
    setCategoryFeedback(null);
    const name = editingCategory?.name.trim();

    if (!name) {
      setCategoryFeedback({ type: "error", message: "Enter a category name." });
      return;
    }

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("categories")
        .update({ name })
        .eq("id", editingCategory.id)
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("No category was updated.");

      setEditingCategory(null);
      setCategoryFeedback({
        type: "success",
        message: "Category updated successfully.",
      });
      await refresh();
    } catch (error) {
      setCategoryFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Could not update category.",
      });
    }
  }

  async function deleteCategory(category) {
    if (!window.confirm(`Delete category "${category.name}"? This cannot be undone.`)) {
      return;
    }

    setCategoryFeedback(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("categories")
        .delete()
        .eq("id", category.id)
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("No category was deleted.");

      setCategoryFeedback({
        type: "success",
        message: "Category deleted successfully.",
      });
      await refresh();
    } catch (error) {
      setCategoryFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Could not delete category.",
      });
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950">
        Manage equipment
      </h1>
      <p className="mt-3 max-w-2xl text-slate-600">
        Add, update, and remove lab equipment and categories.
      </p>

      {errorMessage && (
        <p aria-live="polite" className="mt-6 text-sm text-red-700" role="alert">
          {errorMessage}
        </p>
      )}

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-semibold text-slate-950">Categories</h2>
        <form className="mt-4 flex flex-wrap gap-3" onSubmit={addCategory}>
          <label className="sr-only" htmlFor="new-category">
            New category name
          </label>
          <input
            className="min-w-60 flex-1 rounded-lg border border-slate-300 px-3 py-2"
            id="new-category"
            onChange={(event) => setNewCategoryName(event.target.value)}
            placeholder="New category name"
            required
            value={newCategoryName}
          />
          <button
            className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800"
            type="submit"
          >
            Add category
          </button>
        </form>
        <FeedbackMessage feedback={categoryFeedback} />

        {categories.length ? (
          <ul className="mt-5 divide-y divide-slate-200">
            {categories.map((category) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 py-3"
                key={category.id}
              >
                {editingCategory?.id === category.id ? (
                  <form
                    className="flex flex-1 flex-wrap gap-2"
                    onSubmit={saveCategory}
                  >
                    <label className="sr-only" htmlFor={`category-${category.id}`}>
                      Category name
                    </label>
                    <input
                      className="min-w-48 flex-1 rounded-lg border border-slate-300 px-3 py-2"
                      id={`category-${category.id}`}
                      onChange={(event) =>
                        setEditingCategory({
                          ...editingCategory,
                          name: event.target.value,
                        })
                      }
                      required
                      value={editingCategory.name}
                    />
                    <button
                      className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800"
                      type="submit"
                    >
                      Save
                    </button>
                    <button
                      className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100"
                      onClick={() => setEditingCategory(null)}
                      type="button"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <>
                    <span className="font-medium text-slate-800">
                      {category.name}
                    </span>
                    <div className="flex gap-2">
                      <button
                        className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100"
                        onClick={() =>
                          setEditingCategory({
                            id: category.id,
                            name: category.name,
                          })
                        }
                        type="button"
                      >
                        Edit
                      </button>
                      <button
                        className="rounded-md border border-red-300 px-3 py-2 text-red-700 hover:bg-red-50"
                        onClick={() => deleteCategory(category)}
                        type="button"
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        ) : (
          !isLoading && (
            <p className="mt-4 text-sm text-slate-600">
              No categories yet. Add a category before adding equipment.
            </p>
          )
        )}
      </section>

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-semibold text-slate-950">
          {editingEquipmentId ? "Edit equipment" : "Add equipment"}
        </h2>
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={handleEquipmentSubmit}>
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="equipment-name">
              Name
            </label>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              id="equipment-name"
              onChange={(event) =>
                setEquipmentForm({ ...equipmentForm, name: event.target.value })
              }
              required
              value={equipmentForm.name}
            />
          </div>
          <div>
            <label
              className="mb-1 block text-sm font-medium"
              htmlFor="equipment-category"
            >
              Category
            </label>
            <select
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
              id="equipment-category"
              onChange={(event) =>
                setEquipmentForm({
                  ...equipmentForm,
                  category_id: event.target.value,
                })
              }
              required
              value={equipmentForm.category_id}
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              className="mb-1 block text-sm font-medium"
              htmlFor="equipment-status"
            >
              Status
            </label>
            <select
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
              id="equipment-status"
              onChange={(event) =>
                setEquipmentForm({ ...equipmentForm, status: event.target.value })
              }
              value={equipmentForm.status}
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              className="mb-1 block text-sm font-medium"
              htmlFor="equipment-description"
            >
              Description
            </label>
            <textarea
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              id="equipment-description"
              onChange={(event) =>
                setEquipmentForm({
                  ...equipmentForm,
                  description: event.target.value,
                })
              }
              rows={3}
              value={equipmentForm.description}
            />
          </div>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button
              className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={!categories.length}
              type="submit"
            >
              {editingEquipmentId ? "Save changes" : "Add equipment"}
            </button>
            {editingEquipmentId && (
              <button
                className="rounded-lg border border-slate-300 px-4 py-2 hover:bg-slate-100"
                onClick={() => {
                  setEditingEquipmentId(null);
                  setEquipmentForm(emptyEquipmentForm);
                  setEquipmentFeedback(null);
                }}
                type="button"
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
        <FeedbackMessage feedback={equipmentFeedback} />
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-slate-950">Equipment list</h2>
        {isLoading ? (
          <p className="mt-4 text-slate-600">Loading equipment...</p>
        ) : equipment.length ? (
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {equipment.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {item.name}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {item.category_name}
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-600">
                      {item.status}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
                          onClick={() => startEditingEquipment(item)}
                          type="button"
                        >
                          Edit
                        </button>
                        <button
                          className="rounded-md border border-red-300 px-3 py-1.5 text-red-700 hover:bg-red-50"
                          onClick={() => deleteEquipment(item)}
                          type="button"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 rounded-lg border border-dashed border-slate-300 p-6 text-slate-600">
            No equipment has been added yet.
          </p>
        )}
      </section>
    </section>
  );
}
