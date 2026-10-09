import { loadSharedRecipe } from "@/lib/share-store";
import { cleanShareCode, isShareCode } from "@/lib/share-path";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const clean = cleanShareCode(id);
    if (!isShareCode(clean)) {
      return Response.json({ error: "Invalid share link." }, { status: 400 });
    }

    const recipe = await loadSharedRecipe(clean);
    if (!recipe) {
      return Response.json({ error: "Share link not found." }, { status: 404 });
    }

    return Response.json({ recipe });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load share.";
    return Response.json({ error: message }, { status: 500 });
  }
}
