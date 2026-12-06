import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api.js';
import AuthModal from '../components/AuthModal.jsx';
import StoreAssistant from '../components/StoreAssistant.jsx';
import StoreFooter from '../components/StoreFooter.jsx';
import StoreHeader from '../components/StoreHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const steps = [
  ['recue', 'Reçue'],
  ['confirmee', 'Confirmée'],
  ['en_preparation', 'En préparation'],
  ['expediee', 'Expédiée'],
  ['livree', 'Livrée'],
];

const reasons = [
  ['taille', 'Dimensions incorrectes'],
  ['defaut', 'Article défectueux'],
  ['description', 'Ne correspond pas à la description'],
  ['autre', 'Autre'],
];

const toneClasses = {
  amber: 'bg-amber-50 text-amber-700',
  blue: 'bg-blue-50 text-blue-700',
  primary: 'bg-primary-tint text-primary',
  green: 'bg-green-50 text-green-700',
  red: 'bg-red-50 text-red-700',
  neutral: 'bg-grey-tint text-grey',
};

const formatMoney = (value) => new Intl.NumberFormat('fr-FR').format(Number(value || 0));
const errorMessage = (error) => Object.values(error.response?.data?.errors || {})[0]?.[0]
  || error.response?.data?.message
  || 'Une erreur est survenue. Veuillez réessayer.';

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const { user, loading: authLoading } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [authOpen, setAuthOpen] = useState(false);
  const [showBackAlert, setShowBackAlert] = useState(false);
  const [activeReturn, setActiveReturn] = useState(null);
  const [returnReason, setReturnReason] = useState('');
  const [returnDescription, setReturnDescription] = useState('');
  const [submittingReturn, setSubmittingReturn] = useState(false);
  const [retryingPayment, setRetryingPayment] = useState(false);

  const loadOrder = useCallback(async (signal, silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/account/orders/${orderId}`, { signal });
      setOrder(data.order);
    } catch (requestError) {
      if (requestError.code === 'ERR_CANCELED') return;
      console.error('Impossible de charger le détail de la commande.', requestError);
    } finally {
      if (!silent && !signal?.aborted) setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (!user) return undefined;
    const controller = new AbortController();
    loadOrder(controller.signal);
    return () => controller.abort();
  }, [loadOrder, user?.id]);

  useEffect(() => {
    if (!user || order?.statusKey !== 'en_attente_paiement') return undefined;
    let active = true;
    const checkStatus = async () => {
      try {
        const { data } = await api.get(`/account/orders/${orderId}/status`);
        const stillAwaiting = data.status === 'en_attente_paiement';
        if (active && (!stillAwaiting || data.payment_status !== order.paymentStatus)) {
          await loadOrder(undefined, true);
        }
        return stillAwaiting;
      } catch (requestError) {
        if (active && requestError.response?.status !== 401) {
          console.error('Impossible de vérifier le statut de la commande.', requestError);
        }
        return null;
      }
    };
    const interval = window.setInterval(checkStatus, 5000);
    const onPageShow = async (event) => {
      if (!event.persisted) return;
      if (await checkStatus()) setShowBackAlert(true);
    };
    window.addEventListener('pageshow', onPageShow);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [loadOrder, order?.paymentStatus, order?.statusKey, orderId, user]);

  const submitReturn = async (event, item) => {
    event.preventDefault();
    setSubmittingReturn(true);
    setError('');
    try {
      await api.post('/account/returns', {
        order_item_id: item.id,
        reason: returnReason,
        description: returnDescription,
      });
      setActiveReturn(null);
      setReturnReason('');
      setReturnDescription('');
      await loadOrder(undefined, true);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSubmittingReturn(false);
    }
  };

  const retryPayment = async () => {
    setRetryingPayment(true);
    setError('');
    try {
      const { data } = await api.post(`/account/orders/${orderId}/payment/retry`);
      if (data.redirectUrl) {
        window.location.assign(data.redirectUrl);
      } else {
        setShowBackAlert(false);
        await loadOrder(undefined, true);
      }
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setRetryingPayment(false);
    }
  };

  return (
    <>
      <StoreHeader />
      <main className="mx-auto max-w-5xl px-6 py-16 sm:px-10">
        {authLoading || loading ? (
          <div className="space-y-6"><div className="h-10 animate-pulse bg-grey-tint" /><div className="h-48 animate-pulse bg-grey-tint" /><div className="h-64 animate-pulse bg-grey-tint" /></div>
        ) : !user ? (
          <section className="border border-secondary-shade/10 px-6 py-16 text-center">
            <i className="fa-solid fa-bag-shopping mb-4 text-2xl text-secondary-shade/20" />
            <h1 className="font-display text-3xl italic text-secondary-shade">Connectez-vous à votre compte</h1>
            <p className="mt-3 text-sm text-grey">Connectez-vous pour consulter le détail de votre commande.</p>
            <button type="button" onClick={() => setAuthOpen(true)} className="mt-6 bg-secondary-shade px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary">Se connecter</button>
          </section>
        ) : order ? (
          <>
            <Link to="/mon-compte/commandes" className="text-xs text-grey hover:text-primary"><i className="fa-solid fa-arrow-left mr-1" />Mes commandes</Link>

            <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-display text-2xl font-normal italic text-secondary-shade sm:text-3xl lg:text-4xl">{order.orderNumber}</h1>
                  <span className={`inline-flex px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.06em] ${toneClasses[order.tone] ?? toneClasses.neutral}`}>{order.status}</span>
                </div>
                <p className="mt-1 text-xs text-grey">Passée le {order.createdAtTime}</p>
              </div>
              <a href={order.invoiceUrl} target="_blank" rel="noreferrer" className="inline-flex w-full items-center justify-center gap-2 border border-secondary-shade/20 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-secondary-shade transition hover:border-secondary-shade sm:w-auto">
                <i className="fa-solid fa-file-invoice" />Télécharger la facture
              </a>
            </div>

            {error && <p role="alert" className="mt-6 border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</p>}

            {order.statusKey === 'annulee' ? (
              <div className="mt-10 border border-red-200 bg-red-50 px-6 py-5 text-sm text-red-700">
                <i className="fa-solid fa-circle-xmark mr-2" />
                {order.adminNoteExpired ? 'Le délai de paiement de cette commande est expiré.' : 'Cette commande a été annulée.'}
              </div>
            ) : order.statusKey === 'en_attente_paiement' ? (
              <div className="mt-10 border border-tertiary-shade/40 bg-tertiary-shade/5 px-6 py-6 text-center text-sm text-secondary-shade">
                <i className="fa-solid fa-hourglass-half mr-2 text-tertiary-shade" />
                {['cancelled', 'failed'].includes(order.latestPaymentStatus)
                  ? 'Le paiement n’a pas été effectué. Votre commande est toujours en attente de paiement.'
                  : 'Votre commande a été enregistrée. Il ne reste plus qu’à finaliser le paiement pour qu’elle soit confirmée.'}
                {order.canRetryPayment && (
                  <div className="mt-4">
                    <button type="button" onClick={retryPayment} disabled={retryingPayment} className="inline-block bg-secondary-shade px-8 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary disabled:opacity-50">
                      <i className={`fa-solid ${retryingPayment ? 'fa-spinner fa-spin' : 'fa-credit-card'} mr-2`} />
                      {retryingPayment ? 'Redirection…' : 'Payer maintenant'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <section aria-label="Suivi de commande" className="mt-12 border border-secondary-shade/10 bg-white p-4 shadow-sm sm:p-6 lg:p-8">
                <ol className="space-y-3 lg:hidden">
                  {steps.map(([key, label], index) => {
                    const currentIndex = steps.findIndex(([stepKey]) => stepKey === order.statusKey);
                    const complete = index <= currentIndex;
                    const checked = index < currentIndex || order.statusKey === 'livree';
                    return (
                      <li key={key} className="flex items-start gap-3">
                        <div className="flex w-7 shrink-0 flex-col items-center">
                          <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold ${complete ? 'bg-primary text-white' : 'bg-grey-tint text-grey'}`}>
                            {checked ? <i className="fa-solid fa-check text-[9px]" /> : index + 1}
                          </span>
                          {index < steps.length - 1 && <span className={`mt-1 h-5 w-px ${index < currentIndex ? 'bg-primary' : 'bg-grey-tint'}`} />}
                        </div>
                        <p className={`pt-1 text-xs font-medium uppercase tracking-[0.05em] ${complete ? 'text-secondary-shade' : 'text-grey'}`}>
                          {label}
                          {index === currentIndex && <span className="ml-2 text-[10px] font-semibold text-primary">En cours</span>}
                        </p>
                      </li>
                    );
                  })}
                </ol>
                <div className="hidden items-start justify-between gap-1 lg:flex">
                  {steps.map(([key, label], index) => {
                    const currentIndex = steps.findIndex(([stepKey]) => stepKey === order.statusKey);
                    const complete = index <= currentIndex;
                    const checked = index < currentIndex || order.statusKey === 'livree';
                    return (
                      <div key={key} className="flex flex-1 flex-col items-center text-center">
                        <div className="flex w-full items-center">
                          <div className={`h-px flex-1 ${index === 0 ? 'bg-transparent' : (index <= currentIndex ? 'bg-primary' : 'bg-grey-tint')}`} />
                          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${complete ? 'bg-primary text-white' : 'bg-grey-tint text-grey'}`}>
                            {checked ? <i className="fa-solid fa-check text-[9px]" /> : index + 1}
                          </span>
                          <div className={`h-px flex-1 ${index === steps.length - 1 ? 'bg-transparent' : (index < currentIndex ? 'bg-primary' : 'bg-grey-tint')}`} />
                        </div>
                        <p className={`mt-2 text-[10px] uppercase tracking-[0.05em] ${complete ? 'text-secondary-shade' : 'text-grey'}`}>{label}</p>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_320px]">
              <div className="space-y-3">
                {order.items.map((item) => (
                  <article key={item.id} className="border border-secondary-shade/10 bg-white p-4 shadow-sm sm:p-5">
                    <div className="flex items-center justify-between gap-4 text-sm">
                      <div className="min-w-0">
                        <p className="break-words font-medium text-secondary-shade">{item.productName}</p>
                        {item.variantLabel && <p className="text-xs text-grey">{item.variantLabel}</p>}
                        <p className="mt-0.5 text-xs text-grey">Qté : {item.quantity}</p>
                      </div>
                      <p className="shrink-0 whitespace-nowrap font-medium text-secondary-shade">{formatMoney(item.subtotal)} FCFA</p>
                    </div>

                    {order.statusKey !== 'annulee' && item.return ? (
                      <p className="mt-3 border-t border-secondary-shade/10 pt-3 text-xs text-grey">
                        <i className="fa-solid fa-rotate-left mr-1.5" />Retour {item.return.status}
                      </p>
                    ) : item.canRequestReturn ? (
                      <div className="mt-3 border-t border-secondary-shade/10 pt-3">
                        <button type="button" onClick={() => setActiveReturn(activeReturn === item.id ? null : item.id)} className="text-xs font-semibold text-primary hover:underline">
                          Demander un retour
                        </button>
                        {activeReturn === item.id && (
                          <form onSubmit={(event) => submitReturn(event, item)} className="mt-3 space-y-3 border border-secondary-shade/10 bg-grey-tint/40 p-4">
                            <select required value={returnReason} onChange={(event) => setReturnReason(event.target.value)} className="w-full border-b border-secondary-shade/20 bg-transparent py-2 text-sm outline-none focus:border-primary">
                              <option value="">Motif du retour</option>
                              {reasons.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                            <textarea value={returnDescription} onChange={(event) => setReturnDescription(event.target.value)} rows="2" maxLength="1000" placeholder="Précisez (optionnel)" className="w-full border-b border-secondary-shade/20 bg-transparent py-2 text-sm outline-none focus:border-primary" />
                            <button type="submit" disabled={submittingReturn} className="bg-secondary-shade px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-white transition hover:bg-primary disabled:opacity-50">
                              {submittingReturn ? 'Envoi…' : 'Envoyer la demande'}
                            </button>
                          </form>
                        )}
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>

              <aside className="space-y-4">
                <section className="border border-secondary-shade/10 bg-white p-6 shadow-sm">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">Résumé</h2>
                  <div className="mt-4 space-y-1.5 text-sm text-grey">
                    <div className="flex justify-between"><span>Sous-total</span><span>{formatMoney(order.subtotal)} FCFA</span></div>
                    <div className="flex justify-between"><span>Livraison{order.deliveryZone ? ` (${order.deliveryZone})` : ''}</span><span>{formatMoney(order.deliveryFee)} FCFA</span></div>
                    {Number(order.discount) > 0 && <div className="flex justify-between text-primary"><span>Réduction</span><span>-{formatMoney(order.discount)} FCFA</span></div>}
                  </div>
                  <div className="mt-3 flex justify-between border-t border-secondary-shade/10 pt-3">
                    <span className="text-sm font-medium uppercase tracking-[0.1em] text-secondary-shade">Total</span>
                    <span className="font-display text-xl italic text-secondary-shade">{formatMoney(order.total)} FCFA</span>
                  </div>
                </section>

                <section className="border border-secondary-shade/10 bg-white p-6 text-sm text-grey shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">Livraison</p>
                  {order.isInStore ? (
                    <p className="mt-2">Retrait en boutique</p>
                  ) : (
                    <>
                      <p className="mt-2">{order.deliveryAddress}{order.deliveryQuartier ? `, ${order.deliveryQuartier}` : ''}</p>
                      <p>{order.deliveryCity}, {order.deliveryRegion}</p>
                    </>
                  )}
                  <p className="mt-4 text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">Paiement</p>
                  <p className="mt-2">{order.paymentMethod}</p>
                  <p className={`mt-1 text-xs font-medium ${order.paymentStatus === 'paid' ? 'text-primary' : 'text-tertiary-shade'}`}>
                    {order.paymentStatus === 'paid'
                      ? <><i className="fa-solid fa-circle-check mr-1" />Payé</>
                      : <><i className="fa-solid fa-hourglass-half mr-1" />En attente de paiement</>}
                  </p>
                </section>
              </aside>
            </div>
          </>
        ) : (
          <section className="py-16 text-center">
            {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : <p className="text-sm text-grey">Commande introuvable.</p>}
            <Link to="/mon-compte/commandes" className="mt-5 inline-block text-xs font-semibold text-primary hover:underline">Retour à mes commandes</Link>
          </section>
        )}
      </main>

      {showBackAlert && order?.statusKey === 'en_attente_paiement' && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-secondary-shade/60 p-4" onClick={() => setShowBackAlert(false)}>
          <section role="dialog" aria-modal="true" className="w-full max-w-sm bg-white p-6 text-center shadow-xl" onClick={(event) => event.stopPropagation()}>
            <i className="fa-solid fa-triangle-exclamation text-2xl text-tertiary-shade" />
            <p className="mt-4 text-sm text-secondary-shade">Votre commande n’est pas encore confirmée.<br />Veuillez effectuer le paiement pour confirmer votre commande.</p>
            <div className="mt-5 flex flex-col gap-2">
              <button type="button" onClick={retryPayment} disabled={retryingPayment} className="w-full bg-primary px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary-shade disabled:opacity-50">
                {retryingPayment ? 'Redirection…' : 'Payer maintenant'}
              </button>
              <button type="button" onClick={() => setShowBackAlert(false)} className="w-full border border-secondary-shade/15 px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade transition hover:border-secondary-shade/30">Retourner à la commande</button>
            </div>
          </section>
        </div>
      )}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <StoreFooter />
      <StoreAssistant />
    </>
  );
}
