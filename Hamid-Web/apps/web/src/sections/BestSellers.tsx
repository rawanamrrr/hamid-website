import { ScrollRow } from "@/components/site/scroll-row";
import ProductCard from "@/components/ProductCard";
import { getBestSellerProducts } from "@/lib/store/queries";
import { getLocale, getDict } from "@/lib/i18n";

export default async function BestSellers() {
  const [locale, dict] = await Promise.all([getLocale(), getDict()]);
  // getBestSellerProducts is now itself cached (see store/queries.ts) — no
  // extra withDbTimeout wrapper needed, and the .catch keeps a DB blip from
  // taking the section down.
  const bestSellers = await getBestSellerProducts(locale, 8).catch(() => []);

  if (bestSellers.length === 0) return null;

  return (
    <section className="py-12 md:py-20 bg-[#EEE5D4]">
      <div className="px-5 md:px-16 max-w-[1280px] mx-auto">
        <ScrollRow title={dict.home.bestSellers.title}>
          {bestSellers.map((p) => (
            <div key={p.id} className="min-w-[220px] md:min-w-[300px] flex-shrink-0">
              <ProductCard
                productId={p.id}
                slug={p.slug}
                name={p.name}
                price={p.price}
                compareAtPrice={p.compareAtPrice}
                rating={p.rating}
                tag={p.tag}
                badge={p.badge}
                image={p.image}
                alt={p.alt}
                addToCartLabel={dict.product.addToCart}
                addedLabel={dict.product.added}
              />
            </div>
          ))}
        </ScrollRow>
      </div>
    </section>
  );
}
