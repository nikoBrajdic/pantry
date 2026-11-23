import { formatIngredientsText, parseIngredientList } from "./ingredients";
import { normalizeImagePosition } from "./image-position";
import { newId } from "./storage";
import type {
  Difficulty,
  ExtractedRecipe,
  Nutrition,
  Pace,
  Recipe,
  RecipeList,
  RecipeStep,
} from "./types";

export type RecipeDraft = {
  id?: string;
  title: string;
  sourceUrl: string;
  imageUrl: string;
  imagePosition: string;
  servings: number;
  ingredientsText: string;
  steps: RecipeStep[];
  tags: string[];
  difficulty: Difficulty;
  pace: Pace;
  nextDay: boolean;
  nextDayNote: string;
  notes: string;
  nutrition?: Nutrition;
  list: RecipeList;
};

export function emptyDraft(): RecipeDraft {
  return {
    title: "",
    sourceUrl: "",
    imageUrl: "",
    imagePosition: "50% 50%",
    servings: 4,
    ingredientsText: "",
    steps: [{ text: "" }],
    tags: [],
    difficulty: "easy",
    pace: "quick",
    nextDay: false,
    nextDayNote: "",
    notes: "",
    nutrition: undefined,
    list: "wishlist",
  };
}

export function draftFromExtracted(extracted: ExtractedRecipe): RecipeDraft {
  return {
    ...emptyDraft(),
    title: extracted.title,
    sourceUrl: extracted.sourceUrl,
    imageUrl: extracted.imageUrl ?? "",
    servings: extracted.servings || 4,
    ingredientsText: formatIngredientsText(extracted.ingredients),
    steps: extracted.instructions.length
      ? extracted.instructions.map((text) => ({ text }))
      : [{ text: "" }],
    pace: extracted.suggestedPace ?? "quick",
    nutrition: extracted.nutrition,
  };
}

export function draftFromRecipe(recipe: Recipe): RecipeDraft {
  return {
    id: recipe.id,
    title: recipe.title,
    sourceUrl: recipe.sourceUrl ?? "",
    imageUrl: recipe.imageUrl ?? "",
    imagePosition: recipe.imagePosition ?? "50% 50%",
    servings: recipe.servings,
    ingredientsText: formatIngredientsText(recipe.ingredients),
    steps: recipe.instructions.length
      ? recipe.instructions.map((step) => ({ ...step }))
      : [{ text: "" }],
    tags: recipe.tags,
    difficulty: recipe.difficulty,
    pace: recipe.pace,
    nextDay: recipe.nextDay,
    nextDayNote: recipe.nextDayNote ?? "",
    notes: recipe.notes ?? "",
    nutrition: recipe.nutrition,
    list: recipe.list ?? "wishlist",
  };
}

export function recipeFromDraft(draft: RecipeDraft, existing?: Recipe): Recipe {
  const now = new Date().toISOString();
  return {
    id: draft.id ?? existing?.id ?? newId(),
    title: draft.title.trim() || "Untitled recipe",
    sourceUrl: draft.sourceUrl.trim() || undefined,
    imageUrl: draft.imageUrl.trim() || undefined,
    imagePosition: draft.imageUrl.trim()
      ? normalizeImagePosition(draft.imagePosition)
      : undefined,
    servings: Math.max(1, Number(draft.servings) || 1),
    ingredients: parseIngredientList(draft.ingredientsText.split(/\r?\n/)),
    instructions: draft.steps
      .map((step) => ({
        text: step.text.replace(/^\d+[.)]\s*/, "").trim(),
        timerMinutes: step.timerMinutes,
      }))
      .filter((step) => step.text)
      .map((step) =>
        step.timerMinutes === undefined
          ? { text: step.text }
          : { text: step.text, timerMinutes: step.timerMinutes },
      ),
    tags: draft.tags,
    difficulty: draft.difficulty,
    pace: draft.pace,
    nextDay: draft.nextDay,
    nextDayNote: draft.nextDayNote.trim() || undefined,
    notes: draft.notes.trim() || undefined,
    nutrition: draft.nutrition ?? existing?.nutrition,
    list: draft.list,
    timesCooked: existing?.timesCooked ?? 0,
    lastCookedAt: existing?.lastCookedAt,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}
