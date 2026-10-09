import { normalizeRecipe } from "@/lib/normalize";
import { cleanShareCode, isShareCode } from "@/lib/share-path";
import { createClient } from "@/lib/supabase/server";
import type { Recipe } from "@/lib/types";

export async function loadSharedRecipe(code: string): Promise<Recipe | null> {
  const clean = cleanShareCode(code);
  if (!isShareCode(clean)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipe_shares")
    .select("recipe")
    .eq("id", clean)
    .maybeSingle();

  if (error || !data?.recipe) return null;
  return normalizeRecipe(data.recipe as Recipe);
}
