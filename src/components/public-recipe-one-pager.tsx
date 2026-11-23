"use client";

import { WarningIcon } from "@phosphor-icons/react";
import { useLocale } from "@/components/locale-provider";
import { formatIngredient, groupIngredients } from "@/lib/ingredients";
import { DEFAULT_IMAGE_POSITION } from "@/lib/image-position";
import { shareThemeForRecipe } from "@/lib/share-theme";
import type { Recipe } from "@/lib/types";
import type { CSSProperties } from "react";

export function PublicRecipeOnePager({ recipe }: { recipe: Recipe }) {
  const { t } = useLocale();
  const theme = shareThemeForRecipe(recipe);
  const groups = groupIngredients(recipe.ingredients);

  const pageStyle = {
    ...theme.vars,
    backgroundColor: theme.background,
    backgroundImage: theme.pattern,
    backgroundSize: theme.tileSize,
    backgroundRepeat: "repeat",
    color: "var(--share-fg)",
  } as CSSProperties;

  return (
    <div className="min-h-full px-4 py-8 sm:px-6 sm:py-12" style={pageStyle}>
      <article
        className="mx-auto w-full max-w-xl overflow-hidden rounded-3xl border shadow-sm"
        style={{
          backgroundColor: "var(--share-card)",
          borderColor: "var(--share-border)",
        }}
      >
        {recipe.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={recipe.imageUrl}
            alt=""
            className="h-56 w-full object-cover sm:h-72"
            style={{
              objectPosition: recipe.imagePosition ?? DEFAULT_IMAGE_POSITION,
            }}
          />
        ) : null}

        <div className="space-y-6 p-5 sm:p-7">
          <header className="space-y-2">
            <h1 className="font-heading text-4xl font-bold tracking-tight">
              {recipe.title}
            </h1>
            <p className="text-sm" style={{ color: "var(--share-muted)" }}>
              {recipe.servings}{" "}
              {recipe.servings === 1 ? t("card.serving") : t("card.servings")}
            </p>
          </header>

          {recipe.nextDay ? (
            <div
              className="rounded-2xl border px-3 py-2.5 text-sm"
              style={{
                borderColor: "color-mix(in oklab, var(--share-primary) 35%, transparent)",
                backgroundColor:
                  "color-mix(in oklab, var(--share-primary) 12%, var(--share-card))",
              }}
            >
              <p className="flex items-center gap-2 font-medium">
                <WarningIcon
                  className="size-4"
                  style={{ color: "var(--share-primary)" }}
                />
                {t("import.nextDay")}
              </p>
              {recipe.nextDayNote ? (
                <p className="mt-1" style={{ color: "var(--share-muted)" }}>
                  {recipe.nextDayNote}
                </p>
              ) : (
                <p className="mt-1" style={{ color: "var(--share-muted)" }}>
                  {t("recipe.nextDayDefault")}
                </p>
              )}
            </div>
          ) : null}

          <section>
            <h2 className="font-heading text-2xl">{t("import.ingredients")}</h2>
            <div className="mt-3 space-y-4">
              {groups.map((group) => (
                <div key={group.section ?? "__main__"}>
                  {group.section ? (
                    <h3 className="font-heading mb-2 text-lg tracking-tight">
                      {group.section}
                    </h3>
                  ) : null}
                  <ul
                    className="overflow-hidden rounded-3xl border"
                    style={{
                      borderColor: "var(--share-border)",
                      backgroundColor: "var(--share-card)",
                    }}
                  >
                    {group.items.map(({ ingredient, index }) => (
                      <li
                        key={`${ingredient.raw}-${index}`}
                        className="px-4 py-2.5 text-sm"
                        style={
                          index === 0
                            ? undefined
                            : {
                                borderTopWidth: 1,
                                borderTopStyle: "solid",
                                borderTopColor: "var(--share-border)",
                              }
                        }
                      >
                        {formatIngredient(ingredient, 1)}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-heading text-2xl">{t("import.method")}</h2>
            {recipe.instructions.length === 0 ? (
              <p className="mt-3 text-sm" style={{ color: "var(--share-muted)" }}>
                {t("cook.noSteps")}
              </p>
            ) : (
              <ol className="mt-3 space-y-3">
                {recipe.instructions.map((step, index) => (
                  <li key={`${index}-${step.text.slice(0, 24)}`} className="flex gap-3">
                    <span
                      className="grid size-7 shrink-0 place-items-center rounded-full text-sm font-medium"
                      style={{
                        backgroundColor:
                          "color-mix(in oklab, var(--share-primary) 14%, var(--share-card))",
                        color: "var(--share-primary)",
                      }}
                    >
                      {index + 1}
                    </span>
                    <p className="text-base leading-relaxed">{step.text}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {recipe.notes?.trim() ? (
            <section>
              <h2 className="font-heading text-xl">{t("form.notes")}</h2>
              <p
                className="mt-2 whitespace-pre-wrap text-base leading-relaxed"
                style={{ color: "var(--share-muted)" }}
              >
                {recipe.notes.trim()}
              </p>
            </section>
          ) : null}
        </div>
      </article>
    </div>
  );
}
