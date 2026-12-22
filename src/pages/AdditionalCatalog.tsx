import Layout from "../components/Layout";
import CategoryCatalogue from "../components/CategoryCatalogue";
import Reveal from "../components/Reveal";
import type { ProductCategory } from "../data/products";

export default function AdditionalCatalog({
  category,
  title,
  subtitle,
}: {
  category: ProductCategory;
  title: string;
  subtitle: string;
}) {
  return (
    <Layout>
      <section className="bg-forest-900 px-5 pb-14 pt-32 text-cream sm:px-8 sm:pb-20 lg:px-12">
        <Reveal>
          <div className="mx-auto max-w-[1100px]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.22em] text-gold">
              Product Catalogue
            </p>
            <h1 className="font-serif-display mt-4 text-4xl leading-tight sm:text-5xl">
              {title}
            </h1>
            <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-cream/75">
              {subtitle}
            </p>
          </div>
        </Reveal>
      </section>
      <CategoryCatalogue category={category} />
    </Layout>
  );
}
