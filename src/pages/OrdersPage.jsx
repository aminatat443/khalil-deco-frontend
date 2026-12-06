import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import AccountNav from '../components/AccountNav.jsx';
import AuthModal from '../components/AuthModal.jsx';
import StoreAssistant from '../components/StoreAssistant.jsx';
import StoreFooter from '../components/StoreFooter.jsx';
import StoreHeader from '../components/StoreHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const toneClasses = {
  amber: 'bg-amber-50 text-amber-700',
  blue: 'bg-blue-50 text-blue-700',
  primary: 'bg-primary-tint text-primary',
  green: 'bg-green-50 text-green-700',
  red: 'bg-red-50 text-red-700',
  neutral: 'bg-grey-tint text-grey',
};

const reasons = [
  ['taille', 'Dimensions incorrectes'],
  ['defaut', 'Article défectueux'],
  ['description', 'Ne correspond pas à la description'],
  ['autre', 'Autre'],
];

const formatMoney = (value) => new Intl.NumberFormat('fr-FR').format(Number(value || 0));
const errorMessage = (error) => Object.values(error.response?.data?.errors || {})[0]?.[0]
  || error.response?.data?.message
  || 'Une erreur est survenue. Veuillez réessayer.';

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, lastPage: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [savingReturn, setSavingReturn] = useState(false);
  const [payingOrder, setPayingOrder] = useState(null);
  const [error, setError] = useState('');
  const [authOpen, setAuthOpen] = useState(false);
  const [returnOrder, setReturnOrder] = useState(null);
  const [modalError, setModalError] = useState('');
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');

  const loadOrders = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/account/orders', { params: { page }, signal });
      setOrders(data.orders);
      setPagination(data.pagination);
    } catch (requestError) {
      if (requestError.code === 'ERR_CANCELED') return;
      console.error('Impossible de charger les commandes.', requestError);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (!user) return undefined;
    const controller = new AbortController();
    loadOrders(controller.signal);
    return () => controller.abort();
  }, [loadOrders, user?.id]);

  const submitReturn = async (event) => {
    event.preventDefault();
    if (!returnOrder) return;
    setSavingReturn(true);
    setError('');
    try {
      await api.post(`/account/orders/${returnOrder.id}/return`, { reason, description });
      setReturnOrder(null);
      setModalError('');
      setReason('');
      setDescription('');
      await loadOrders();
    } catch (requestError) {
      setModalError(errorMessage(requestError));
    } finally {
      setSavingReturn(false);
    }
  };

  const retryPayment = async (event, orderId) => {
    event.preventDefault();
    event.stopPropagation();
    setPayingOrder(orderId);
    setError('');
    try {
      const { data } = await api.post(`/account/orders/${orderId}/payment/retry`);
      if (data.redirectUrl) window.location.assign(data.redirectUrl);
      else await loadOrders();
    } catch (requestError) {
      setError(errorMessage(requestError));
      setPayingOrder(null);
    }
  };

  return (
    <>
      <StoreHeader />
      <main className="mx-auto max-w-4xl px-6 py-16 sm:px-10">
        {authLoading ? (
          <div className="space-y-5"><div className="h-10 animate-pulse bg-grey-tint" /><div className="h-56 animate-pulse bg-grey-tint" /></div>
        ) : !user ? (
          <section className="border border-secondary-shade/10 px-6 py-16 text-center">
            <i className="fa-solid fa-bag-shopping mb-4 text-2xl text-secondary-shade/20" />
            <h1 className="font-display text-3xl italic text-secondary-shade">Connectez-vous à votre compte</h1>
            <p className="mt-3 text-sm text-grey">Retrouvez ici le suivi de toutes vos commandes.</p>
            <button type="button" onClick={() => setAuthOpen(true)} className="mt-6 bg-secondary-shade px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary">Se connecter</button>
          </section>
        ) : (
          <>
            <Link to="/mon-compte" className="text-xs text-grey hover:text-primary"><i className="fa-solid fa-arrow-left mr-1" />Mon compte</Link>
            <h1 className="mt-3 font-display text-3xl font-normal italic text-secondary-shade sm:text-4xl">Mes commandes</h1>
            <AccountNav active="commandes" />

            {error && <p role="alert" className="mt-6 border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</p>}

            <div className="mt-8 space-y-3">
              {loading ? (
                Array.from({ length: 3 }, (_, index) => <div key={index} className="h-24 animate-pulse bg-grey-tint" />)
              ) : orders.length ? orders.map((order) => (
                <article key={order.id} className="border border-secondary-shade/10 bg-white p-4 shadow-sm transition hover:border-primary/40 hover:shadow-md sm:p-5">
                  <Link to={`/mon-compte/commandes/${order.id}`} className="block">
                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <span className="font-medium text-secondary-shade">{order.orderNumber}</span>
                        <span className="block text-xs text-grey sm:ml-2 sm:inline">{order.createdAt} · {order.itemsCount} article(s)</span>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end sm:gap-4">
                        <span className={`inline-flex max-w-[65%] whitespace-normal break-words px-2.5 py-1.5 text-[10px] font-semibold uppercase leading-tight tracking-[0.06em] sm:max-w-none sm:whitespace-nowrap ${toneClasses[order.tone] ?? toneClasses.neutral}`}>{order.status}</span>
                        <span className="whitespace-nowrap text-sm font-medium text-secondary-shade">{formatMoney(order.total)} FCFA</span>
                      </div>
                    </div>
                  </Link>

                  {(order.canRequestReturn || order.canRetryPayment) && (
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t border-secondary-shade/10 pt-3">
                      {order.canRequestReturn && (
                        <button type="button" onClick={() => { setModalError(''); setReturnOrder(order); }} className="text-xs font-semibold text-primary hover:underline">
                          <i className="fa-solid fa-rotate-left mr-1" />Demander un retour
                        </button>
                      )}
                      {order.canRetryPayment && (
                        <button type="button" disabled={payingOrder === order.id} onClick={(event) => retryPayment(event, order.id)} className="text-xs font-semibold text-primary hover:underline disabled:opacity-50">
                          <i className={`fa-solid ${payingOrder === order.id ? 'fa-spinner fa-spin' : 'fa-credit-card'} mr-1`} />
                          {payingOrder === order.id ? 'Redirection…' : 'Payer maintenant'}
                        </button>
                      )}
                    </div>
                  )}
                </article>
              )) : (
                <div className="flex flex-col items-center justify-center border border-dashed border-secondary-shade/15 py-20 text-center">
                  <i className="fa-solid fa-bag-shopping mb-4 text-2xl text-secondary-shade/20" />
                  <p className="text-sm text-grey">Vous n’avez pas encore passé de commande.</p>
                </div>
              )}
            </div>

            {pagination.lastPage > 1 && (
              <nav aria-label="Pagination des commandes" className="mt-8 flex items-center justify-between">
                <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)} className="border border-secondary-shade/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-secondary-shade transition hover:border-primary disabled:opacity-40">
                  <i className="fa-solid fa-arrow-left mr-2" />Précédent
                </button>
                <span className="text-xs text-grey">Page {pagination.currentPage} sur {pagination.lastPage} · {pagination.total} commandes</span>
                <button type="button" disabled={page >= pagination.lastPage || loading} onClick={() => setPage((current) => current + 1)} className="border border-secondary-shade/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-secondary-shade transition hover:border-primary disabled:opacity-40">
                  Suivant<i className="fa-solid fa-arrow-right ml-2" />
                </button>
              </nav>
            )}
          </>
        )}
      </main>

      {returnOrder && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-6">
          <button type="button" aria-label="Fermer" onClick={() => setReturnOrder(null)} className="absolute inset-0 bg-secondary-shade/40" />
          <section role="dialog" aria-modal="true" aria-labelledby="return-dialog-title" className="relative w-full max-w-md bg-white p-8">
            <button type="button" onClick={() => setReturnOrder(null)} className="absolute right-6 top-6 text-secondary-shade transition hover:text-primary" aria-label="Fermer"><i className="fa-solid fa-xmark" /></button>
            <h2 id="return-dialog-title" className="font-display text-2xl italic text-secondary-shade">Demander un retour</h2>
            <p className="mt-2 text-sm text-grey">Commande {returnOrder.orderNumber}</p>
            {modalError && <p role="alert" className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{modalError}</p>}
            <form onSubmit={submitReturn} className="mt-6 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">Motif du retour</span>
                <select required value={reason} onChange={(event) => setReason(event.target.value)} className="w-full border-b border-secondary-shade/20 bg-transparent py-2 text-sm outline-none focus:border-primary">
                  <option value="">Choisir…</option>
                  {reasons.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">Précisions (optionnel)</span>
                <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows="3" maxLength="1000" className="w-full border-b border-secondary-shade/20 bg-transparent py-2 text-sm outline-none focus:border-primary" />
              </label>
              <button type="submit" disabled={savingReturn} className="w-full bg-secondary-shade px-6 py-4 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary disabled:opacity-50">
                {savingReturn ? 'Envoi…' : 'Valider la demande'}
              </button>
            </form>
          </section>
        </div>
      )}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <StoreFooter />
      <StoreAssistant />
    </>
  );
}
