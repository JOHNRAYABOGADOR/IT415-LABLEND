"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function useEquipmentData() {
  const [equipment, setEquipment] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();
      const [equipmentResult, categoriesResult] = await Promise.all([
        supabase
          .from("equipment")
          .select("id, name, description, category_id, status")
          .order("name"),
        supabase.from("categories").select("id, name").order("name"),
      ]);

      if (equipmentResult.error) throw equipmentResult.error;
      if (categoriesResult.error) throw categoriesResult.error;

      const categoryNames = new Map(
        categoriesResult.data.map((category) => [category.id, category.name]),
      );

      setEquipment(
        equipmentResult.data.map((item) => ({
          ...item,
          category_name: categoryNames.get(item.category_id) || "Unknown category",
        })),
      );
      setCategories(categoriesResult.data);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not load equipment.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void refresh();
    }, 0);

    return () => clearTimeout(timer);
  }, [refresh]);

  return { equipment, categories, isLoading, errorMessage, refresh };
}
