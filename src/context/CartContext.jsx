import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api.js';

const CartContext = createContext(null);
const emptyCart = { items: [], count: 0, subtotal: 0 };

export function CartProvider({ children }) {
  const navigate = useNavigate();
  const [cart, setCart] = useState(emptyCart);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('');

  const notify = useCallback((message) => setNotice(message), []);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/cart');
      setCart(data);
    } catch (requestError) {
      console.error('Impossible de charger le panier.', requestError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const refreshCart = () => refresh();
    refresh();
    window.addEventListener('khalil:cart-refresh', refreshCart);
    return () => window.removeEventListener('khalil:cart-refresh', refreshCart);
  }, [refresh]);

  const mutate = useCallback(async (request, onStockUnavailable) => {
    setPending(true);
    try {
      const { data } = await request();
      setCart(data);
      setError('');
      return true;
    } catch (requestError) {
      const message = (
        Object.values(requestError.response?.data?.errors || {})[0]?.[0]
        || requestError.response?.data?.message
        || 'Une erreur est survenue pendant la mise à jour du panier.'
      );
      setError(message);
      if (requestError.response?.data?.stock_unavailable) {
        if (onStockUnavailable) onStockUnavailable(message);
        else notify(message);
      }
      return false;
    } finally {
      setPending(false);
    }
  }, [notify]);

  const addProduct = useCallback((productId, variantId = null, options = {}) => (
    mutate(() => api.post('/cart/items', { product_id: productId, variant_id: variantId }), options.onStockUnavailable)
  ), [mutate]);

  const removeItem = useCallback((item) => (
    mutate(() => api.delete('/cart/items', { data: { product_id: item.product_id, variant_id: item.variant_id } }))
  ), [mutate]);

  const updateQuantity = useCallback((item, quantity) => (
    mutate(() => api.patch('/cart/items', { product_id: item.product_id, variant_id: item.variant_id, quantity }))
  ), [mutate]);

  const chooseVariant = useCallback((productId, variantId) => (
    mutate(() => api.post('/cart/items/variant', { product_id: productId, variant_id: variantId }))
  ), [mutate]);

  const checkout = useCallback(() => {
    setOpen(false);
    navigate('/commande');
  }, [navigate]);
  const value = useMemo(() => ({
    cart,
    loading,
    pending,
    error,
    notify,
    open,
    setOpen,
    addProduct,
    removeItem,
    updateQuantity,
    chooseVariant,
    checkout,
    refresh,
  }), [cart, loading, pending, error, notify, open, addProduct, removeItem, updateQuantity, chooseVariant, checkout, refresh]);

  return (
    <CartContext.Provider value={value}>
      {children}
      {notice && (
        <div role="alert" aria-live="assertive" className="fixed bottom-24 left-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-start gap-3 border border-red-200 bg-white px-5 py-4 text-sm text-red-800 shadow-xl">
          <i className="fa-solid fa-circle-exclamation mt-0.5 text-red-600" aria-hidden="true" />
          <p className="flex-1">{notice}</p>
          <button type="button" onClick={() => setNotice('')} aria-label="Fermer l’alerte" className="text-red-700 hover:text-red-900">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
      )}
      <CartDrawer />
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
}

