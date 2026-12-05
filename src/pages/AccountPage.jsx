import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import AccountNav from '../components/AccountNav.jsx';
import AuthModal from '../components/AuthModal.jsx';
import StoreAssistant from '../components/StoreAssistant.jsx';
import StoreFooter from '../components/StoreFooter.jsx';
import StoreHeader from '../components/StoreHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const emptyAddress = {
  full_name: '',
  phone: '',
  region: '',
  city: '',
  address: '',
  instructions: '',
};

const toneClasses = {
  amber: 'bg-amber-50 text-amber-700',
  blue: 'bg-blue-50 text-blue-700',
  primary: 'bg-primary-tint text-primary',
  green: 'bg-green-50 text-green-700',
  red: 'bg-red-50 text-red-700',
  neutral: 'bg-grey-tint text-grey',
};

export default function AccountPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState(null);
  const [address, setAddress] = useState(emptyAddress);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [authOpen, setAuthOpen] = useState(false);

  const loadAccount = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const { data: result } = await api.get('/account', { signal });
      setData(result);
      setAddress({
        ...emptyAddress,
        ...result.defaultAddress,
        full_name: result.defaultAddress?.full_name || result.user.name,
        city: result.defaultAddress?.quartier || result.defaultAddress?.city || '',
      });
    } catch (requestError) {
      if (requestError.code === 'ERR_CANCELED') return;
      console.error('Impossible de charger le compte.', requestError);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setData(null);
      return undefined;
    }
    const controller = new AbortController();
    loadAccount(controller.signal);
    return () => controller.abort();
  }, [loadAccount, user?.id]);

  const updateAddress = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const { data: result } = await api.put('/account/address', address);
      setSuccess(result.message);
    } catch (requestError) {
      setError(
        Object.values(requestError.response?.data?.errors || {})[0]?.[0]
        || requestError.response?.data?.message
        || 'Impossible d’enregistrer votre adresse.',
      );
    } finally {
      setSaving(false);
    }
  };

  const detectLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('La géolocalisation n’est pas disponible sur cet appareil.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.latitude}&lon=${coords.longitude}&addressdetails=1&zoom=18&accept-language=fr`);
          if (!response.ok) throw new Error('Reverse geocoding failed');
          const result = await response.json();
          const place = result.address || {};
          const region = place.state || place.region || '';
          const city = place.suburb || place.neighbourhood || place.quarter || place.city_district
            || place.city || place.town || place.village || place.county || '';
          const street = [place.house_number, place.road].filter(Boolean).join(' ');

          setAddress((current) => ({
            ...current,
            ...(region ? { region } : {}),
            ...(city ? { city } : {}),
            ...(street ? { address: street } : {}),
          }));
          if (!region && !city) {
            setLocationError('Adresse introuvable à partir de votre position. Renseignez-la manuellement.');
          }
        } catch {
          setLocationError('Impossible de déterminer votre adresse. Renseignez-la manuellement.');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocationError('Localisation refusée ou indisponible. Renseignez votre adresse manuellement.');
        setLocating(false);
      },
      { timeout: 10000 },
    );
  };

  const deleteAccount = async () => {
    if (!window.confirm('Supprimer définitivement votre compte Khalil Déco ? Cette action est irréversible.')) return;
    setDeleting(true);
    setError('');
    try {
      await api.delete('/account');
      window.dispatchEvent(new Event('khalil:unauthenticated'));
      window.location.assign('/');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Impossible de supprimer votre compte.');
      setDeleting(false);
    }
  };

  return (
    <>
      <StoreHeader />
      <main className="mx-auto max-w-4xl px-6 py-16 sm:px-10">
        {authLoading || loading ? (
          <div aria-label="Chargement du compte" className="space-y-6">
            <div className="h-16 animate-pulse bg-grey-tint" />
            <div className="h-64 animate-pulse bg-grey-tint" />
          </div>
        ) : !user ? (
          <section className="border border-secondary-shade/10 px-6 py-16 text-center">
            <i className="fa-regular fa-user mb-4 text-2xl text-secondary-shade/20" />
            <h1 className="font-display text-3xl italic text-secondary-shade">Connectez-vous à votre compte</h1>
            <p className="mt-3 text-sm text-grey">Accédez à votre profil et à vos informations de livraison.</p>
            <button type="button" onClick={() => setAuthOpen(true)} className="mt-6 bg-secondary-shade px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary">Se connecter</button>
          </section>
        ) : (
          <>
            <div className="flex items-center gap-5">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center bg-secondary-shade font-display text-2xl italic text-white">
                {Array.from(user.name)[0]?.toLocaleUpperCase()}
              </div>
              <div>
                <h1 className="font-display text-3xl font-normal italic text-secondary-shade sm:text-4xl">{user.name}</h1>
                <p className="mt-0.5 text-sm text-grey">{user.email}</p>
              </div>
            </div>

            {!data?.user.isStaff && (
              <>
                <AccountNav active="profil" />

                <section id="adresse" className="mt-10 scroll-mt-24">
                  <div className="flex items-center gap-2.5">
                    <i className="fa-solid fa-location-dot text-sm text-primary" />
                    <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-secondary-shade">Adresse de livraison</h2>
                  </div>
                  <p className="mt-2 text-sm text-grey">
                    Enregistrez votre adresse une fois pour toutes : elle sera proposée automatiquement à chaque commande, pour aller plus vite.
                  </p>

                  <form onSubmit={updateAddress} className="mt-6 space-y-6 border border-secondary-shade/10 bg-white p-6 shadow-sm sm:p-8">
                    {error && <p role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
                    {success && <p role="status" className="border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{success}</p>}

                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                      <AddressInput label="Nom complet" name="full_name" value={address.full_name} onChange={setAddress} required />
                      <AddressInput label="Téléphone" name="phone" type="tel" value={address.phone} onChange={setAddress} required placeholder="77 000 00 00" />
                    </div>

                    <div>
                      <button type="button" onClick={detectLocation} disabled={locating} className="inline-flex items-center gap-2 border border-secondary-shade/20 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-secondary-shade transition hover:border-secondary-shade disabled:opacity-50 lg:text-xs lg:tracking-[0.1em]">
                        <i className={`fa-solid ${locating ? 'fa-spinner fa-spin' : 'fa-location-crosshairs'}`} />
                        {locating ? 'Localisation…' : 'Utiliser ma position actuelle'}
                      </button>
                      {locationError && <p role="alert" className="mt-2 text-xs text-red-600">{locationError}</p>}
                    </div>

                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                      <AddressInput label="Région" name="region" value={address.region} onChange={setAddress} required />
                      <AddressInput label="Ville" name="city" value={address.city} onChange={setAddress} required />
                    </div>
                    <AddressInput label="Complément d’adresse" name="address" value={address.address} onChange={setAddress} required placeholder="Numéro de rue, villa, repère…" />
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">Instructions (optionnel)</span>
                      <textarea name="instructions" value={address.instructions} onChange={(event) => setAddress((current) => ({ ...current, instructions: event.target.value }))} rows="2" className="w-full border-b border-secondary-shade/20 bg-transparent py-2 text-sm text-secondary-shade outline-none focus:border-primary" />
                    </label>

                    <button type="submit" disabled={saving} className="w-full bg-secondary-shade px-8 py-4 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary disabled:opacity-50 sm:w-auto">
                      {saving ? 'Enregistrement…' : 'Enregistrer mon adresse'}
                    </button>
                  </form>
                </section>

                <section className="mt-12">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <i className="fa-solid fa-bag-shopping text-sm text-primary" />
                      <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-secondary-shade">Commandes récentes</h2>
                    </div>
                    <Link to="/mon-compte/commandes" className="text-xs font-semibold text-primary hover:underline">Tout voir</Link>
                  </div>

                  <div className="mt-4 space-y-3">
                    {data?.recentOrders.length ? data.recentOrders.map((order) => (
                      <Link key={order.id} to={`/mon-compte/commandes/${order.id}`} className="flex flex-col gap-3 border border-secondary-shade/10 bg-white p-4 text-sm shadow-sm transition hover:border-primary/40 hover:shadow-md sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5">
                        <div className="min-w-0">
                          <span className="font-medium text-secondary-shade">{order.orderNumber}</span>
                          <span className="block text-xs text-grey sm:ml-2 sm:inline">{order.createdAt} · {order.itemsCount} article(s)</span>
                        </div>
                        <div className="flex items-center justify-between gap-3 sm:justify-end sm:gap-4">
                          <span className={`inline-flex px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.06em] ${toneClasses[order.tone] ?? toneClasses.neutral}`}>{order.status}</span>
                          <span className="whitespace-nowrap text-xs font-medium text-secondary-shade">{money(order.total)} FCFA</span>
                          <i className="hidden shrink-0 fa-solid fa-chevron-right text-[10px] text-grey/50 sm:block" />
                        </div>
                      </Link>
                    )) : (
                      <div className="flex flex-col items-center justify-center border border-dashed border-secondary-shade/15 py-16 text-center">
                        <i className="fa-solid fa-bag-shopping mb-4 text-2xl text-secondary-shade/20" />
                        <p className="text-sm text-grey">Aucune commande pour le moment.</p>
                      </div>
                    )}
                  </div>
                </section>
              </>
            )}

            <section className="mt-16 border border-red-200 bg-red-50 p-6">
              <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-red-700">Zone dangereuse</h2>
              <p className="mt-2 text-sm text-grey">La suppression de votre compte est définitive et ne peut pas être annulée.</p>
              {error && data?.user.isStaff && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
              <button type="button" onClick={deleteAccount} disabled={deleting} className="mt-4 bg-red-600 px-6 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-white transition hover:bg-red-700 disabled:opacity-50">
                {deleting ? 'Suppression…' : 'Supprimer mon compte'}
              </button>
            </section>
          </>
        )}
      </main>
      <StoreFooter />
      <StoreAssistant />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}

function AddressInput({ label, name, value, onChange, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">{label}</span>
      <input {...props} type={props.type ?? 'text'} name={name} value={value ?? ''} onChange={(event) => onChange((current) => ({ ...current, [name]: event.target.value }))} className="w-full border-b border-secondary-shade/20 bg-transparent py-2 text-sm text-secondary-shade outline-none focus:border-primary" />
    </label>
  );
}

const money = (value) => new Intl.NumberFormat('fr-FR').format(Number(value || 0));
