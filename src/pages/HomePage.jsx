import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import ProductCard from '../components/ProductCard.jsx';
import ProductScroller from '../components/ProductScroller.jsx';
import StoreAssistant from '../components/StoreAssistant.jsx';
import StoreFooter from '../components/StoreFooter.jsx';
import StoreHeader from '../components/StoreHeader.jsx';
import { DEFAULT_NAVIGATION, mergeNavigation } from '../data/navigation.js';
import { getPublicContent } from '../publicContent.js';

const categoryIcons = {
  'faux-plafonds': 'fa-house-chimney-window',
  quincaillerie: 'fa-screwdriver-wrench',
  decoration: 'fa-palette',
  eclairage: 'fa-lightbulb',
  'outils-accessoires': 'fa-toolbox',
};

const money = (value) => new Intl.NumberFormat('fr-FR').format(Number(value || 0));

export default function HomePage() {
  const [data, setData] = useState(null);

  const loadHome = async (signal) => {
    try {
      const content = await getPublicContent();
      if (!signal.aborted && content?.home) {
        setData(content.home);
        return;
      }
    } catch (requestError) {
      console.warn('Impossible de charger le catalogue public depuis R2.', requestError);
    }

    if (signal.aborted) return;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const { data: home } = await api.get('/home', { signal });
        if (!signal.aborted) setData(home);
        return;
      } catch (requestError) {
        if (requestError.code === 'ERR_CANCELED' || signal.aborted) return;

        const canRetry = attempt === 0 && (!requestError.response || requestError.response.status >= 500);
        if (canRetry) {
          await new Promise((resolve) => window.setTimeout(resolve, 800));
          if (signal.aborted) return;
          continue;
        }

        console.error('Impossible de charger les données de la boutique.', requestError);
        break;
      }
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    loadHome(controller.signal);
    return () => controller.abort();
  }, []);

  const slides = data?.heroSlides ?? [];
  const navigation = mergeNavigation(data?.navigation ?? []);
  const universes = mergeNavigation(data?.universes?.length ? data.universes : data?.navigation ?? []);
  const collectionSlug = universes[0]?.slug || DEFAULT_NAVIGATION[0].slug;

  return (
    <>
      <StoreHeader navigation={navigation} />
      <main>
        <section className="mx-auto grid max-w-[1440px] items-center gap-8 px-6 py-12 sm:gap-10 sm:px-10 sm:py-14 md:justify-items-center md:gap-10 md:py-16 lg:h-[calc(100vh-8rem)] lg:min-h-[22rem] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:justify-items-stretch lg:gap-12 lg:py-8 xl:gap-14 xl:py-10 2xl:gap-16 2xl:py-14">
          <div className="text-center md:max-w-2xl lg:max-w-none lg:text-left">
            <p className="whitespace-nowrap text-xs font-medium uppercase tracking-[0.15em] text-grey transition-all duration-500 sm:tracking-[0.35em]">Décoration &amp; quincaillerie</p>
            <h1 className="mt-6 font-display text-4xl font-normal italic leading-[1.15] text-secondary-shade transition-all duration-700 sm:text-6xl lg:text-[4.25rem] xl:text-[5.5rem] 2xl:text-[6rem]">
              Votre projet,<br /><span className="md:whitespace-nowrap xl:whitespace-normal">notre <span className="whitespace-nowrap text-primary">savoir-faire.</span></span>
            </h1>
            <p className="mx-auto mt-5 max-w-sm text-[15px] leading-7 text-grey md:max-w-md lg:mx-0 lg:max-w-sm">Faux plafonds, quincaillerie, éclairage et décoration — tout pour vos projets d'aménagement intérieur.</p>
            <div className="mt-8 flex flex-col flex-wrap items-center justify-center gap-5 lg:items-start lg:justify-start xl:flex-row xl:items-center xl:gap-8">
              <Link to={`/${collectionSlug}`} className="whitespace-nowrap bg-primary px-9 py-4 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary-shade">Découvrir la collection</Link>
              <Link to="/recherche?nouveautes=1" className="group whitespace-nowrap text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">
                Voir les nouveautés<span className="mt-1 block h-px w-0 bg-secondary-shade transition-all duration-300 group-hover:w-full" />
              </Link>
            </div>
          </div>
          <HeroCarousel slides={slides} />
        </section>

        {!!universes.length && (
          <section>
            <div className="mx-auto max-w-[1440px] px-6 py-16 sm:px-10">
              <p className="text-xs font-medium uppercase tracking-[0.35em] text-grey">Univers</p>
              <h2 className="mt-3 font-display text-3xl font-normal italic text-secondary-shade sm:text-4xl">Explorez nos collections</h2>
              <div className="mt-10 grid grid-cols-5 gap-px bg-secondary-shade/10">
                {universes.map((universe) => (
                  <Link key={universe.id} to={`/${universe.slug}`} className="group flex flex-col items-center justify-center gap-1.5 bg-white px-2 py-3 text-center outline-none transition-colors duration-300 hover:bg-primary-tint/40 focus-visible:bg-primary-tint/40 sm:gap-3 sm:p-4 lg:gap-4 lg:p-6">
                    <i className={`fa-solid ${categoryIcons[universe.slug] ?? 'fa-star'} text-xs text-secondary-shade/30 transition group-hover:text-primary sm:text-base lg:text-2xl`} />
                    <span className="font-display text-[9px] italic leading-tight text-secondary-shade sm:text-sm lg:text-lg">{universe.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {data?.newProducts?.length > 0 && <ProductSection eyebrow="Fraîchement arrivé" title="Nouveautés" linkLabel="Tout voir" href="/recherche?nouveautes=1" products={data.newProducts} />}

        {data?.promoProducts?.length > 0 && (
          <section className="border-t border-secondary-shade/10">
            <div className="mx-auto max-w-[1440px] px-6 py-16 sm:px-10">
              <div className="mb-10 bg-primary-tint px-6 py-10 text-center sm:px-10 sm:py-12">
                <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary-shade">Sale</p>
                <p className="mt-3 font-display text-4xl font-normal italic text-secondary-shade sm:text-5xl md:text-6xl">Jusqu'à -50%</p>
              </div>
              <ProductScroller><ProductItems products={data.promoProducts} /></ProductScroller>
            </div>
          </section>
        )}

        {universes.map((universe, index) => {
          const products = data?.editorials?.[universe.slug] ?? [];
          if (!products.length) return null;
          return (
            <ProductSection
              key={universe.id}
              eyebrow="Collection"
              title={universe.name}
              linkLabel={`Découvrir ${universe.name}`}
              href={`/${universe.slug}`}
              products={products}
              borderTop
              index={index}
            />
          );
        })}
      </main>
      <StoreFooter navigation={navigation} />
      <StoreAssistant phone={data?.whatsappPhone} />
    </>
  );
}

function HeroCarousel({ slides }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length < 2) return undefined;
    const timer = window.setInterval(() => setActive((index) => (index + 1) % slides.length), 5000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  useEffect(() => {
    if (active >= slides.length) setActive(0);
  }, [active, slides.length]);

  const move = (offset) => setActive((index) => (index + offset + slides.length) % slides.length);
  const slide = slides[active];

  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} className="relative mt-8 h-[20rem] w-full md:mt-4 md:h-[22rem] md:max-w-2xl lg:mt-0 lg:h-full lg:max-w-none lg:self-stretch">
      {slide ? (
        <Link to={`/produit/${slide.slug}`} className="absolute inset-0 block overflow-hidden">
          <img src={slide.image} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-125 object-cover object-center blur-2xl brightness-75" />
          <img src={slide.image} alt={slide.name} className="relative h-full w-full object-contain" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-transparent" />
        </Link>
      ) : <div className="h-full bg-primary-tint" />}
      {slide && (
        <>
          <div className="pointer-events-none absolute left-6 top-6 bg-white px-4 py-2.5">
            <p className="text-xs font-medium text-secondary-shade">{slide.name}</p>
            <p className="font-display text-sm italic text-primary">{money(slide.price)} FCFA</p>
          </div>
          <button type="button" onClick={() => move(-1)} className="absolute left-4 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center bg-white/90 text-secondary-shade shadow transition hover:bg-white hover:text-primary" aria-label="Image précédente"><i className="fa-solid fa-chevron-left text-sm" /></button>
          <button type="button" onClick={() => move(1)} className="absolute right-4 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center bg-white/90 text-secondary-shade shadow transition hover:bg-white hover:text-primary" aria-label="Image suivante"><i className="fa-solid fa-chevron-right text-sm" /></button>
          <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-2">
            {slides.map((item, index) => <button key={`${item.slug}-${index}`} type="button" onClick={() => setActive(index)} className={`h-[3px] transition-all duration-300 ${active === index ? 'w-6 bg-white' : 'w-2 bg-white/50'}`} aria-label={`Aller à l'image ${index + 1}`} />)}
          </div>
        </>
      )}
    </div>
  );
}

function ProductSection({ eyebrow, title, linkLabel, href, products, borderTop = false, index = 0 }) {
  return (
    <section className={borderTop ? 'border-t border-secondary-shade/10' : ''}>
      <div className="mx-auto max-w-[1440px] px-6 py-16 sm:px-10">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-medium uppercase tracking-[0.35em] text-grey">{eyebrow}</p><h2 className="mt-3 font-display text-3xl font-normal italic text-secondary-shade sm:text-4xl">{title}</h2></div>
          {href.startsWith('/')
            ? <Link to={href} className="group text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">{linkLabel}<span className="mt-1 block h-px w-0 bg-secondary-shade transition-all duration-300 group-hover:w-full" /></Link>
            : <a href={backendUrl(href)} className="group text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">{linkLabel}<span className="mt-1 block h-px w-0 bg-secondary-shade transition-all duration-300 group-hover:w-full" /></a>}
        </div>
        <ProductScroller><ProductItems products={products} index={index} /></ProductScroller>
      </div>
    </section>
  );
}

function ProductItems({ products, index = 0 }) {
  return products.map((product) => (
    <div key={`${index}-${product.id}`} className="w-[46vw] shrink-0 sm:w-[220px]">
      <ProductCard product={product} />
    </div>
  ));
}
