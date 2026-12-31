import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, storeCategories, storeCategoryTranslations, media } from "@hamid/db";
import { StoreCategoryForm } from "@/components/admin/store/category-form";

export default async function EditStoreCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const categoryId = Number(id);

  const [[found], translations] = await Promise.all([
    db
      .select({ category: storeCategories, image: { id: media.id, url: media.url } })
      .from(storeCategories)
      .leftJoin(media, eq(media.id, storeCategories.imageMediaId))
      .where(eq(storeCategories.id, categoryId))
      .limit(1),
    db.select().from(storeCategoryTranslations).where(eq(storeCategoryTranslations.categoryId, categoryId)),
  ]);
  if (!found) notFound();
  const { category, image } = found;
  const en = translations.find((t) => t.locale === "en");
  const ar = translations.find((t) => t.locale === "ar");

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-bold text-on-surface">Edit Store Category</h1>
      <StoreCategoryForm
        categoryId={categoryId}
        defaultValues={{
          slug: category.slug,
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
