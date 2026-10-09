import { ImageResponse } from "next/og";
import { loadSharedRecipe } from "@/lib/share-store";
import { cleanShareCode, isShareCode } from "@/lib/share-path";

export const runtime = "nodejs";

export const size = {
  width: 1200,
  height: 630,
};

function parseDataUrl(url: string): { contentType: string; bytes: Buffer } | null {
  const match = url.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
  if (!match?.[1] || !match[2]) return null;
  try {
    return {
      contentType: match[1],
      bytes: Buffer.from(match[2], "base64"),
    };
  } catch {
    return null;
  }
}

function fallbackCard(title: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          padding: 64,
          background: "linear-gradient(145deg, #e8f0e9 0%, #f5f1e8 55%, #efe6d8 100%)",
        }}
      >
        <div
          style={{
            fontSize: 28,
            fontWeight: 600,
            color: "#4a7c59",
            marginBottom: 16,
          }}
        >
          Recipe
        </div>
        <div
          style={{
            fontSize: 64,
            fontWeight: 700,
            color: "#2a3224",
            lineHeight: 1.15,
            maxWidth: 1000,
          }}
        >
          {title.slice(0, 80)}
        </div>
      </div>
    ),
    { ...size },
  );
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string; slug: string }> },
) {
  const { code } = await context.params;
  const clean = cleanShareCode(code);
  if (!isShareCode(clean)) {
    return fallbackCard("Recipe");
  }

  const recipe = await loadSharedRecipe(clean);
  const title = recipe?.title?.trim() || "Recipe";
  const imageUrl = recipe?.imageUrl;

  if (imageUrl?.startsWith("data:image/")) {
    const parsed = parseDataUrl(imageUrl);
    if (parsed) {
      return new Response(new Uint8Array(parsed.bytes), {
        headers: {
          "Content-Type": parsed.contentType,
          "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        },
      });
    }
  }

  if (imageUrl?.startsWith("http://") || imageUrl?.startsWith("https://")) {
    try {
      const upstream = await fetch(imageUrl, {
        headers: { Accept: "image/*" },
        next: { revalidate: 86400 },
      });
      if (upstream.ok) {
        const bytes = await upstream.arrayBuffer();
        const type = upstream.headers.get("content-type") || "image/jpeg";
        if (type.startsWith("image/")) {
          return new Response(bytes, {
            headers: {
              "Content-Type": type,
              "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
            },
          });
        }
      }
    } catch {
      // fall through to title card
    }
  }

  return fallbackCard(title);
}
