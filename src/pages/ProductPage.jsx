import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { backendUrl } from '../api.js';
import AuthModal from '../components/AuthModal.jsx';
import ProductCard from '../components/ProductCard.jsx';
import ProductScroller from '../components/ProductScroller.jsx';
import StoreAssistant from '../components/StoreAssistant.jsx';
import StoreFooter from '../components/StoreFooter.jsx';
import StoreHeader from '../components/StoreHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useFavorites } from '../context/FavoritesContext.jsx';
import { getPublicContent } from '../publicContent.js';

const money = (value) => new Intl.NumberFormat('fr-FR').format(Number(value || 0));
const ratingLabels = ['', 'Décevant', 'Moyen', 'Bien', 'Très bien', 'Excellent'];

export default function ProductPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { addProduct, notify, setOpen: setCartOpen } = useCart();
  const { isFavorite, toggle } = useFavorites();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [backendReady, setBackendReady] = useState(false);
  const [selected, setSelected] = useState({});
  const [activeImage, setActiveImage] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewHover, setReviewHover] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewMessage, setReviewMessage] = useState('');
  const [reviewPending, setReviewPending] = useState(false);
  const [adding, setAdding] = useState(false);

  const loadProduct = useCallback(async (signal) => {
    setLoading(true);
    setBackendReady(false);

    try {
      const content = await getPublicContent();
      const cached = content?.products?.[slug];
      if (!signal.aborted && cached) {
        setData({
          ...cached,
          navigation: content.home.navigation ?? [],
          whatsappPhone: content.home.whatsappPhone,
        });
        setReviewRating(0);
        setReviewComment('');
        setSelected({});
        setActiveImage(0);
      }
    } catch (requestError) {
      console.warn('Impossible de charger la fiche produit publique depuis R2.', requestError);
    }

    if (signal.aborted) return;

    try {
      const { data: result } = await api.get(`/products/${encodeURIComponent(slug)}`, { signal });
      setData(result);
      setBackendReady(true);
      setReviewRating(result.myReview?.rating ?? 0);
      setReviewComment(result.myReview?.comment ?? '');
      setSelected({});
      setActiveImage(0);
    } catch (requestError) {
      if (requestError.code === 'ERR_CANCELED') return;
      if (requestError.response?.status === 404) {
        window.location.replace(backendUrl(`/produit/${encodeURIComponent(slug)}`));
        return;
      }
      console.error('Impossible de charger cette fiche produit.', requestError);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    const controller = new AbortController();
    loadProduct(controller.signal);
    return () => controller.abort();
  }, [loadProduct, user?.id]);

  useEffect(() => {
    if (!lightbox) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setLightbox(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [lightbox]);

  const product = data?.product;
  const attributes = product?.attributes ?? [];
  const variants = product?.variants ?? [];
  const selectedValueIds = Object.values(selected).filter((value) => value !== null && value !== undefined);
  const selectedVariant = variants.find((variant) => (
    variant.values.length === selectedValueIds.length
    && selectedValueIds.every((id) => variant.values.includes(id))
  )) ?? null;
  const selectedVariantLabel = selectedVariant
    ? selectedVariant.values
      .map((valueId) => attributes.flatMap((attribute) => attribute.values).find((option) => option.id === valueId)?.value)
      .filter(Boolean)
      .join(' / ')
    : '';
  const hasStock = variants.length === 0
    ? Number(product?.stock ?? 0) > 0
    : selectedVariant
      ? selectedVariant.stock > 0
      : variants.some((variant) => variant.stock > 0);
  const remainingStock = variants.length === 0
    ? Number(product?.stock ?? 0)
    : selectedVariant
      ? selectedVariant.stock
      : null;

  useEffect(() => {
    if (backendReady && product && !hasStock) {
      const variant = selectedVariantLabel ? ` — ${selectedVariantLabel}` : '';
      notify(`Le stock de ${product.name}${variant} est épuisé.`);
    }
  }, [backendReady, product?.id, product?.name, hasStock, selectedVariant?.id, selectedVariantLabel, notify]);

  const activeImages = useMemo(() => {
    if (!product) return [];
    if (selectedVariant?.images?.length) return selectedVariant.images;
    if (selectedValueIds.length > 0) {
      const compatible = variants.find((variant) => (
        selectedValueIds.every((id) => variant.values.includes(id)) && variant.images.length
      ));
      if (compatible) return compatible.images;
    }
    return product.images;
  }, [product, selectedVariant, selectedValueIds.join(','), variants]);

  useEffect(() => setActiveImage(0), [selectedValueIds.join(',')]);

  const availableValueIds = (attributeId) => {
    const selectedOthers = Object.entries(selected)
      .filter(([id, valueId]) => Number(id) !== attributeId && valueId !== null && valueId !== undefined);
    if (!selectedOthers.length) return null;
    return variants
      .filter((variant) => selectedOthers.every(([, valueId]) => variant.values.includes(valueId)))
      .flatMap((variant) => variant.values);
  };

  const setOption = (attributeId, valueId) => {
    setSelected((current) => ({
      ...current,
      [attributeId]: current[attributeId] === valueId ? null : valueId,
    }));
  };

  const moveImage = (offset) => {
    if (!activeImages.length) return;
    setActiveImage((index) => (index + offset + activeImages.length) % activeImages.length);
  };

  const addToCart = async () => {
    if (!backendReady) return;
    setAdding(true);
    const added = await addProduct(product.id, selectedVariant?.id ?? null);
    setAdding(false);
    if (added) setCartOpen(true);
  };

  const refreshAfterReview = async () => {
    const { data: refreshed } = await api.get(`/products/${encodeURIComponent(slug)}`);
    setData(refreshed);
    setReviewRating(refreshed.myReview?.rating ?? 0);
    setReviewComment(refreshed.myReview?.comment ?? '');
  };

  const submitReview = async (event) => {
    event.preventDefault();
    setReviewError('');
    setReviewMessage('');
    if (reviewRating === 0) {
      setReviewError('Choisissez une note avant d’envoyer.');
      return;
    }

    setReviewPending(true);
    try {
      const { data: response } = await api.post(`/products/${encodeURIComponent(slug)}/reviews`, {
        rating: reviewRating,
        comment: reviewComment,
      });
      setReviewMessage(response.message);
      await refreshAfterReview();
    } catch (requestError) {
      setReviewError(
        Object.values(requestError.response?.data?.errors || {})[0]?.[0]
        || requestError.response?.data?.message
        || 'Impossible d’envoyer votre avis.',
      );
    } finally {
      setReviewPending(false);
    }
  };

  const deleteReview = async () => {
    if (!window.confirm('Supprimer votre avis ?')) return;
    setReviewPending(true);
    setReviewError('');
    setReviewMessage('');
    try {
      const { data: response } = await api.delete(`/products/${encodeURIComponent(slug)}/reviews`);
      setReviewMessage(response.message);
      await refreshAfterReview();
    } catch (requestError) {
      setReviewError(requestError.response?.data?.message || 'Impossible de supprimer votre avis.');
    } finally {
      setReviewPending(false);
    }
  };

  if (loading && !data) {
    return (
      <>
        <StoreHeader />
        <main className="product-detail-main mx-auto max-w-[1440px] px-6 py-16 sm:px-10">
          <div className="grid gap-12 md:grid-cols-2">
            <div className="aspect-[10/7] animate-pulse bg-grey-tint" />
            <div className="space-y-5"><div className="h-10 w-3/4 animate-pulse bg-grey-tint" /><div className="h-5 w-1/3 animate-pulse bg-grey-tint" /><div className="h-32 animate-pulse bg-grey-tint" /></div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <StoreHeader navigation={data?.navigation ?? []} />
      {product && (
        <>
          <div className="border-b border-secondary-shade/10">
            <nav className="mx-auto max-w-[1440px] overflow-x-auto whitespace-nowrap px-6 py-5 text-[10px] uppercase tracking-[0.06em] text-grey sm:px-10 lg:text-xs lg:tracking-[0.1em]">
              <Link to="/" className="hover:text-primary">Accueil</Link>
              <span className="mx-1.5 lg:mx-2">/</span>
              <Link to={`/${product.category.slug}`} className="hover:text-primary">{product.category.name}</Link>
              <span className="mx-1.5 lg:mx-2">/</span>
              <span className="text-secondary-shade">{product.name}</span>
            </nav>
          </div>

          <main className="product-detail-main mx-auto max-w-[1440px] px-6 py-16 sm:px-10">
            <div className="grid gap-20 md:grid-cols-2">
              <div className="space-y-3">
                <div className="group relative aspect-[10/7] overflow-hidden bg-grey-tint">
                  {activeImages.map((image, index) => (
                    <img
                      key={`${image.main}-${index}`}
                      src={image.main}
                      alt={image.alt}
                      onClick={() => setLightbox(true)}
                      className={`absolute inset-0 h-full w-full cursor-zoom-in object-contain transition duration-500 ease-out ${activeImage === index ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
                    />
                  ))}
                  {activeImages.length > 1 && <>
                    <button type="button" onClick={() => moveImage(-1)} className="absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center bg-white/90 text-secondary-shade opacity-100 shadow transition hover:text-primary lg:opacity-0 lg:group-hover:opacity-100" aria-label="Image précédente"><i className="fa-solid fa-chevron-left text-xs" /></button>
                    <button type="button" onClick={() => moveImage(1)} className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center bg-white/90 text-secondary-shade opacity-100 shadow transition hover:text-primary lg:opacity-0 lg:group-hover:opacity-100" aria-label="Image suivante"><i className="fa-solid fa-chevron-right text-xs" /></button>
                  </>}
                </div>
                {activeImages.length > 1 && (
                  <div className="grid grid-cols-4 gap-3">
                    {activeImages.map((image, index) => (
                      <button key={`${image.thumb}-${index}`} type="button" onClick={() => setActiveImage(index)} className={`aspect-square overflow-hidden bg-grey-tint transition ${activeImage === index ? 'ring-2 ring-primary' : 'opacity-70 hover:opacity-100'}`}>
                        <img src={image.thumb} alt={image.alt} className="h-full w-full object-contain" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="md:pt-4">
                {(product.isNew || product.isPromo) && (
                  <p className={`mb-4 text-xs font-semibold uppercase tracking-[0.2em] ${product.isPromo ? 'text-primary' : 'text-secondary-shade'}`}>{product.isPromo ? 'Promo' : 'Nouveau'}</p>
                )}
                <h1 className="text-balance font-display text-3xl font-normal italic leading-tight text-secondary-shade sm:text-4xl">{product.name}</h1>
                <div className="mt-5 flex items-baseline gap-3">
                  <p className="text-xl font-medium text-secondary-shade">{money(product.effectivePrice)} FCFA</p>
                  {product.oldPrice && <p className="text-sm text-grey/50 line-through">{money(product.oldPrice)} FCFA</p>}
                </div>
                <p className={`mt-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em] ${!backendReady ? 'text-grey' : hasStock ? 'text-green-600' : 'text-primary-shade'}`}>
                  <i className={`fa-solid ${!backendReady ? 'fa-circle-notch fa-spin' : hasStock ? 'fa-circle-check' : 'fa-circle-xmark'}`} />
                  <span>{!backendReady ? 'Disponibilité en cours de vérification' : hasStock ? 'En stock' : 'Rupture de stock'}</span>
                </p>
                {hasStock && remainingStock !== null && remainingStock < 10 && <p className="mt-1 text-xs font-medium text-primary-shade">Plus que {remainingStock} en stock</p>}
                {product.description && <p className="mt-6 max-w-md text-sm leading-6 text-grey">{product.description}</p>}

                {(product.specifications || product.usageInstructions) && (
                  <div className="mt-6 max-w-md divide-y divide-secondary-shade/10 border-y border-secondary-shade/10">
                    {product.specifications && <details className="group py-4"><summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-[0.2em] text-secondary-shade [&::-webkit-details-marker]:hidden">Fiche technique<i className="fa-solid fa-chevron-down text-[10px] text-grey transition group-open:rotate-180" /></summary><p className="mt-3 whitespace-pre-line text-sm leading-6 text-grey">{product.specifications}</p></details>}
                    {product.usageInstructions && <details className="group py-4"><summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-[0.2em] text-secondary-shade [&::-webkit-details-marker]:hidden">Mode d’utilisation<i className="fa-solid fa-chevron-down text-[10px] text-grey transition group-open:rotate-180" /></summary><p className="mt-3 whitespace-pre-line text-sm leading-6 text-grey">{product.usageInstructions}</p></details>}
                  </div>
                )}

                <div className="mt-10 space-y-8">
                  <div className="space-y-4">
                    {product.hasVariantImages && <p className="text-xs text-grey/70"><i className="fa-regular fa-image mr-1" />Cliquez sur une caractéristique pour voir ses photos.</p>}
                    {attributes.map((attribute) => (
                      <div key={attribute.id}>
                        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-grey">{attribute.name}</p>
                        <div className="flex flex-wrap gap-3">
                          {attribute.values.filter((option) => {
                            const available = availableValueIds(attribute.id);
                            return !available || available.includes(option.id);
                          }).map((option) => {
                            const active = selected[attribute.id] === option.id;
                            return (
                              <button
                                key={option.id}
                                type="button"
                                onClick={() => setOption(attribute.id, option.id)}
                                className={attribute.type === 'color'
                                  ? `h-9 w-9 rounded-full ${active ? 'ring-1 ring-offset-2 ring-secondary-shade' : 'ring-1 ring-secondary-shade/15'}`
                                  : `border px-4 py-2 text-sm ${active ? 'border-secondary-shade text-secondary-shade' : 'border-secondary-shade/15 text-secondary-shade hover:border-secondary-shade/40'}`}
                                style={attribute.type === 'color' ? { backgroundColor: option.colorCode || '#ccc' } : undefined}
                                title={option.value}
                              >
                                {attribute.type === 'color' ? <span className="sr-only">{option.value}</span> : option.value}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                  {selectedVariant && selectedVariant.stock <= 0 && <p className="text-sm font-medium text-primary-shade">Rupture de stock pour cette variante.</p>}
                  <div className="flex gap-3">
                    <button type="button" onClick={addToCart} disabled={!backendReady || !hasStock || adding || user?.isStaff} className="flex flex-1 items-center justify-center gap-2 bg-primary py-4 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary-shade disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-primary">
                      <i className={`fa-solid ${adding ? 'fa-circle-notch fa-spin' : 'fa-bag-shopping'}`} />{backendReady ? 'Ajouter au panier' : 'Vérification du stock…'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggle({ id: product.id, name: product.name, price: product.effectivePrice, image: product.favoriteImage, url: `/produit/${product.slug}` })}
                      aria-label={isFavorite(product.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                      className="flex w-14 shrink-0 items-center justify-center border border-secondary-shade/20 text-secondary-shade transition hover:border-primary hover:text-primary"
                    >
                      <i className={`${isFavorite(product.id) ? 'fa-solid text-primary' : 'fa-regular'} fa-heart text-lg`} />
                    </button>
                  </div>
                </div>

                <ul className="mt-12 grid grid-cols-2 gap-y-3 text-xs text-grey">
                  <li className="flex items-center gap-2.5"><i className="fa-solid fa-certificate text-secondary-shade/40" />Produit garanti</li>
                  <li className="flex items-center gap-2.5"><i className="fa-solid fa-truck text-secondary-shade/40" />Livraison Sénégal</li>
                  <li className="flex items-center gap-2.5"><i className="fa-solid fa-lock text-secondary-shade/40" />Paiement sécurisé</li>
                  <li className="flex items-center gap-2.5"><i className="fa-solid fa-headset text-secondary-shade/40" />Service client</li>
                </ul>
              </div>
            </div>
          </main>

          {lightbox && activeImages.length > 0 && (
            <div onClick={() => setLightbox(false)} role="presentation" className="fixed inset-0 z-[80] flex items-center justify-center bg-secondary-shade/90 p-6">
              <button type="button" onClick={() => setLightbox(false)} className="absolute right-6 top-6 text-white transition hover:text-primary" aria-label="Fermer"><i className="fa-solid fa-xmark text-2xl" /></button>
              {activeImages.length > 1 && <button type="button" onClick={(event) => { event.stopPropagation(); moveImage(-1); }} className="absolute left-4 top-1/2 -translate-y-1/2 text-white transition hover:text-primary sm:left-8" aria-label="Image précédente"><i className="fa-solid fa-chevron-left text-xl" /></button>}
              <img onClick={(event) => event.stopPropagation()} src={activeImages[activeImage]?.main} alt={activeImages[activeImage]?.alt} className="max-h-[88vh] max-w-[88vw] object-contain" />
              {activeImages.length > 1 && <button type="button" onClick={(event) => { event.stopPropagation(); moveImage(1); }} className="absolute right-4 top-1/2 -translate-y-1/2 text-white transition hover:text-primary sm:right-8" aria-label="Image suivante"><i className="fa-solid fa-chevron-right text-xl" /></button>}
            </div>
          )}

          <ReviewsSection
            data={data}
            user={user}
            reviewRating={reviewRating}
            reviewHover={reviewHover}
            reviewComment={reviewComment}
            reviewError={reviewError}
            reviewMessage={reviewMessage}
            reviewPending={reviewPending}
            onRating={setReviewRating}
            onHover={setReviewHover}
            onComment={setReviewComment}
            onSubmit={submitReview}
            onDelete={deleteReview}
            onLogin={() => setAuthOpen(true)}
          />

          {!!data.relatedProducts?.length && (
            <section className="border-t border-secondary-shade/10">
              <div className="mx-auto max-w-[1440px] px-6 py-16 sm:px-10">
                <p className="text-xs font-medium uppercase tracking-[0.35em] text-grey">Vous pourriez aimer</p>
                <h2 className="mt-3 font-display text-2xl font-normal italic text-secondary-shade sm:text-3xl">Cela pourrait vous intéresser</h2>
                <div className="mt-10">
                  <ProductScroller>{data.relatedProducts.map((related) => <div key={related.id} className="w-[46vw] shrink-0 sm:w-[220px]"><ProductCard product={related} /></div>)}</ProductScroller>
                </div>
              </div>
            </section>
          )}
          <StoreFooter navigation={data.navigation ?? []} />
          <StoreAssistant phone={data.whatsappPhone} />
          <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
        </>
      )}
    </>
  );
}

function ReviewsSection({ data, user, reviewRating, reviewHover, reviewComment, reviewError, reviewMessage, reviewPending, onRating, onHover, onComment, onSubmit, onDelete, onLogin }) {
  const reviews = data.reviews ?? [];
  const displayRating = Number(data.rating ?? 0);
  const countByStar = [5, 4, 3, 2, 1].map((star) => reviews.filter((review) => review.rating === star).length);
  const showStats = reviews.length > 0;
  const myReview = data.myReview;

  return (
    <section className="border-t border-secondary-shade/10">
      <div className="mx-auto max-w-[1440px] px-6 py-16 sm:px-10">
        <p className="text-xs font-medium uppercase tracking-[0.35em] text-grey">Retours clients</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-normal italic text-secondary-shade sm:text-4xl">Avis clients</h2>
          <div className="flex items-center gap-2.5 pb-1">
            <Stars rating={displayRating} />
            <span className="text-sm font-semibold text-secondary-shade">{displayRating}</span>
            <span className="text-sm text-grey">({data.reviewCount} avis)</span>
          </div>
        </div>

        {showStats && (
          <div className="mt-6 max-w-md space-y-1.5">
            {[5, 4, 3, 2, 1].map((star, index) => {
              const count = countByStar[index];
              return (
                <div key={star} className="flex items-center gap-3 text-xs">
                  <span className="flex w-10 shrink-0 items-center gap-1 text-secondary-shade">{star} <i className="fa-solid fa-star text-[9px] text-primary" /></span>
                  <div className="h-1.5 flex-1 overflow-hidden bg-secondary-shade/10"><div className="h-full bg-primary" style={{ width: `${count > 0 ? Math.max(3, Math.round((count / reviews.length) * 100)) : 0}%` }} /></div>
                  <span className="w-5 shrink-0 text-right text-grey">{count}</span>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4 lg:order-1">
            {reviews.length ? reviews.map((review) => (
              <article key={review.id} className="flex gap-4 border border-secondary-shade/10 bg-grey-tint/30 p-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-secondary-shade text-[11px] font-semibold uppercase text-white">{review.initials}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-secondary-shade">{review.name}</p>
                    <Stars rating={review.rating} size="text-[10px]" />
                  </div>
                  {review.comment && <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-grey">{review.comment}</p>}
                  {review.adminReply && <div className="mt-3 border-l-2 border-primary/30 bg-white py-2 pl-3"><p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary-shade">Réponse de Khalil Déco</p><p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-grey">{review.adminReply}</p></div>}
                </div>
              </article>
            )) : (
              <div className="border border-secondary-shade/10 bg-grey-tint/30 py-14 text-center">
                <i className="fa-regular fa-comment-dots mb-3 text-2xl text-secondary-shade/20" />
                <p className="text-sm text-grey">Aucun avis pour le moment. Soyez le premier à donner votre avis.</p>
              </div>
            )}
          </div>

          <div className="lg:order-2 lg:sticky lg:top-24 lg:self-start">
            {reviewError && <p role="alert" className="mb-4 text-sm text-red-600">{reviewError}</p>}
            {reviewMessage && <p role="status" className="mb-4 text-sm text-primary">{reviewMessage}</p>}
            {!user ? (
              <div className="border border-secondary-shade/10 p-6 sm:p-8">
                <i className="fa-solid fa-star text-xl text-primary" />
                <p className="mt-3 font-display text-xl italic text-secondary-shade">Envie de partager votre avis ?</p>
                <p className="mt-1 text-sm text-grey"><button type="button" onClick={onLogin} className="font-semibold text-secondary-shade hover:text-primary">Connectez-vous</button> pour laisser un avis sur ce produit.</p>
              </div>
            ) : myReview && !myReview.canEdit ? (
              <div className="border border-secondary-shade/10 p-6 sm:p-8">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-display text-xl italic text-secondary-shade">Votre avis</p>
                  <Stars rating={myReview.rating} size="text-[13px]" />
                </div>
                {myReview.comment && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-grey">{myReview.comment}</p>}
                <p className="mt-4 text-xs text-grey">Le délai de 30 minutes pour modifier votre avis est dépassé, mais vous pouvez toujours le supprimer.</p>
                <button type="button" onClick={onDelete} disabled={reviewPending} className="mt-4 w-full border border-primary/30 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-primary transition hover:bg-primary hover:text-white disabled:opacity-50">Supprimer mon avis</button>
                {!myReview.isApproved && <p className="mt-3 text-xs text-grey">Votre avis est en attente de modération.</p>}
              </div>
            ) : (
              <div className="border border-secondary-shade/10 p-6 sm:p-8">
                <p className="font-display text-xl italic text-secondary-shade">{myReview ? 'Modifier mon avis' : 'Laisser un avis'}</p>
                <p className="mt-1 text-xs text-grey">{myReview ? 'Vous pouvez modifier votre avis pendant 30 minutes après sa publication.' : 'Votre expérience compte — dites-nous ce que vous en pensez.'}</p>
                <form onSubmit={onSubmit} className="mt-6 space-y-5">
                  <div>
                    <div className="flex justify-center gap-1">
                      {Array.from({ length: 5 }, (_, index) => {
                        const star = index + 1;
                        return <button key={star} type="button" onClick={() => onRating(star)} onMouseEnter={() => onHover(star)} onMouseLeave={() => onHover(0)} aria-label={`${star} étoile${star > 1 ? 's' : ''}`} className={`flex h-12 w-12 items-center justify-center text-4xl transition-transform hover:scale-110 ${star <= (reviewHover || reviewRating) ? 'text-primary' : 'text-secondary-shade/15'}`}><i className="fa-solid fa-star" /></button>;
                      })}
                    </div>
                    <p className="mt-2 text-center text-xs font-medium uppercase tracking-[0.1em] text-grey">{ratingLabels[reviewHover || reviewRating] || 'Sélectionnez une note'}</p>
                  </div>
                  <textarea value={reviewComment} onChange={(event) => onComment(event.target.value)} rows="3" maxLength="1000" placeholder="Votre commentaire (optionnel)" className="w-full border border-secondary-shade/15 bg-white px-4 py-3 text-sm text-secondary-shade outline-none focus:border-secondary-shade" />
                  <button type="submit" disabled={reviewPending} className="w-full bg-secondary-shade py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary disabled:opacity-50">{reviewPending ? 'Envoi…' : (myReview ? 'Mettre à jour mon avis' : 'Envoyer mon avis')}</button>
                </form>
                {myReview && <button type="button" onClick={onDelete} disabled={reviewPending} className="mt-3 w-full py-2 text-xs font-medium text-grey underline decoration-grey/40 underline-offset-2 transition hover:text-primary disabled:opacity-50">Supprimer mon avis</button>}
                {myReview && !myReview.isApproved && <p className="mt-3 text-xs text-grey">Votre avis est en attente de modération.</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Stars({ rating, size = 'text-[13px]' }) {
  return <span className="flex gap-0.5" aria-label={`Note ${rating} sur 5`}>{Array.from({ length: 5 }, (_, index) => <i key={index} className={`fa-solid fa-star ${size} ${index + 1 <= Math.round(rating) ? 'text-primary' : 'text-secondary-shade/15'}`} />)}</span>;
}
