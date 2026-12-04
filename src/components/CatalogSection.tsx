import { useState } from 'react';
import { Box, CreditCard, Plus } from 'lucide-react';
import { CATALOG_PRODUCTS, CatalogProduct } from '../data/catalog';
import { formatInr } from '../utils/currency';

interface CatalogSectionProps {
  products?: CatalogProduct[];
  onPreviewIn3D: (product: CatalogProduct) => void;
  onQuickAdd: (product: CatalogProduct) => void;
}

type CategoryFilter = 'All' | 'NFC Cards' | 'Counter Stands' | 'Bundles';

const FILTERS: CategoryFilter[] = ['All', 'NFC Cards', 'Counter Stands', 'Bundles'];

export function CatalogSection({
  products = CATALOG_PRODUCTS,
  onPreviewIn3D,
  onQuickAdd,
}: CatalogSectionProps) {
  const [filter, setFilter] = useState<CategoryFilter>('All');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activeProducts = products.filter((p) => p.active !== false);

  const visibleProducts =
    filter === 'All'
      ? activeProducts
      : activeProducts.filter((p) => p.category === filter);

  return (
    <section id="catalog" className="py-16 px-6 bg-white border-b border-[#E4E4DF]">
      <div className="max-w-[1200px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#52545C]">
              DG Store Hardware Lineup
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111214]">
              Google Review NFC Editions
            </h2>
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EFEFE9] self-start"
            role="group"
            aria-label="Filter hardware catalog"
          >
            {FILTERS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === cat
                    ? 'bg-white text-[#111214] shadow-xs'
                    : 'text-[#52545C] hover:text-[#111214]'
                }`}
              >
                {cat === 'All' ? 'All Hardware' : cat}
              </button>
            ))}
          </div>
        </div>

        {visibleProducts.length === 0 ? (
          <div className="mt-8 rounded-xl border border-[#E4E4DF] bg-[#F7F7F5] p-10 text-center text-sm text-[#52545C]">
            No hardware products are currently listed in this category. Use the interactive 3D
            Studio above to configure a custom card or standee.
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {visibleProducts.map((product) => {
              const imgFailed = failedImages[product.id];
              return (
                <article
                  key={product.id}
                  className="group flex flex-col rounded-xl border border-[#E4E4DF] bg-[#F7F7F5] overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="relative aspect-[4/3] w-full bg-[#EFEFE9] overflow-hidden">
                    {!imgFailed ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [product.id]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#EAE9E2] to-[#DCDAD0]">
                        <CreditCard className="w-8 h-8 text-[#52545C]" aria-hidden="true" />
                        <span className="mt-2 text-xs font-medium text-[#52545C]">
                          {product.name}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between bg-white">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#52545C]">
                        <span>{product.category}</span>
                        {product.badge && (
                          <span className="font-medium text-blue-700">{product.badge}</span>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-display text-base font-semibold text-[#111214]">
                        {product.name}
                      </h3>
                      <p className="mt-1.5 text-sm text-[#52545C] leading-relaxed">
                        {product.tagline}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#EFEFE9]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-base font-semibold tabular-nums text-[#111214]">
                          {formatInr(product.price)}
                        </span>
                        <span className="font-mono text-[11px] text-[#73757E]">
                          {product.chipSpec}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => onPreviewIn3D(product)}
                          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-[#D8D7D0] bg-white text-xs font-medium text-[#111214] hover:bg-[#F7F7F5] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Box className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>View in 3D</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onQuickAdd(product)}
                          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#111214] text-white text-xs font-medium hover:bg-[#27292E] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Add to Bag</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
