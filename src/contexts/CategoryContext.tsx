import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  ReactNode,
} from "react";
import { supabase } from "../utils/supabase-client";
import { Database } from "../database.types";

export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type CategoryInsert = Database["public"]["Tables"]["categories"]["Insert"];
export type CategoryUpdate = Database["public"]["Tables"]["categories"]["Update"];

interface CategoryContextProps {
  loading: boolean;
  /** Categories visible in lists and pickers (not soft-deleted). */
  categories: Category[];
  activeCategories: Category[];
  createCategory: (category: CategoryInsert) => Promise<boolean>;
  updateCategory: (categoryId: string, updates: CategoryUpdate) => Promise<boolean>;
  deleteCategory: (categoryId: string) => Promise<boolean>;
  toggleCategoryActive: (categoryId: string) => Promise<boolean>;
  /** Resolves any category by id, including soft-deleted (for inventory labels). */
  getCategoryById: (categoryId: string) => Category | undefined;
}

const CategoryContext = createContext<CategoryContextProps | undefined>(undefined);

function isCategoryVisible(category: Category): boolean {
  return category.deleted_at === null || category.deleted_at === undefined;
}

/**
 * CategoryProvider component that manages category state and provides category-related functions
 */
export function CategoryProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState<boolean>(true);
  const [allCategories, setAllCategories] = useState<Category[]>([]);

  const categories = useMemo(
    () => allCategories.filter(isCategoryVisible),
    [allCategories]
  );

  const activeCategories = useMemo(
    () => categories.filter((category) => category.active !== false),
    [categories]
  );

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);

        const { data, error } = await supabase
          .from("categories")
          .select("*")
          .order("name", { ascending: true });

        if (error) {
          console.error("CategoryContext - Error fetching categories:", error);
          setAllCategories([]);
        } else {
          setAllCategories(data || []);
        }
      } catch (error) {
        console.error("CategoryContext - Exception fetching categories:", error);
        setAllCategories([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();

    const subscription = supabase
      .channel("categories-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "categories",
        },
        (payload) => {
          if (payload.eventType === "INSERT" && payload.new) {
            const inserted = payload.new as Category;
            setAllCategories((prev) =>
              [...prev, inserted].sort((a, b) => (a.name || "").localeCompare(b.name || ""))
            );
          } else if (payload.eventType === "UPDATE" && payload.new) {
            const updated = payload.new as Category;
            setAllCategories((prev) =>
              prev
                .map((category) => (category.id === updated.id ? updated : category))
                .sort((a, b) => (a.name || "").localeCompare(b.name || ""))
            );
          } else if (payload.eventType === "DELETE" && payload.old) {
            setAllCategories((prev) =>
              prev.filter((category) => category.id !== payload.old.id)
            );
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe().catch((error: unknown) => {
        console.error("CategoryContext - Error unsubscribing:", error);
      });
    };
  }, []);

  const createCategory = useCallback(async (category: CategoryInsert): Promise<boolean> => {
    try {
      const { error } = await supabase.from("categories").insert([category]);

      if (error) {
        console.error("CategoryContext - Error creating category:", error);
        return false;
      }

      console.log("CategoryContext - Successfully created category");
      return true;
    } catch (error) {
      console.error("CategoryContext - Exception creating category:", error);
      return false;
    }
  }, []);

  const updateCategory = useCallback(
    async (categoryId: string, updates: CategoryUpdate): Promise<boolean> => {
      try {
        const { error } = await supabase
          .from("categories")
          .update(updates)
          .eq("id", categoryId);

        if (error) {
          console.error("CategoryContext - Error updating category:", error);
          return false;
        }

        console.log("CategoryContext - Successfully updated category");
        return true;
      } catch (error) {
        console.error("CategoryContext - Exception updating category:", error);
        return false;
      }
    },
    []
  );

  /**
   * Soft-delete a category (sets deleted_at). Products keep their category_id.
   */
  const deleteCategory = useCallback(async (categoryId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from("categories")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", categoryId)
        .is("deleted_at", null);

      if (error) {
        console.error("CategoryContext - Error hiding category:", error);
        return false;
      }

      const hiddenAt = new Date().toISOString();
      setAllCategories((prev) =>
        prev.map((category) =>
          category.id === categoryId ? { ...category, deleted_at: hiddenAt } : category
        )
      );
      console.log("CategoryContext - Successfully hid category");
      return true;
    } catch (error) {
      console.error("CategoryContext - Exception hiding category:", error);
      return false;
    }
  }, []);

  const toggleCategoryActive = useCallback(
    async (categoryId: string): Promise<boolean> => {
      const category = allCategories.find((cat) => cat.id === categoryId);
      if (!category) {
        console.error("CategoryContext - Category not found");
        return false;
      }

      return updateCategory(categoryId, { active: !category.active });
    },
    [allCategories, updateCategory]
  );

  const getCategoryById = useCallback(
    (categoryId: string): Category | undefined => {
      return allCategories.find((category) => category.id === categoryId);
    },
    [allCategories]
  );

  const value: CategoryContextProps = {
    loading,
    categories,
    activeCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    toggleCategoryActive,
    getCategoryById,
  };

  return <CategoryContext.Provider value={value}>{children}</CategoryContext.Provider>;
}

/**
 * Hook to use the CategoryContext
 */
export function useCategoryContext(): CategoryContextProps {
  const context = useContext(CategoryContext);
  if (context === undefined) {
    throw new Error("useCategoryContext must be used within a CategoryProvider");
  }
  return context;
}