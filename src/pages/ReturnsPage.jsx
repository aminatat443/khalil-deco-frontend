import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import AccountNav from '../components/AccountNav.jsx';
import StoreAssistant from '../components/StoreAssistant.jsx';
import StoreFooter from '../components/StoreFooter.jsx';
import StoreHeader from '../components/StoreHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const toneClasses = {
  amber: 'bg-amber-50 text-amber-600',
  blue: 'bg-blue-50 text-blue-600',
  neutral: 'bg-grey-tint text-grey',
  red: 'bg-red-50 text-red-600',
  green: 'bg-green-50 text-green-700',
};

export default function ReturnsPage() {
  const { user, loading: authLoading } = useAuth();
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadReturns = useCallback(async (signal) => {
    setLoading(true);
    try {
      const { data } = await api.get('/account/returns', { signal });
      setReturns(data.returns);
    } catch (requestError) {
      if (requestError.code === 'ERR_CANCELED') return;
      console.error('Impossible de charger les demandes de retour.', requestError);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    const controller = new AbortController();
    loadReturns(controller.signal);
    return () => controller.abort();
  }, [loadReturns, user?.id]);

  return (
    <>
      <StoreHeader />
      <main className="mx-auto max-w-4xl px-6 py-16 sm:px-10">
        {!authLoading && !user ? (
          <div className="border border-secondary-shade/10 py-20 text-center">
            <i className="fa-solid fa-rotate-left mb-4 text-2xl text-secondary-shade/20" />
            <p className="text-sm text-grey">Connectez-vous pour consulter vos retours.</p>
            <Link to="/" className="mt-6 inline-block bg-secondary-shade px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary">Retour à la boutique</Link>
          </div>
        ) : (
          <>
            <Link to="/mon-compte" className="text-xs text-grey hover:text-primary"><i className="fa-solid fa-arrow-left mr-1" />Mon compte</Link>
            <h1 className="mt-3 font-display text-3xl font-normal italic text-secondary-shade sm:text-4xl">Mes retours</h1>
            <AccountNav active="retours" />

            <div className="mt-8 space-y-3">
              {loading ? (
                Array.from({ length: 3 }, (_, index) => <div key={index} className="h-24 animate-pulse bg-grey-tint" />)
              ) : returns.length ? returns.map((item) => (
                <article key={item.id} className="border border-secondary-shade/10 bg-white p-4 shadow-sm sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-secondary-shade">{item.productName}</p>
                      <p className="mt-1 text-xs text-grey">Commande {item.orderNumber} · demandé le {item.requestedAt}</p>
                    </div>
                    <span className={`inline-flex w-fit rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${toneClasses[item.tone] ?? toneClasses.neutral}`}>{item.status}</span>
                  </div>
                  {item.description && <p className="mt-3 border-t border-secondary-shade/10 pt-3 text-xs text-grey">{item.description}</p>}
                </article>
              )) : (
                <div className="flex flex-col items-center justify-center border border-dashed border-secondary-shade/15 py-20 text-center">
                  <i className="fa-solid fa-rotate-left mb-4 text-2xl text-secondary-shade/20" />
                  <p className="text-sm text-grey">Aucune demande de retour pour le moment.</p>
                </div>
              )}
            </div>
          </>
        )}
      </main>
      <StoreFooter />
      <StoreAssistant />
    </>
  );
}
