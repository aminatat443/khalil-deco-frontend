import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import StoreAssistant from '../components/StoreAssistant.jsx';
import StoreFooter from '../components/StoreFooter.jsx';
import StoreHeader from '../components/StoreHeader.jsx';

export default function CartPage() {
  const { cart, error, loading, pending, removeItem, chooseVariant, checkout, refresh } = useCart();
  const [selections, setSelections] = useState({});
  const hasUnselectedVariants = cart.items.some((item) => item.needs_variant);

  const itemKey = (item) => `${item.product_id}:${item.variant_id ?? 0}`;
  const chooseValue = (item, attributeId, valueId) => {
    const key = itemKey(item);
    setSelections((current) => ({
      ...current,
      [key]: {
        ...current[key],
        [attributeId]: current[key]?.[attributeId] === valueId ? null : valueId,
      },
    }));
  };
  const matchedVariant = (item) => {
    const attributes = item.variant_options?.attributes ?? [];
    const selected = Object.values(selections[itemKey(item)] ?? {}).filter((value) => value !== null);
    if (!attributes.length || selected.length !== attributes.length) return null;
    return item.variant_options.variants.find((variant) => (
      variant.values.length === selected.length && selected.every((id) => variant.values.includes(id))
    )) ?? null;
  };

  return (
    <>
      <StoreHeader />
      <main className="mx-auto max-w-3xl px-6 py-16 sm:px-10">
        <h1 className="font-display text-3xl font-normal italic text-secondary-shade sm:text-4xl">Mon panier</h1>

        {error && (
          <div role="alert" className="mt-6 flex items-center justify-between gap-4 border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button type="button" onClick={refresh} disabled={loading} className="shrink-0 underline disabled:opacity-50">Réessayer</button>
          </div>
        )}

        {loading && cart.items.length === 0 ? (
          <div aria-label="Chargement du panier" className="mt-16 space-y-4">
            <div className="h-28 animate-pulse bg-grey-tint" />
            <div className="h-28 animate-pulse bg-grey-tint" />
          </div>
        ) : cart.items.length === 0 ? (
          <div className="mt-16 flex flex-col items-center justify-center border border-secondary-shade/10 py-20 text-center">
            <i className="fa-solid fa-bag-shopping mb-4 text-2xl text-secondary-shade/20" />
            <p className="text-sm text-grey">Votre panier est vide.</p>
            <Link to="/" className="mt-6 bg-secondary-shade px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary">
              Continuer mes achats
            </Link>
          </div>
        ) : (
          <>
            <div className={`mt-10 divide-y divide-secondary-shade/10 border-t border-secondary-shade/10 ${loading ? 'opacity-50' : ''}`}>
              {cart.items.map((item) => {
                const matched = matchedVariant(item);
                return (
                  <div key={itemKey(item)} className="py-6">
                    <div className="flex items-center gap-5">
                      <Link to={`/produit/${item.slug}`} className="h-24 w-20 shrink-0 overflow-hidden bg-grey-tint">
                        {item.image && <img src={item.image} alt={item.name} className="h-full w-full object-contain" />}
                      </Link>

                      <div className="min-w-0 flex-1">
                        <Link to={`/produit/${item.slug}`} className="text-sm font-medium text-secondary-shade hover:text-primary">{item.name}</Link>
                        {item.variant_label && <p className="mt-1 text-xs text-grey">{item.variant_label}</p>}
                        <p className="mt-1 text-xs text-grey">Quantité : {item.quantity}</p>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <p className="whitespace-nowrap text-sm font-medium text-secondary-shade">{money(item.subtotal)} FCFA</p>
                        <button type="button" onClick={() => removeItem(item)} disabled={pending} className="text-xs font-semibold uppercase tracking-[0.05em] text-primary hover:underline disabled:opacity-50">
                          Supprimer
                        </button>
                      </div>
                    </div>

                    {item.needs_variant && (
                      <div className="mt-4 bg-primary-tint/40 p-4">
                        <p className="mb-3 text-xs font-medium text-primary-shade">
                          <i className="fa-solid fa-circle-info mr-1.5" />Choisissez les options de cet article
                        </p>
                        {(item.variant_options?.attributes ?? []).map((attribute) => (
                          <div key={attribute.id} className="mb-3">
                            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-secondary-shade/70">{attribute.name}</p>
                            <div className="flex flex-wrap gap-2">
                              {attribute.values.map((option) => {
                                const selected = selections[itemKey(item)]?.[attribute.id] === option.id;
                                return (
                                  <button
                                    key={option.id}
                                    type="button"
                                    onClick={() => chooseValue(item, attribute.id, option.id)}
                                    title={option.value}
                                    aria-pressed={selected}
                                    className={attribute.type === 'color'
                                      ? `h-7 w-7 rounded-full ${selected ? 'ring-2 ring-offset-1 ring-secondary-shade' : 'ring-1 ring-secondary-shade/20'}`
                                      : `border px-3 py-1.5 text-xs ${selected ? 'border-secondary-shade text-secondary-shade' : 'border-secondary-shade/20 text-secondary-shade'}`}
                                    style={attribute.type === 'color' ? { backgroundColor: option.colorCode || '#ccc' } : undefined}
                                  >
                                    {attribute.type === 'color' ? '' : option.value}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => matched && chooseVariant(item.product_id, matched.id)}
                          disabled={!matched || pending}
                          className="w-full bg-secondary-shade py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-white transition hover:bg-primary disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:px-8"
                        >
                          Valider
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-secondary-shade/10 pt-6">
              <span className="text-sm font-medium uppercase tracking-[0.1em] text-secondary-shade">Sous-total</span>
              <span className="font-display text-2xl italic text-secondary-shade">{money(cart.subtotal)} FCFA</span>
            </div>

            <button
              type="button"
              onClick={checkout}
              disabled={hasUnselectedVariants || pending}
              className={`mt-8 block w-full px-6 py-4 text-center text-xs font-semibold uppercase tracking-[0.15em] transition ${hasUnselectedVariants || pending ? 'cursor-not-allowed bg-grey-tint text-grey/60' : 'bg-primary text-white hover:bg-primary-shade'}`}
            >
              {pending ? 'Chargement…' : 'Passer la commande'}
            </button>
            {hasUnselectedVariants && (
              <p className="mt-3 text-center text-xs text-grey">Choisissez une taille et une couleur pour chaque article avant de commander.</p>
            )}
          </>
        )}
      </main>
      <StoreFooter />
      <StoreAssistant />
    </>
  );
}

const money = (value) => new Intl.NumberFormat('fr-FR').format(Number(value || 0));
