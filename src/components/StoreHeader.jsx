import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { backendUrl } from '../api.js';
import { DEFAULT_NAVIGATION } from '../data/navigation.js';
import AuthModal from './AuthModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useFavorites } from '../context/FavoritesContext.jsx';

const money = (value) => new Intl.NumberFormat('fr-FR').format(Number(value || 0));

export default function StoreHeader({ navigation = [] }) {
  const [scrolled, setScrolled] = useState(false);
  const [openCategory, setOpenCategory] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { cart, setOpen: setCartOpen } = useCart();
  const { favorites, remove } = useFavorites();
  const navCategories = navigation.length ? navigation : DEFAULT_NAVIGATION;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('login') === '1') setAuthOpen(true);
  }, []);

  useEffect(() => {
    const openAuth = () => setAuthOpen(true);
    window.addEventListener('khalil:open-auth', openAuth);
    return () => window.removeEventListener('khalil:open-auth', openAuth);
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const { data } = await api.get('/search/suggestions', { params: { q: query } });
        if (active) setSuggestions(data.products);
      } catch {
        if (active) setSuggestions([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const searchHref = `/recherche?q=${encodeURIComponent(query)}`;

  return (
    <header className={`sticky top-0 ${favoritesOpen ? 'z-[100]' : 'z-50'} bg-white`}>
      <div className="border-b border-secondary-shade/10 px-4 py-1.5 text-center text-[9px] font-medium uppercase tracking-[0.08em] text-grey sm:text-[11px] sm:tracking-[0.2em]">
        Livraison partout au Sénégal — Décoration, faux plafonds &amp; quincaillerie
      </div>
      <div onMouseLeave={() => setOpenCategory(null)} className={`relative border-b bg-white transition-[height] duration-300 ${scrolled ? 'h-20 border-secondary-shade/10 shadow-[0_1px_0_0_rgba(33,55,55,0.06)]' : 'h-24 border-transparent'}`}>
        <div className="mx-auto grid h-full max-w-[1440px] grid-cols-[auto_1fr_auto] items-center gap-4 px-6 sm:px-10 xl:flex xl:gap-10">
          <button type="button" onClick={() => setMobileOpen(true)} className="text-secondary-shade transition hover:text-primary xl:hidden" aria-label="Menu">
            <i className="fa-solid fa-bars text-[19px]" />
          </button>
          <Link to="/" className="col-start-2 shrink-0 justify-self-center xl:justify-self-auto">
            <img src="/images/logo_khalil_deco_full.png" alt="Khalil Déco" className="h-14 w-auto sm:h-16" />
          </Link>

          <nav className="hidden h-full flex-1 items-center justify-center gap-5 xl:flex 2xl:gap-8">
            {navCategories.map((category) => (
              <div key={category.id} onMouseEnter={() => setOpenCategory(category.id)} className="relative flex h-full items-center">
                <Link to={`/${category.slug}`} className={`whitespace-nowrap text-[13px] font-medium uppercase tracking-[0.12em] transition hover:text-primary ${openCategory === category.id ? 'text-primary' : 'text-secondary-shade'}`}>
                  {category.name}
                </Link>
                {category.children?.length > 0 && openCategory === category.id && (
                  <div className="absolute left-0 top-full z-30 w-max max-w-md border border-secondary-shade/10 bg-white shadow-[0_24px_40px_-24px_rgba(33,55,55,0.18)]">
                    <div className="grid grid-cols-[1fr_auto] gap-5 px-5 py-5">
                      <div className="columns-2 gap-x-5">
                        {category.children.map((child) => <Link key={child.id} to={`/${child.slug}`} className="block break-inside-avoid py-1.5 text-[13px] text-grey transition hover:text-primary">{child.name}</Link>)}
                      </div>
                      <div className="w-32 shrink-0 border-l border-secondary-shade/10 pl-5">
                        <p className="font-display text-xl italic text-secondary-shade">{category.name}</p>
                        <Link to={`/${category.slug}`} className="group mt-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade transition hover:text-primary">Voir tout <i className="fa-solid fa-arrow-right text-[10px] transition group-hover:translate-x-1" /></Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
            <Link to="/recherche?promotions=1" className="text-[13px] font-semibold uppercase tracking-[0.12em] text-primary transition hover:text-primary-shade">Promo</Link>
          </nav>

          <div onMouseEnter={() => setOpenCategory(null)} className="ml-auto flex shrink-0 items-center gap-6">
            <button type="button" onClick={() => setSearchOpen((value) => !value)} className="text-secondary-shade transition hover:text-primary" aria-label="Rechercher">
              <i className={`fa-solid fa-fw text-[17px] ${searchOpen ? 'fa-xmark' : 'fa-magnifying-glass'}`} />
            </button>
            {!user ? (
              <>
                <button type="button" onClick={() => setAuthOpen(true)} className="hidden items-center gap-2 text-secondary-shade transition hover:text-primary xl:inline-flex" aria-label="Se connecter">
                  <i className="fa-regular fa-user text-[17px]" /><span className="text-[13px] font-medium">Se connecter</span>
                </button>
                <button type="button" onClick={() => setAuthOpen(true)} className="text-secondary-shade transition hover:text-primary xl:hidden" aria-label="Se connecter"><i className="fa-regular fa-user text-[17px]" /></button>
              </>
            ) : (
              <div className="relative hidden xl:block" onMouseEnter={() => setAccountOpen(true)} onMouseLeave={() => setAccountOpen(false)}>
                <button type="button" onClick={() => setAccountOpen((value) => !value)} className="flex items-center gap-1.5 text-secondary-shade transition hover:text-primary" aria-label="Compte">
                  <i className="fa-solid fa-user text-[17px]" /><i className={`fa-solid fa-chevron-down text-[9px] transition-transform ${accountOpen ? 'rotate-180' : ''}`} />
                </button>
                {accountOpen && (
                  <div className="absolute right-0 top-full z-30 pt-4">
                    <div className="w-52 border border-secondary-shade/10 bg-white py-3 shadow-[0_24px_40px_-24px_rgba(33,55,55,0.18)]">
                      <p className="px-5 pb-2 text-xs text-grey">Connecté en tant que</p>
                      <p className="px-5 pb-3 text-sm font-medium text-secondary-shade">{user.name}</p>
                      <Link to="/mon-compte" className="block border-t border-secondary-shade/10 px-5 py-2.5 text-sm text-secondary-shade transition hover:text-primary">Mon profil</Link>
                      {user.isStaff ? <a href={backendUrl('/admin')} className="block px-5 py-2.5 text-sm text-secondary-shade transition hover:text-primary">Back-office</a> : <>
                        <Link to="/mon-compte/commandes" className="block px-5 py-2.5 text-sm text-secondary-shade transition hover:text-primary">Mes commandes</Link>
                        <Link to="/mon-compte/retours" className="block px-5 py-2.5 text-sm text-secondary-shade transition hover:text-primary">Mes retours</Link>
                      </>}
                      <button type="button" onClick={() => logout()} className="block w-full border-t border-secondary-shade/10 px-5 py-2.5 text-left text-sm text-secondary-shade transition hover:text-primary">Se déconnecter</button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {!user?.isStaff && <>
              <button type="button" onClick={() => setFavoritesOpen(true)} className="relative text-secondary-shade transition hover:text-primary" aria-label="Favoris">
                <i className="fa-regular fa-heart text-[17px]" />
                {favorites.length > 0 && <span className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-white">{favorites.length}</span>}
              </button>
              <button type="button" onClick={() => setCartOpen(true)} className="relative text-secondary-shade transition hover:text-primary" aria-label="Panier">
                <i className="fa-solid fa-bag-shopping text-[17px]" />
                {cart.count > 0 && <span className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-white">{cart.count}</span>}
              </button>
            </>}
            {user?.isStaff && <a href={backendUrl('/admin')} className="text-secondary-shade transition hover:text-primary" aria-label="Back-office"><i className="fa-solid fa-gauge text-[17px]" /></a>}
          </div>
        </div>

        {searchOpen && (
          <div className="absolute inset-x-0 top-full z-40 border-y border-secondary-shade/10 bg-white">
            <div className="mx-auto max-w-[1440px] px-6 py-6 sm:px-10">
              <form action="/recherche" method="GET" onSubmit={(event) => { event.preventDefault(); navigate(searchHref); }}>
                <input type="search" name="q" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher une robe, un sac, un vase…" autoFocus autoComplete="off" className="w-full border-b border-secondary-shade/20 bg-transparent pb-3 font-display text-2xl italic text-secondary-shade outline-none placeholder:text-secondary-shade/30 focus:border-primary" />
              </form>
              {query.trim().length >= 2 && (
                <div className="mt-6">
                  {suggestions.length > 0 ? (
                    <div className="grid grid-cols-3 gap-5 sm:grid-cols-4 md:grid-cols-6">
                      {suggestions.map((product) => (
                        <Link key={product.id} to={`/produit/${product.slug}`} className="group block">
                          <div className="aspect-square overflow-hidden bg-grey-tint"><img src={product.image} alt={product.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" /></div>
                          <p className="mt-2 truncate text-xs text-secondary-shade group-hover:text-primary">{product.name}</p>
                          <p className="text-xs font-medium text-primary">{money(product.price)} FCFA</p>
                        </Link>
                      ))}
                    </div>
                  ) : !loading && <p className="text-sm text-grey">Aucun résultat pour « {query} ».</p>}
                  {loading && <p className="text-sm text-grey">Recherche…</p>}
                  <Link to={searchHref} className="group mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade transition hover:text-primary">Voir tous les résultats <i className="fa-solid fa-arrow-right text-[10px] transition group-hover:translate-x-1" /></Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-[65] xl:hidden">
          <button type="button" onClick={() => setMobileOpen(false)} aria-label="Fermer le menu" className="absolute inset-0 bg-secondary-shade/30" />
          <div className="absolute left-0 top-0 flex h-full w-full max-w-xs flex-col overflow-y-auto bg-white">
            <div className="flex items-center justify-between border-b border-secondary-shade/10 px-6 py-5">
              <img src="/images/logo_khalil_deco_full.png" alt="Khalil Déco" className="h-14 w-auto" />
              <button type="button" onClick={() => setMobileOpen(false)} className="text-secondary-shade transition hover:text-primary" aria-label="Fermer"><i className="fa-solid fa-xmark text-lg" /></button>
            </div>
            <nav className="flex-1 px-2 py-3">
              {navCategories.map((category) => (
                <MobileCategory key={category.id} category={category} onNavigate={() => setMobileOpen(false)} />
              ))}
              <Link to="/recherche?promotions=1" onClick={() => setMobileOpen(false)} className="block border-b border-secondary-shade/10 px-4 py-3.5 text-sm font-semibold uppercase tracking-[0.1em] text-primary">Promo</Link>
            </nav>
            <div className="border-t border-secondary-shade/10 px-4 py-5">
              {!user ? <button type="button" onClick={() => { setMobileOpen(false); setAuthOpen(true); }} className="flex w-full items-center justify-center gap-2 bg-secondary-shade px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary"><i className="fa-regular fa-user" />Se connecter</button> : <>
                <p className="px-2 pb-3 text-xs text-grey">Connecté en tant que <span className="font-medium text-secondary-shade">{user.name}</span></p>
                <Link to="/mon-compte" onClick={() => setMobileOpen(false)} className="block px-2 py-2.5 text-sm text-secondary-shade transition hover:text-primary"><i className="fa-solid fa-user mr-2 w-4 text-center" />Mon profil</Link>
                {!user.isStaff && <>
                  <Link to="/mon-compte/commandes" onClick={() => setMobileOpen(false)} className="block px-2 py-2.5 text-sm text-secondary-shade transition hover:text-primary"><i className="fa-solid fa-box mr-2 w-4 text-center" />Mes commandes</Link>
                  <Link to="/mon-compte/retours" onClick={() => setMobileOpen(false)} className="block px-2 py-2.5 text-sm text-secondary-shade transition hover:text-primary"><i className="fa-solid fa-rotate-left mr-2 w-4 text-center" />Mes retours</Link>
                </>}
                {user.isStaff && <a href={backendUrl('/admin')} onClick={() => setMobileOpen(false)} className="block px-2 py-2.5 text-sm text-secondary-shade transition hover:text-primary"><i className="fa-solid fa-gauge mr-2 w-4 text-center" />Back-office</a>}
                <button type="button" onClick={() => logout()} className="mt-2 block w-full border-t border-secondary-shade/10 px-2 pt-3 text-left text-sm text-secondary-shade transition hover:text-primary"><i className="fa-solid fa-arrow-right-from-bracket mr-2 w-4 text-center" />Se déconnecter</button>
              </>}
            </div>
          </div>
        </div>
      )}
      <div
        aria-hidden={!favoritesOpen}
        inert={!favoritesOpen}
        className={`fixed inset-0 z-[60] transition-opacity ease-out ${favoritesOpen ? 'duration-300 opacity-100' : 'pointer-events-none duration-200 opacity-0'}`}
      >
        <button type="button" onClick={() => setFavoritesOpen(false)} aria-label="Fermer les favoris" className={`absolute inset-0 bg-secondary-shade/30 transition-opacity ease-out ${favoritesOpen ? 'duration-300 opacity-100' : 'duration-200 opacity-0'}`} />
        <aside className={`absolute inset-y-[5%] right-0 flex w-[90%] max-w-md flex-col overflow-hidden bg-white shadow-2xl transition-transform ease-out lg:inset-y-0 lg:w-full ${favoritesOpen ? 'duration-300 translate-x-0' : 'duration-250 translate-x-full'}`}>
          <div className="flex items-center justify-between border-b border-secondary-shade/10 px-5 py-5 sm:px-8 sm:py-6">
            <h2 className="font-display text-xl italic text-secondary-shade sm:text-2xl">Mes favoris</h2>
            <button type="button" onClick={() => setFavoritesOpen(false)} className="text-secondary-shade transition hover:text-primary" aria-label="Fermer"><i className="fa-solid fa-xmark text-lg" /></button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 sm:px-8">
            {favorites.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-24 text-center">
                <i className="fa-regular fa-heart mb-4 text-2xl text-secondary-shade/20" />
                <p className="text-sm text-grey">Aucun favori pour le moment.</p>
              </div>
            ) : favorites.map((item) => (
              <div key={item.id} className="flex items-center gap-3 border-b border-secondary-shade/10 py-4 sm:gap-4 sm:py-5">
                <a href={item.url} className="h-20 w-16 shrink-0 overflow-hidden bg-grey-tint sm:h-24 sm:w-20"><img src={item.image} alt={item.name} className="h-full w-full object-cover" /></a>
                <div className="min-w-0 flex-1">
                  <a href={item.url} className="text-xs font-medium text-secondary-shade hover:text-primary sm:text-sm">{item.name}</a>
                  <p className="mt-1 whitespace-nowrap text-[11px] text-grey sm:text-xs">{money(item.price)} FCFA</p>
                </div>
                <button type="button" onClick={() => remove(item.id)} className="shrink-0 text-secondary-shade/40 transition hover:text-primary" aria-label="Retirer des favoris"><i className="fa-solid fa-xmark" /></button>
              </div>
            ))}
          </div>
        </aside>
      </div>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </header>
  );
}

function MobileCategory({ category, onNavigate }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="border-b border-secondary-shade/10">
      <div className="flex items-center justify-between">
        <Link to={`/${category.slug}`} onClick={onNavigate} className="block flex-1 px-4 py-3.5 text-sm font-medium uppercase tracking-[0.1em] text-secondary-shade transition hover:text-primary">{category.name}</Link>
        {category.children?.length > 0 && <button type="button" onClick={() => setExpanded((value) => !value)} className="px-4 py-3.5 text-secondary-shade" aria-label={`Sous-catégories ${category.name}`}><i className={`fa-solid fa-chevron-down text-[11px] transition-transform ${expanded ? 'rotate-180' : ''}`} /></button>}
      </div>
      {expanded && category.children?.length > 0 && (
        <div className="bg-grey-tint/50 pb-2">
          {category.children.map((child) => <Link key={child.id} to={`/${child.slug}`} onClick={onNavigate} className="block px-8 py-2.5 text-sm text-grey transition hover:text-primary">{child.name}</Link>)}
        </div>
      )}
    </div>
  );
}
