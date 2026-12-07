"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useEquipmentData } from "@/hooks/useEquipmentData";
import FeedbackMessage from "@/components/FeedbackMessage";
import LoadingMessage from "@/components/LoadingMessage";
import PageHeading from "@/components/PageHeading";

const emptyEquipmentForm = {
  name: "",
  description: "",
  category_id: "",
  status: "available",
};

const statuses = ["available", "borrowed", "maintenance"];

export default function AdminEquipmentManager() {
  const { equipment, categories, isLoading, errorMessage, refresh } =
    useEquipmentData();
  const [equipmentForm, setEquipmentForm] = useState(emptyEquipmentForm);
  const [editingEquipmentId, setEditingEquipmentId] = useState(null);
  const [equipmentFeedback, setEquipmentFeedback] = useState(null);
  const [isSavingEquipment, setIsSavingEquipment] = useState(false);
  const [deletingEquipmentId, setDeletingEquipmentId] = useState(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryFeedback, setCategoryFeedback] = useState(null);
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState(null);

  async function handleEquipmentSubmit(event) {
    event.preventDefault();
    setEquipmentFeedback(null);

    const name = equipmentForm.name.trim();
    if (!name) {
      setEquipmentFeedback({ type: "error", message: "Enter an equipment name." });
      return;
    }

    setIsSavingEquipment(true);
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
    } finally {
      setIsSavingEquipment(false);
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
    setDeletingEquipmentId(item.id);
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
    } finally {
      setDeletingEquipmentId(null);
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

    setIsSavingCategory(true);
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
    } finally {
      setIsSavingCategory(false);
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

    setIsSavingCategory(true);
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
    } finally {
      setIsSavingCategory(false);
    }
  }

  async function deleteCategory(category) {
    if (!window.confirm(`Delete category "${category.name}"? This cannot be undone.`)) {
      return;
    }

    setCategoryFeedback(null);
    setDeletingCategoryId(category.id);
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
    } finally {
      setDeletingCategoryId(null);
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
      <PageHeading
        description="Add, update, and remove lab equipment and categories."
        eyebrow="Admin workspace"
        title="Manage equipment"
      />

      <FeedbackMessage className="mt-6" message={errorMessage} />

      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50 sm:p-6">
        <h2 className="text-xl font-semibold text-slate-950">Categories</h2>
        <form className="mt-4 flex flex-wrap gap-3" onSubmit={addCategory}>
          <label className="sr-only" htmlFor="new-category">
            New category name
          </label>
          <input
            className="min-w-60 flex-1 rounded-xl border border-slate-300 px-3 py-2.5 shadow-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            id="new-category"
            onChange={(event) => setNewCategoryName(event.target.value)}
            placeholder="New category name"
            required
            value={newCategoryName}
          />
          <button
            className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800"
            disabled={isSavingCategory || deletingCategoryId !== null}
            type="submit"
          >
            {isSavingCategory ? "Saving..." : "Add category"}
          </button>
        </form>
        <FeedbackMessage
          className="mt-4"
          message={categoryFeedback?.message}
          type={categoryFeedback?.type}
        />

        {isLoading ? (
          <LoadingMessage className="mt-4">Loading categories...</LoadingMessage>
        ) : categories.length ? (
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
                      className="min-w-48 flex-1 rounded-xl border border-slate-300 px-3 py-2.5 shadow-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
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
                      className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800 disabled:opacity-60"
                      disabled={isSavingCategory}
                      type="submit"
                    >
                      {isSavingCategory ? "Saving..." : "Save"}
                    </button>
                    <button
                      className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100"
                      onClick={() => setEditingCategory(null)}
                      disabled={isSavingCategory}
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
                        className="rounded-md border border-slate-300 px-3 py-2 hover:bg-slate-100 disabled:opacity-60"
                        disabled={
                          isSavingCategory || deletingCategoryId !== null
                        }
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
                        className="rounded-md border border-red-300 px-3 py-2 text-red-700 hover:bg-red-50 disabled:opacity-60"
                        disabled={
                          isSavingCategory || deletingCategoryId !== null
                        }
                        onClick={() => deleteCategory(category)}
                        type="button"
                      >
                        {deletingCategoryId === category.id
                          ? "Deleting..."
                          : "Delete"}
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-slate-600">
            No categories yet. Add a category before adding equipment.
          </p>
        )}
      </section>

      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50 sm:p-6">
        <h2 className="text-xl font-semibold text-slate-950">
          {editingEquipmentId ? "Edit equipment" : "Add equipment"}
        </h2>
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={handleEquipmentSubmit}>
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="equipment-name">
              Name
            </label>
            <input
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 shadow-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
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
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 shadow-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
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
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 shadow-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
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
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 shadow-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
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
              disabled={
                !categories.length ||
                isSavingEquipment ||
                deletingEquipmentId !== null
              }
              type="submit"
            >
              {isSavingEquipment
                ? "Saving..."
                : editingEquipmentId
                  ? "Save changes"
                  : "Add equipment"}
            </button>
            {editingEquipmentId && (
              <button
                className="rounded-lg border border-slate-300 px-4 py-2 hover:bg-slate-100"
                disabled={isSavingEquipment}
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
        <FeedbackMessage
          className="mt-4"
          message={equipmentFeedback?.message}
          type={equipmentFeedback?.type}
        />
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-slate-950">Equipment list</h2>
        {isLoading ? (
          <LoadingMessage className="mt-4">Loading equipment...</LoadingMessage>
        ) : equipment.length ? (
          <div
            aria-label="Equipment list. Scroll horizontally to view all columns."
            className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm focus-visible:outline-2 focus-visible:outline-blue-700"
            role="region"
            tabIndex={0}
          >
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
                          className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100 disabled:opacity-60"
                          disabled={
                            isSavingEquipment || deletingEquipmentId !== null
                          }
                          onClick={() => startEditingEquipment(item)}
                          type="button"
                        >
                          Edit
                        </button>
                        <button
                          className="rounded-md border border-red-300 px-3 py-1.5 text-red-700 hover:bg-red-50 disabled:opacity-60"
                          disabled={
                            isSavingEquipment || deletingEquipmentId !== null
                          }
                          onClick={() => deleteEquipment(item)}
                          type="button"
                        >
                          {deletingEquipmentId === item.id
                            ? "Deleting..."
                            : "Delete"}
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
