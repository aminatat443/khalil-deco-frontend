import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import { mergeNavigation } from '../data/navigation.js';

export default function StoreFooter({ navigation = [] }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState({ loading: false, error: false, message: '' });
  const navCategories = mergeNavigation(navigation);

  const subscribe = async (event) => {
    event.preventDefault();
    setStatus({ loading: true, error: false, message: '' });
    try {
      const { data } = await api.post('/newsletter/subscribe', { email });
      setStatus({ loading: false, error: false, message: data.message });
      setEmail('');
    } catch (error) {
      const message = error.response?.data?.errors?.email?.[0]
        || error.response?.data?.message
        || 'Une erreur est survenue.';
      setStatus({ loading: false, error: true, message });
    }
  };

  return (
    <footer className="border-t border-secondary-shade/10 bg-white text-secondary-shade">
      <div className="border-b border-secondary-shade/10">
        <div className="mx-auto max-w-[1440px] px-6 py-20 text-center sm:px-10">
          <p className="font-display text-2xl font-normal italic text-secondary-shade sm:text-3xl">Restez inspiré·e</p>
          <p className="mx-auto mt-3 max-w-md text-sm text-grey">Recevez nos nouveautés, promotions et inspirations déco directement dans votre boîte mail.</p>
          <form onSubmit={subscribe} className="mx-auto mt-8 max-w-sm">
            <div className="flex items-end gap-4">
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="Votre email" className="w-full border-b border-secondary-shade/25 bg-transparent py-2 text-sm text-secondary-shade outline-none placeholder:text-grey/50 focus:border-primary" />
              <button type="submit" disabled={status.loading} className="shrink-0 text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade transition hover:text-primary disabled:opacity-50">
                {status.loading ? <i className="fa-solid fa-circle-notch fa-spin" /> : "S'inscrire"}
              </button>
            </div>
            {status.message && <p role="status" className={`mt-3 text-xs ${status.error ? 'text-red-600' : 'text-primary'}`}>{status.message}</p>}
          </form>
        </div>
      </div>
      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 py-16 sm:px-10 md:grid-cols-5">
        <div>
          <img src="/images/logo_khalil_deco_full.png" alt="Khalil Déco" className="h-16 w-auto" />
          <p className="mt-4 text-sm leading-6 text-grey">Décoration, faux plafonds et quincaillerie pour tous vos projets d'aménagement.</p>
          <div className="mt-6 flex gap-5 text-secondary-shade/60">
            <a href="#" aria-label="Instagram" className="transition hover:text-primary"><i className="fa-brands fa-instagram" /></a>
            <a href="#" aria-label="Facebook" className="transition hover:text-primary"><i className="fa-brands fa-facebook" /></a>
            <a href="#" aria-label="TikTok" className="transition hover:text-primary"><i className="fa-brands fa-tiktok" /></a>
            <a href="#" aria-label="WhatsApp" className="transition hover:text-primary"><i className="fa-brands fa-whatsapp" /></a>
          </div>
        </div>
        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-grey">Boutique</h3>
          <ul className="mt-5 space-y-3 text-sm text-secondary-shade">
            {navCategories.map((category) => <li key={category.id}><Link to={`/${category.slug}`} className="transition hover:text-primary">{category.name}</Link></li>)}
          </ul>
        </div>
        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-grey">Découvrir</h3>
          <ul className="mt-5 space-y-3 text-sm text-secondary-shade">
            <li><Link to="/recherche?nouveautes=1" className="transition hover:text-primary">Nouveautés</Link></li>
            <li><Link to="/recherche?promotions=1" className="transition hover:text-primary">Promotions</Link></li>
          </ul>
        </div>
        <div className="md:col-span-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-grey">Service client</h3>
          <ul className="mt-5 space-y-3 text-sm text-secondary-shade">
            <li>Contact</li>
            <li>Livraison</li>
            <li>Retours</li>
            <li>FAQ</li>
            <li><Link to="/confidentialite" className="transition hover:text-primary">Politique de confidentialité</Link></li>
            <li><Link to="/conditions-utilisation" className="transition hover:text-primary">Conditions d’utilisation</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-secondary-shade/10">
        <div className="mx-auto max-w-[1440px] px-6 py-6 text-center text-xs text-grey sm:px-10">© {new Date().getFullYear()} Khalil Déco. Tous droits réservés.</div>
      </div>
    </footer>
  );
}
