import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api, { backendUrl } from '../api.js';
import StoreAssistant from '../components/StoreAssistant.jsx';
import StoreFooter from '../components/StoreFooter.jsx';
import StoreHeader from '../components/StoreHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

const money = (value) => new Intl.NumberFormat('fr-FR').format(Number(value || 0));
const initialForm = {
  customer_name: '',
  customer_phone: '',
  customer_email: '',
  delivery_region: '',
  delivery_city: '',
  delivery_quartier: '',
  delivery_address: '',
  delivery_instructions: '',
};
const paymentOptions = [
  { key: 'wave', label: 'Wave', image: 'logo_wave.png' },
  { key: 'orange_money', label: 'Orange Money', image: 'logo_orange_money.png' },
  { key: 'carte', label: 'Carte bancaire', image: 'logo_carte.jpeg' },
  { key: 'cod', label: 'Paiement à la livraison' },
];

const firstError = (error) => Object.values(error.response?.data?.errors || {})[0]?.[0]
  || error.response?.data?.message
  || 'Une erreur est survenue. Veuillez réessayer.';

export default function CheckoutPage() {
  const { user } = useAuth();
  const { notify } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [step, setStep] = useState(1);
  const [deliveryId, setDeliveryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [addressError, setAddressError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadCheckout = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const { data: result } = await api.get('/checkout', { signal });
      setData(result);
      setForm((current) => ({
        ...current,
        customer_name: result.user?.name || current.customer_name,
        customer_email: result.user?.email || current.customer_email,
        customer_phone: result.defaultAddress?.phone || current.customer_phone,
        delivery_region: result.defaultAddress?.region || current.delivery_region,
        delivery_city: result.defaultAddress?.quartier || result.defaultAddress?.city || current.delivery_city,
        delivery_address: result.defaultAddress?.address || current.delivery_address,
        delivery_instructions: result.defaultAddress?.instructions || current.delivery_instructions,
      }));
      setDeliveryId(result.matchedDeliveryId ? String(result.matchedDeliveryId) : '');
      const returnedFromPayment = new URLSearchParams(window.location.search).get('payment') === 'cancelled';
      setStep(returnedFromPayment ? 3 : (result.user && result.defaultAddress && result.matchedDeliveryId
        ? 3
        : (result.user && result.defaultAddress ? 2 : 1)));
    } catch (requestError) {
      if (requestError.code === 'ERR_CANCELED') return;
      console.error('Impossible de charger le checkout.', requestError);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadCheckout(controller.signal);
    return () => controller.abort();
  }, [loadCheckout]);

  useEffect(() => {
    if (new URLSearchParams(location.search).get('payment') === 'cancelled') {
      setError('Paiement annulé. Votre panier est toujours disponible — vous pouvez réessayer ou choisir le paiement à la livraison.');
      setStep(3);
    }
  }, [location.search]);

  useEffect(() => {
    if (loading || !data?.cart?.items?.length || data.cart.items.some((item) => item.needs_variant)) return undefined;

    const frame = window.requestAnimationFrame(() => {
      document.querySelector('[data-checkout-action]')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [step, loading, data]);

  const selectedDelivery = useMemo(
    () => data?.deliveries.find((delivery) => String(delivery.id) === deliveryId),
    [data?.deliveries, deliveryId],
  );
  const subtotal = Number(data?.cart.subtotal || 0);
  const deliveryFee = Number(selectedDelivery?.fee || 0);
  const discount = Number(coupon?.discount || 0);
  const total = Math.max(0, subtotal + deliveryFee - discount);
  const hasMissingVariant = Boolean(data?.cart.items.some((item) => item.needs_variant));

  const setField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
    if (field === 'delivery_region' || field === 'delivery_city') {
      const region = field === 'delivery_region' ? value : form.delivery_region;
      const city = field === 'delivery_city' ? value : form.delivery_city;
      const match = matchDelivery(city, region, data?.deliveries || []);
      if (match) setDeliveryId(String(match.id));
    }
  };

  const next = () => {
    setError('');
    if (step === 1) {
      if (!form.customer_phone.trim() || (!data?.user && (!form.customer_name.trim() || !form.customer_email.trim()))) {
        setError('Merci de renseigner vos coordonnées avant de continuer.');
        return;
      }
    }
    if (step === 2) {
      if (!form.delivery_region.trim() || !form.delivery_city.trim()) {
        setAddressError('Merci de renseigner la région et la ville avant de continuer.');
        return;
      }
      if (!deliveryId) {
        setAddressError('Merci de choisir une zone de livraison avant de continuer.');
        return;
      }
      setAddressError('');
    }
    setStep((current) => Math.min(4, current + 1));
  };

  const previous = () => {
    setStep((current) => Math.max(1, current - 1));
    setError('');
  };

  const applyCoupon = async () => {
    setCouponError('');
    setCoupon(null);
    try {
      const { data: result } = await api.post('/checkout/coupon', {
        coupon_code: couponCode.trim(),
        ...(deliveryId ? { delivery_id: Number(deliveryId) } : {}),
      });
      setCoupon(result);
      setCouponCode(result.couponCode);
    } catch (requestError) {
      setCouponError(firstError(requestError));
    }
  };

  const detectLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('La géolocalisation n’est pas disponible sur cet appareil.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.latitude}&lon=${coords.longitude}&addressdetails=1&zoom=18&accept-language=fr`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('Reverse geocoding failed');
        const result = await response.json();
        const address = result.address || {};
        const region = address.state || address.region || '';
        const city = address.suburb || address.neighbourhood || address.quarter || address.city_district
          || address.city || address.town || address.village || address.county || '';
        const street = [address.house_number, address.road].filter(Boolean).join(' ');
        setForm((current) => ({
          ...current,
          ...(region ? { delivery_region: region } : {}),
          ...(city ? { delivery_city: city } : {}),
          ...(street ? { delivery_address: street } : {}),
        }));
        const match = matchDelivery(city, region, data?.deliveries || []);
        if (match) setDeliveryId(String(match.id));
        if (!region && !city) setLocationError('Adresse introuvable à partir de votre position. Renseignez-la manuellement.');
      } catch {
        setLocationError('Impossible de déterminer votre adresse. Renseignez-la manuellement.');
      } finally {
        setLocating(false);
      }
    }, () => {
      setLocationError('Localisation refusée ou indisponible. Renseignez votre adresse manuellement.');
      setLocating(false);
    }, { timeout: 10000 });
  };

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    const payload = {
      ...form,
      delivery_id: Number(deliveryId),
      payment_method: paymentMethod,
      ...(couponCode.trim() ? { coupon_code: coupon?.couponCode || couponCode.trim() } : {}),
    };
    try {
      const { data: result } = await api.post('/checkout', payload);
      window.dispatchEvent(new Event('khalil:cart-refresh'));
      if (result.redirectUrl) {
        window.location.assign(result.redirectUrl);
        return;
      }
      if (user) {
        navigate(`/mon-compte/commandes/${result.order.id}`, { replace: true });
      } else {
        navigate('/commande/confirmation', { replace: true, state: { receipt: result.order } });
      }
    } catch (requestError) {
      const message = firstError(requestError);
      setError(message);
      if (requestError.response?.data?.stock_unavailable) notify(message);
      const errors = requestError.response?.data?.errors || {};
      if (errors.customer_name || errors.customer_phone || errors.customer_email) setStep(1);
      else if (errors.delivery_region || errors.delivery_city || errors.delivery_id) setStep(2);
      else if (errors.payment_method || errors.coupon_code) setStep(3);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <StoreHeader />
      <main className="reduced-zoom-main mx-auto max-w-2xl px-6 py-16 sm:px-10">
        <h1 className="font-display text-3xl font-normal italic text-secondary-shade sm:text-4xl">Finaliser ma commande</h1>
        <div className="mt-8 flex items-center" aria-label={`Étape ${step} sur 4`}>
          {[1, 2, 3, 4].map((number) => (
            <div key={number} className="flex items-center">
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center text-xs font-semibold transition-colors ${step >= number ? 'bg-primary text-white' : 'bg-grey-tint text-grey'} ${step === number ? 'ring-2 ring-primary/20 ring-offset-2' : ''}`}>{number}</span>
              {number < 4 && <div className={`h-px w-10 transition-colors sm:w-16 ${step > number ? 'bg-primary' : 'bg-grey-tint'}`} />}
            </div>
          ))}
        </div>

        {error && (
          <div role="alert" className="mt-6 flex items-start justify-between gap-4 border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            <p>{error}</p>
            <button type="button" onClick={() => setError('')} aria-label="Fermer" className="shrink-0 text-red-700/60 transition hover:text-red-700"><i className="fa-solid fa-xmark" /></button>
          </div>
        )}

        {loading ? (
          <div className="mt-10 space-y-5"><div className="h-32 animate-pulse bg-grey-tint" /><div className="h-32 animate-pulse bg-grey-tint" /></div>
        ) : !data && error ? (
          <div className="mt-10 border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm text-red-700">{error}</p>
            <button type="button" onClick={() => loadCheckout()} className="mt-4 text-xs font-semibold text-primary underline">Réessayer</button>
          </div>
        ) : !data || !data.cart.items.length ? (
          <div className="mt-10 flex flex-col items-center justify-center border border-dashed border-secondary-shade/15 py-20 text-center">
            <i className="fa-solid fa-bag-shopping mb-4 text-2xl text-secondary-shade/20" />
            <p className="text-sm text-grey">{hasMissingVariant ? 'Choisissez les options des articles dans votre panier.' : 'Votre panier est vide.'}</p>
            <Link to="/panier" className="mt-6 bg-secondary-shade px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary">Retour au panier</Link>
          </div>
        ) : hasMissingVariant ? (
          <div role="alert" className="mt-10 border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            Choisissez une taille et une couleur pour chaque article avant de commander.
            <Link to="/panier" className="ml-1 font-semibold underline">Retour au panier</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-10">
            {step === 1 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-grey">Étape 1 — {data.user ? 'Coordonnées' : 'Informations personnelles'}</h2>
                <div className="mt-6 space-y-6">
                  {data.user ? (
                    <>
                      <p className="text-sm text-secondary-shade"><span className="block text-xs font-semibold uppercase tracking-[0.15em]">Nom complet</span>{data.user.name}</p>
                      <p className="text-sm text-secondary-shade"><span className="block text-xs font-semibold uppercase tracking-[0.15em]">Email</span>{data.user.email}</p>
                    </>
                  ) : (
                    <>
                      <Field label="Nom complet" name="customer_name" value={form.customer_name} onChange={(value) => setField('customer_name', value)} required />
                      <Field label="Email" name="customer_email" type="email" value={form.customer_email} onChange={(value) => setField('customer_email', value)} required />
                    </>
                  )}
                  <Field label="Téléphone" name="customer_phone" type="tel" value={form.customer_phone} onChange={(value) => setField('customer_phone', value)} placeholder="77 000 00 00" required />
                </div>
                <button type="button" data-checkout-action onClick={next} className="mt-10 bg-secondary-shade px-8 py-4 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary">Continuer</button>
              </section>
            )}

            {step === 2 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-grey">Étape 2 — Adresse et livraison</h2>
                <button type="button" onClick={detectLocation} disabled={locating} className="mt-4 inline-flex items-center gap-2 border border-secondary-shade/20 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-secondary-shade transition hover:border-secondary-shade disabled:opacity-50 lg:text-xs lg:tracking-[0.1em]">
                  <i className={`fa-solid ${locating ? 'fa-spinner fa-spin' : 'fa-location-crosshairs'}`} />{locating ? 'Localisation…' : 'Utiliser ma position actuelle'}
                </button>
                {locationError && <p role="alert" className="mt-2 text-xs text-red-600">{locationError}</p>}

                <div className="mt-6 space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <Field label="Région" name="delivery_region" value={form.delivery_region} onChange={(value) => setField('delivery_region', value)} required />
                    <Field label="Ville" name="delivery_city" value={form.delivery_city} onChange={(value) => setField('delivery_city', value)} required />
                  </div>
                  <Field label="Complément d’adresse (optionnel)" name="delivery_address" value={form.delivery_address} onChange={(value) => setField('delivery_address', value)} placeholder="Numéro de rue, villa, repère…" />
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">Instructions (optionnel)</span>
                    <textarea name="delivery_instructions" value={form.delivery_instructions} onChange={(event) => setField('delivery_instructions', event.target.value)} rows="2" className="w-full border-b border-secondary-shade/20 bg-transparent py-2 text-sm text-secondary-shade outline-none focus:border-primary" />
                  </label>
                </div>

                <h3 className="mt-10 text-xs font-semibold uppercase tracking-[0.2em] text-grey">Zone de livraison</h3>
                <select required value={deliveryId} onChange={(event) => { setDeliveryId(event.target.value); setAddressError(''); }} className="mt-4 w-full border-b border-secondary-shade/20 bg-transparent py-2.5 text-sm text-secondary-shade outline-none focus:border-primary">
                  <option value="" disabled>— Choisir une zone —</option>
                  {data.deliveries.map((delivery) => (
                    <option key={delivery.id} value={delivery.id}>{delivery.zone} — {delivery.estimatedDays}{Number(delivery.fee) > 0 ? ` — ${money(delivery.fee)} FCFA` : ''}</option>
                  ))}
                  {!data.deliveries.length && <option value="" disabled>Aucune zone de livraison configurée pour le moment.</option>}
                </select>
                <div className="mt-4 flex items-center justify-between border border-secondary-shade/10 bg-grey-tint px-5 py-4">
                  <span className="text-sm font-medium uppercase tracking-[0.08em] text-secondary-shade">Frais de livraison</span>
                  <span className="text-sm font-semibold text-secondary-shade">{deliveryFee > 0 ? `${money(deliveryFee)} FCFA` : 'À discuter sur WhatsApp'}</span>
                </div>
                {addressError && <p role="alert" className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{addressError}</p>}
                <StepButtons onPrevious={previous} onNext={next} />
              </section>
            )}

            {step === 3 && (
              <section>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-grey">Étape 3</p>
                <h2 className="mt-1 font-display text-2xl font-normal italic text-secondary sm:text-3xl">Paiement</h2>
                <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {paymentOptions.map((option) => {
                    const available = data.paymentMethods[option.key];
                    return available ? (
                      <label key={option.key} className={`group relative flex cursor-pointer flex-col items-center justify-center gap-1.5 border px-4 py-5 text-center transition-all duration-200 hover:border-tertiary/60 hover:bg-grey-tint/40 ${paymentMethod === option.key ? 'border-primary bg-primary-tint' : 'border-[#E5E2DA] bg-white'}`}>
                        <input type="radio" name="payment_method" value={option.key} checked={paymentMethod === option.key} onChange={() => setPaymentMethod(option.key)} className="peer sr-only" />
                        <span className={`absolute right-3 top-3 flex h-5 w-5 items-center justify-center border text-transparent transition ${paymentMethod === option.key ? 'border-primary bg-primary text-white' : 'border-[#E5E2DA]'}`}><i className="fa-solid fa-check text-[9px]" /></span>
                        {option.image ?                         <img src={backendUrl(`/images/${option.image}`)} alt={option.label} className="h-9 w-auto max-w-[110px] shrink-0 object-contain" /> : <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-secondary text-white" title={option.label} aria-label={option.label}><i className="fa-solid fa-truck text-base" /></span>}
                      </label>
                    ) : (
                      <div key={option.key} className="relative flex cursor-not-allowed flex-col items-center justify-center gap-1.5 border border-[#E5E2DA] bg-white px-4 py-5 text-center opacity-40">
                        <img src={backendUrl(`/images/${option.image}`)} alt={option.label} className="h-9 w-auto max-w-[110px] shrink-0 object-contain grayscale" />
                        <span className="mt-1 text-[10px] uppercase tracking-[0.08em] text-grey">Bientôt disponible</span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-8">
                  <label htmlFor="coupon_code" className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-secondary">Code promo (optionnel)</label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input id="coupon_code" type="text" value={couponCode} onChange={(event) => { setCouponCode(event.target.value); setCoupon(null); setCouponError(''); }} placeholder="Entrez votre code promo" className="w-full border border-[#E5E2DA] bg-white px-4 py-3 text-sm text-secondary outline-none transition focus:border-primary sm:flex-1" />
                    <button type="button" onClick={applyCoupon} disabled={!couponCode.trim()} className="shrink-0 border border-[#E5E2DA] px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-secondary transition hover:border-secondary/40 disabled:opacity-50">{coupon ? 'Appliqué' : 'Appliquer'}</button>
                  </div>
                  {coupon && <p role="status" className="mt-2 text-xs text-primary">Code {coupon.couponCode} appliqué : −{money(coupon.discount)} FCFA</p>}
                  {couponError && <p role="alert" className="mt-2 text-xs text-red-600">{couponError}</p>}
                </div>
                <StepButtons onPrevious={previous} onNext={next} />
              </section>
            )}

            {step === 4 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-grey">Étape 4 — Récapitulatif</h2>
                <div className="mt-6 divide-y divide-secondary-shade/10 border-y border-secondary-shade/10">
                  {data.cart.items.map((item) => (
                    <div key={`${item.product_id}:${item.variant_id || 0}`} className="flex items-center justify-between gap-4 py-4">
                      <div className="flex min-w-0 items-center gap-4">
                        {item.image && <img src={item.image} alt="" className="h-14 w-12 shrink-0 object-contain" />}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-secondary-shade">{item.name}</p>
                          {item.variant_label && <p className="text-xs text-grey">{item.variant_label}</p>}
                          <p className="text-xs text-grey">Qté : {item.quantity}</p>
                        </div>
                      </div>
                      <p className="shrink-0 text-sm font-medium text-secondary-shade">{money(item.subtotal)} FCFA</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 space-y-1.5 text-sm text-grey">
                  <div className="flex justify-between"><span>Sous-total</span><span>{money(subtotal)} FCFA</span></div>
                  <div className="flex justify-between"><span>Livraison</span><span>{deliveryFee > 0 ? `${money(deliveryFee)} FCFA` : 'À discuter sur WhatsApp'}</span></div>
                  {discount > 0 && <div className="flex justify-between text-primary"><span>Réduction</span><span>−{money(discount)} FCFA</span></div>}
                </div>
                <div className="mt-3 flex justify-between border-t border-secondary-shade/10 pt-3">
                  <span className="text-sm font-medium uppercase tracking-[0.1em] text-secondary-shade">Total</span>
                  <span className="font-display text-xl italic text-secondary-shade">{money(total)} FCFA{deliveryFee === 0 ? ' + livraison' : ''}</span>
                </div>
                {paymentMethod === 'cod'
                  ? <p className="mt-4 text-xs text-grey">Paiement à la livraison. Vous recevrez un appel de confirmation avant l’expédition.</p>
                  : <p className="mt-4 text-xs text-grey">Vous serez redirigé vers la page de paiement sécurisée. La commande ne sera confirmée qu’une fois le paiement reçu.</p>}
                {deliveryFee === 0 && <p className="mt-2 text-xs text-primary"><i className="fa-brands fa-whatsapp mr-1" />Nous vous contacterons sur WhatsApp pour confirmer le tarif et le délai de livraison.</p>}
                <div className="mt-10 flex gap-4">
                  <button type="button" onClick={previous} className="px-8 py-4 text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade transition hover:text-primary">Retour</button>
                  <button type="submit" data-checkout-action disabled={submitting} className="bg-primary px-8 py-4 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary-shade disabled:opacity-50">
                    {submitting ? 'Traitement…' : paymentMethod === 'cod' ? 'Confirmer la commande' : `Payer ${money(total)} FCFA`}
                  </button>
                </div>
              </section>
            )}
          </form>
        )}
      </main>
      <StoreFooter />
      <StoreAssistant />
    </>
  );
}

function Field({ label, name, value, onChange, type = 'text', placeholder, required = false }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">{label}</span>
      <input type={type} name={name} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} className="w-full border-b border-secondary-shade/20 bg-transparent py-2 text-sm text-secondary-shade outline-none focus:border-primary" />
    </label>
  );
}

function StepButtons({ onPrevious, onNext }) {
  return (
    <div className="mt-10 flex gap-4">
      <button type="button" onClick={onPrevious} className="px-8 py-4 text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade transition hover:text-primary">Retour</button>
      <button type="button" data-checkout-action onClick={onNext} className="bg-secondary-shade px-8 py-4 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary">Continuer</button>
    </div>
  );
}

function matchDelivery(city, region, deliveries) {
  const haystack = `${city} ${region}`.toLocaleLowerCase();
  return deliveries.find((delivery) => delivery.zone !== 'Dakar' && haystack.includes(delivery.zone.toLocaleLowerCase()))
    || deliveries.find((delivery) => haystack.includes(delivery.zone.toLocaleLowerCase()));
}
