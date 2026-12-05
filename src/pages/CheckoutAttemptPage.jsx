import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api.js';
import StoreAssistant from '../components/StoreAssistant.jsx';
import StoreFooter from '../components/StoreFooter.jsx';
import StoreHeader from '../components/StoreHeader.jsx';

export default function CheckoutAttemptPage() {
  const { reference } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('processing');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let interval;
    const poll = async () => {
      try {
        const { data } = await api.get(`/checkout/attempts/${encodeURIComponent(reference)}`);
        if (!active) return;
        setStatus(data.status);
        if (data.order) {
          window.dispatchEvent(new Event('khalil:cart-refresh'));
          navigate(data.isAccountOrder
            ? `/mon-compte/commandes/${data.order.id}`
            : '/commande/confirmation', {
            replace: true,
            ...(!data.isAccountOrder ? { state: { receipt: data.order } } : {}),
          });
          window.clearInterval(interval);
        } else if (['cancelled', 'failed'].includes(data.status)) {
          setFailed(true);
          window.clearInterval(interval);
        }
      } catch (requestError) {
        if (active) console.error('Impossible de vérifier le statut du paiement.', requestError);
      }
    };
    interval = window.setInterval(poll, 3000);
    poll();
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [navigate, reference]);

  return (
    <>
      <StoreHeader />
      <main className="mx-auto max-w-lg px-6 py-24 text-center sm:px-10">
        {failed ? (
          <>
            <i className="fa-solid fa-circle-xmark text-3xl text-red-500" />
            <h1 className="mt-6 font-display text-3xl font-normal italic text-secondary-shade">Le paiement n’a pas abouti</h1>
            <p className="mt-3 text-sm text-grey">Aucune commande n’a été créée. Votre panier est toujours disponible — vous pouvez réessayer.</p>
            <Link to="/commande" className="mt-8 inline-block bg-secondary-shade px-8 py-4 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary">Retour au paiement</Link>
          </>
        ) : (
          <>
            <i className="fa-solid fa-circle-notch fa-spin text-3xl text-primary" />
            <h1 className="mt-6 font-display text-3xl font-normal italic text-secondary-shade">Vérification du paiement…</h1>
            <p className="mt-3 text-sm text-grey">Votre paiement est en cours de confirmation. Cette page se met à jour automatiquement — ne la fermez pas.</p>
            <p className="mt-2 text-xs text-grey">État : {status}</p>
          </>
        )}
      </main>
      <StoreFooter />
      <StoreAssistant />
    </>
  );
}
