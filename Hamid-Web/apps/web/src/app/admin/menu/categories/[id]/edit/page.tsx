import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, menuCategories, menuCategoryTranslations, media } from "@hamid/db";
import { MenuCategoryForm } from "@/components/admin/menu/category-form";

export default async function EditMenuCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const categoryId = Number(id);

  const [[found], translations] = await Promise.all([
    db
      .select({ category: menuCategories, image: { id: media.id, url: media.url } })
      .from(menuCategories)
      .leftJoin(media, eq(media.id, menuCategories.imageMediaId))
      .where(eq(menuCategories.id, categoryId))
      .limit(1),
    db.select().from(menuCategoryTranslations).where(eq(menuCategoryTranslations.categoryId, categoryId)),
  ]);
  if (!found) notFound();
  const { category, image } = found;
  const en = translations.find((t) => t.locale === "en");
  const ar = translations.find((t) => t.locale === "ar");

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-bold text-on-surface">Edit Menu Category</h1>
      <MenuCategoryForm
        categoryId={categoryId}
        defaultValues={{
          slug: category.slug,
          icon: category.icon ?? "",
          sortOrder: category.sortOrder,
          isActive: category.isActive,
          name: { en: en?.name ?? "", ar: ar?.name ?? "" },
          description: { en: en?.description ?? "", ar: ar?.description ?? "" },
          image,
        }}
      />
    </div>
  );
}
