import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PublicRecipeOnePager } from "@/components/public-recipe-one-pager";
import { getSessionUser } from "@/lib/session-user";
import { loadSharedRecipe } from "@/lib/share-store";
import { cleanShareCode, isShareCode, slugFromTitle } from "@/lib/share-path";

type PageParams = Promise<{ code: string; slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: PageParams;
}): Promise<Metadata> {
  const { code } = await params;
  if (!isShareCode(code)) return { title: "Recipe" };
  const recipe = await loadSharedRecipe(code);
  if (!recipe) return { title: "Recipe" };
  return {
    title: recipe.title,
    description: `${recipe.servings} servings · ${recipe.ingredients.length} ingredients`,
    openGraph: recipe.imageUrl
      ? { images: [{ url: recipe.imageUrl }] }
      : undefined,
  };
}

export default async function PublicSharePage({ params }: { params: PageParams }) {
  const { code, slug } = await params;
  if (!isShareCode(code)) notFound();

  const clean = cleanShareCode(code);
  const user = await getSessionUser();
  if (user) {
    redirect(`/import?c=${encodeURIComponent(clean)}`);
  }

  const recipe = await loadSharedRecipe(clean);
  if (!recipe) notFound();

  const canonical = slugFromTitle(recipe.title);
  if (slug !== canonical) {
    redirect(`/${clean}/${canonical}`);
  }

  return <PublicRecipeOnePager recipe={recipe} />;
}