function CartDrawer() {
  const { cart, error, loading, open, pending, setOpen, removeItem, chooseVariant, checkout } = useCart();
  const [selections, setSelections] = useState({});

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
  const hasUnselectedVariants = cart.items.some((item) => item.needs_variant);

  return (
    <div
      aria-hidden={!open}
      inert={!open}
      className={`fixed inset-0 z-[90] transition-opacity ease-out ${open ? 'duration-300 opacity-100' : 'duration-200 opacity-0 pointer-events-none'}`}
    >
      <button type="button" onClick={() => setOpen(false)} aria-label="Fermer le panier" className={`absolute inset-0 bg-secondary-shade/30 transition-opacity ease-out ${open ? 'duration-300 opacity-100' : 'duration-200 opacity-0'}`} />
      <aside className={`absolute inset-y-[5%] right-0 flex w-[90%] max-w-md flex-col overflow-hidden bg-white shadow-2xl transition-transform ease-out lg:inset-y-0 lg:w-full ${open ? 'duration-300 translate-x-0' : 'duration-250 translate-x-full'}`}>
        <div className="flex items-center justify-between border-b border-secondary-shade/10 px-5 py-5 sm:px-8 sm:py-6">
          <h2 className="font-display text-xl italic text-secondary-shade sm:text-2xl">Mon panier</h2>
          <button type="button" onClick={() => setOpen(false)} className="text-secondary-shade transition hover:text-primary" aria-label="Fermer">
            <i className="fa-solid fa-xmark text-lg" />
          </button>
        </div>

        {error && <p role="alert" className="border-b border-red-100 bg-red-50 px-5 py-3 text-xs text-red-700 sm:px-8">{error}</p>}

        <div className="flex-1 overflow-y-auto px-5 sm:px-8">
          {cart.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-24 text-center">
              <i className="fa-solid fa-bag-shopping mb-4 text-2xl text-secondary-shade/20" />
              <p className="text-sm text-grey">{loading ? 'Chargement du panier…' : 'Votre panier est vide.'}</p>
            </div>
          ) : cart.items.map((item) => {
            const optionData = item.variant_options;
            const matched = matchedVariant(item);
            return (
              <div key={itemKey(item)} className="border-b border-secondary-shade/10 py-4 sm:py-5">
                <div className="flex items-center gap-3 sm:gap-4">
                  <Link to={`/produit/${item.slug}`} onClick={() => setOpen(false)} className="h-20 w-16 shrink-0 overflow-hidden bg-grey-tint sm:h-24 sm:w-20">
                    {item.image && <img src={item.image} alt={item.name} className="h-full w-full object-cover" />}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link to={`/produit/${item.slug}`} onClick={() => setOpen(false)} className="text-xs font-medium text-secondary-shade hover:text-primary sm:text-sm">{item.name}</Link>
                    {item.variant_label && <p className="mt-1 text-[11px] text-grey sm:text-xs">{item.variant_label}</p>}
                    <p className="mt-1 text-[11px] text-grey sm:text-xs">Qté : {item.quantity}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <button type="button" onClick={() => removeItem(item)} disabled={pending} className="text-secondary-shade/40 transition hover:text-primary disabled:opacity-50" aria-label="Retirer du panier">
                      <i className="fa-solid fa-xmark" />
                    </button>
                    <p className="whitespace-nowrap text-xs font-medium text-secondary-shade sm:text-sm">{money(item.subtotal)} FCFA</p>
                  </div>
                </div>

                {item.needs_variant && (
                  <div className="mt-4 bg-primary-tint/40 p-4">
                    <p className="mb-3 text-xs font-medium text-primary-shade"><i className="fa-solid fa-circle-info mr-1.5" />Choisissez les options de cet article</p>
                    {(optionData?.attributes ?? []).map((attribute) => (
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
                      className="w-full bg-secondary-shade py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-white transition hover:bg-primary disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Valider
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!!cart.items.length && (
          <div className="border-t border-secondary-shade/10 px-5 py-5 sm:px-8 sm:py-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <span className="text-xs font-medium uppercase tracking-[0.1em] text-secondary-shade sm:text-sm">Sous-total</span>
              <span className="whitespace-nowrap font-display text-lg italic text-secondary-shade sm:text-xl">{money(cart.subtotal)} FCFA</span>
            </div>
            <button type="button" onClick={checkout} disabled={hasUnselectedVariants || pending} className="block w-full px-6 py-4 text-center text-xs font-semibold uppercase tracking-[0.15em] transition disabled:cursor-not-allowed disabled:bg-grey-tint disabled:text-grey/60 enabled:bg-primary enabled:text-white enabled:hover:bg-primary-shade">
              {pending ? 'Chargement…' : 'Commander'}
            </button>
            {hasUnselectedVariants && <p className="mt-3 text-center text-xs text-grey">Choisissez une option pour chaque article avant de commander.</p>}
            <Link to="/panier" onClick={() => setOpen(false)} className="mt-3 block w-full px-6 py-3 text-center text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade transition hover:text-primary">Voir le panier</Link>
          </div>
        )}
      </aside>
    </div>
  );
}

const money = (value) => new Intl.NumberFormat('fr-FR').format(Number(value || 0));
