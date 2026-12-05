import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import api, { backendUrl } from '../api.js';
import ProductCard from '../components/ProductCard.jsx';
import { Pagination, PriceRangeSlider } from '../components/ProductResultsControls.jsx';
import StoreAssistant from '../components/StoreAssistant.jsx';
import StoreFooter from '../components/StoreFooter.jsx';
import StoreHeader from '../components/StoreHeader.jsx';
import { getCachedCatalog, getPublicContent } from '../publicContent.js';

export default function CatalogPage() {
  const { pathname, search, hash } = useLocation();
  const slug = pathname.slice(1);
  const [searchParams, setSearchParams] = useSearchParams();
  const searchKey = searchParams.toString();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsRef = useRef(null);
  const scrollAfterLoad = useRef(false);

  const loadCatalog = async (signal) => {
    setLoading(true);
    let hasCachedData = false;
    if (!searchKey) {
      try {
        const content = await getPublicContent();
        const cached = getCachedCatalog(slug, content);
        if (!signal.aborted && cached) {
          setData(cached);
          hasCachedData = true;
        }
      } catch (requestError) {
        console.warn('Impossible de charger le catalogue public depuis R2.', requestError);
      }
    }

    if (signal.aborted) return;

    try {
      const { data: result } = await api.get(`/catalog/${encodeURIComponent(slug)}${searchKey ? `?${searchKey}` : ''}`, { signal });
      setData(result);
    } catch (requestError) {
      if (requestError.code === 'ERR_CANCELED') return;
      if (requestError.response?.status === 404 && !hasCachedData) {
        window.location.replace(backendUrl(`${pathname}${search}${hash}`));
        return;
      }
      console.error('Impossible de charger cette catégorie.', requestError);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    loadCatalog(controller.signal);
    return () => controller.abort();
  }, [slug, searchKey]);

  useEffect(() => {
    if (!loading && scrollAfterLoad.current && resultsRef.current) {
      const top = resultsRef.current.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top, behavior: 'smooth' });
      scrollAfterLoad.current = false;
    }
  }, [loading, data]);

  const activeFilters = useMemo(() => (
    Number(searchParams.has('prix_min') || searchParams.has('prix_max'))
    + Number(searchParams.get('nouveautes') === '1')
    + Number(searchParams.get('promotions') === '1')
    + searchParams.getAll('categories[]').length
  ), [searchKey]);

  const updateParams = (mutate) => {
    const next = new URLSearchParams(searchKey);
    mutate(next);
    next.delete('page');
    scrollAfterLoad.current = true;
    setSearchParams(next);
  };

  const toggleSubCategory = (id, checked) => {
    updateParams((params) => {
      const selected = params.getAll('categories[]').filter((value) => value !== String(id));
      if (checked) selected.push(String(id));
      params.delete('categories[]');
      selected.forEach((value) => params.append('categories[]', value));
    });
  };

  const toggleFilter = (key, checked) => {
    updateParams((params) => {
      if (checked) params.set(key, '1');
      else params.delete(key);
    });
  };

  const changeSort = (value) => {
    updateParams((params) => {
      if (value === 'pertinence') params.delete('tri');
      else params.set('tri', value);
    });
  };

  const applyPrice = (min, max) => {
    updateParams((params) => {
      params.set('prix_min', String(min));
      params.set('prix_max', String(max));
    });
  };

  const goToPage = (page) => {
    updateParams((params) => {
      if (page <= 1) params.delete('page');
      else params.set('page', String(page));
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetFilters = () => {
    scrollAfterLoad.current = true;
    setSearchParams({});
  };

  const category = data?.category;

  return (
    <>
      <StoreHeader navigation={data?.navigation ?? []} />
      <div className="border-b border-secondary-shade/10">
        <nav className="mx-auto max-w-[1440px] overflow-x-auto whitespace-nowrap px-6 py-5 text-[10px] uppercase tracking-[0.06em] text-grey sm:px-10 lg:text-xs lg:tracking-[0.1em]">
          <Link to="/" className="hover:text-primary">Accueil</Link>
          <span className="mx-1.5 lg:mx-2">/</span>
          <span className="text-secondary-shade">{category?.name ?? 'Catalogue'}</span>
        </nav>
      </div>

      <main className="mx-auto max-w-[1440px] px-6 py-16 sm:px-10">
        <div className="mb-16 flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-3xl font-normal italic text-secondary-shade sm:text-4xl md:text-5xl">{category?.name ?? 'Catalogue'}</h1>
          <p className="text-xs uppercase tracking-[0.1em] text-grey">{data?.count ?? 0} produit(s)</p>
        </div>

        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          className="mb-6 flex items-center gap-2 border border-secondary-shade/15 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-secondary-shade transition hover:border-secondary-shade lg:hidden"
        >
          <i className="fa-solid fa-sliders text-primary" />Filtres
          {activeFilters > 0 && <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">{activeFilters}</span>}
        </button>

        <div className="grid gap-16 lg:grid-cols-[260px_1fr]">
          {filtersOpen && (
            <button type="button" aria-label="Fermer les filtres" onClick={() => setFiltersOpen(false)} className="fixed inset-0 z-[70] bg-secondary-shade/40 lg:hidden" />
          )}
          <aside className={`fixed inset-y-0 left-0 z-[75] h-full w-[80%] max-w-xs overflow-y-auto transition-transform duration-300 lg:static lg:z-auto lg:h-fit lg:w-auto lg:max-w-none lg:translate-x-0 lg:transition-none ${filtersOpen ? 'translate-x-0' : '-translate-x-full'}`}>
            <div className={`h-full space-y-8 border border-secondary-shade/10 bg-white p-6 shadow-sm transition-opacity lg:h-auto ${loading ? 'opacity-50' : ''}`}>
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-secondary-shade"><i className="fa-solid fa-sliders text-primary" />Filtres</h2>
                <div className="flex items-center gap-3">
                  {activeFilters > 0 && <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">{activeFilters}</span>}
                  <button type="button" onClick={() => setFiltersOpen(false)} className="text-secondary-shade/50 hover:text-primary lg:hidden" aria-label="Fermer"><i className="fa-solid fa-xmark" /></button>
                </div>
              </div>

              {data && data.priceCeil > data.priceFloor && (
                <section className="border-t border-secondary-shade/10 pt-6">
                  <h3 className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-secondary-shade">Prix</h3>
                  <PriceRangeSlider
                    min={data.priceFloor}
                    max={data.priceCeil}
                    selectedMin={searchParams.get('prix_min')}
                    selectedMax={searchParams.get('prix_max')}
                    onApply={applyPrice}
                  />
                </section>
              )}

              {!!data?.subCategories?.length && (
                <section className="space-y-3 border-t border-secondary-shade/10 pt-6">
                  <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-secondary-shade">Catégorie</h3>
                  {data.subCategories.map((subCategory) => (
                    <label key={subCategory.id} className="group flex cursor-pointer items-center justify-between py-1">
                      <span className="text-sm text-secondary-shade">{subCategory.name}</span>
                      <input
                        type="checkbox"
                        checked={searchParams.getAll('categories[]').includes(String(subCategory.id))}
                        onChange={(event) => toggleSubCategory(subCategory.id, event.target.checked)}
                        className="peer sr-only"
                      />
                      <span className="relative h-5 w-9 shrink-0 rounded-full bg-grey-tint transition peer-checked:bg-primary">
                        <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition peer-checked:translate-x-4" />
                      </span>
                    </label>
                  ))}
                </section>
              )}

              <section className="space-y-3 border-t border-secondary-shade/10 pt-6">
                <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-secondary-shade">Collection</h3>
                <FilterToggle icon="fa-wand-magic-sparkles" label="Nouveautés" checked={searchParams.get('nouveautes') === '1'} onChange={(value) => toggleFilter('nouveautes', value)} />
                <FilterToggle icon="fa-tag" label="Promotions" checked={searchParams.get('promotions') === '1'} onChange={(value) => toggleFilter('promotions', value)} />
              </section>

              {activeFilters > 0 && (
                <button type="button" onClick={resetFilters} className="block w-full border-t border-secondary-shade/10 pt-5 text-center text-xs font-semibold uppercase tracking-[0.1em] text-grey transition hover:text-primary">
                  Réinitialiser les filtres
                </button>
              )}
            </div>
          </aside>

          <section ref={resultsRef} className={`min-w-0 transition-opacity ${loading ? 'pointer-events-none opacity-50' : ''}`}>
            <div className="mb-10 flex justify-end">
              <select value={searchParams.get('tri') ?? 'pertinence'} onChange={(event) => changeSort(event.target.value)} aria-label="Trier les produits" className="rounded-lg border border-secondary-shade/15 bg-white px-3.5 py-2 text-sm text-secondary-shade outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15">
                <option value="pertinence">Pertinence</option>
                <option value="nouveautes">Nouveautés</option>
                <option value="prix_croissant">Prix croissant</option>
                <option value="prix_decroissant">Prix décroissant</option>
              </select>
            </div>

            {loading && !data ? (
              <div aria-label="Chargement" className="grid grid-cols-2 gap-x-6 gap-y-14 md:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }, (_, index) => <div key={index} className="aspect-[4/5] animate-pulse bg-grey-tint" />)}
              </div>
            ) : data?.products?.length ? (
              <>
                <div className="grid grid-cols-2 gap-x-6 gap-y-14 md:grid-cols-3 xl:grid-cols-4">
                  {data.products.map((product) => <ProductCard key={product.id} product={product} />)}
                </div>
                {data.lastPage > 1 && <Pagination currentPage={data.currentPage} lastPage={data.lastPage} onPage={goToPage} />}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center border border-secondary-shade/10 py-24 text-center">
                <i className="fa-solid fa-basket-shopping mb-4 text-2xl text-secondary-shade/20" />
                <p className="text-sm text-grey">Aucun produit ne correspond à ces critères pour le moment.</p>
              </div>
            )}
          </section>
        </div>
      </main>
      <StoreFooter navigation={data?.navigation ?? []} />
      <StoreAssistant phone={data?.whatsappPhone} />
    </>
  );
}

function FilterToggle({ icon, label, checked, onChange }) {
  return (
    <label className="group flex cursor-pointer items-center justify-between py-1">
      <span className="flex items-center gap-2.5 text-sm text-secondary-shade">
        <i className={`fa-solid ${icon} text-xs ${checked ? 'text-primary' : 'text-grey/50'}`} />{label}
      </span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="peer sr-only" />
      <span className="relative h-5 w-9 shrink-0 rounded-full bg-grey-tint transition peer-checked:bg-primary">
        <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition peer-checked:translate-x-4" />
      </span>
    </label>
  );
}
