import { useEffect } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { backendUrl } from './api.js';
import EmailVerifiedModal from './components/EmailVerifiedModal.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import HomePage from './pages/HomePage.jsx';
import ProductPage from './pages/ProductPage.jsx';
import SearchPage from './pages/SearchPage.jsx';
import CartPage from './pages/CartPage.jsx';
import AccountPage from './pages/AccountPage.jsx';
import ReturnsPage from './pages/ReturnsPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import OrderDetailPage from './pages/OrderDetailPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import CheckoutConfirmationPage from './pages/CheckoutConfirmationPage.jsx';
import CheckoutAttemptPage from './pages/CheckoutAttemptPage.jsx';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage.jsx';
import TermsOfUsePage from './pages/TermsOfUsePage.jsx';

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const emailVerified = params.get('email_verified') === '1';

  useEffect(() => {
    if (location.pathname === '/commande' || location.pathname.startsWith('/commande/')) return;

    window.scrollTo(0, 0);
  }, [location.pathname]);

  const closeEmailVerifiedModal = () => {
    params.delete('email_verified');
    navigate({
      pathname: location.pathname,
      search: params.toString() ? `?${params}` : '',
      hash: location.hash,
    }, { replace: true });
  };

  const openLogin = () => {
    closeEmailVerifiedModal();
    window.dispatchEvent(new Event('khalil:open-auth'));
  };

  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/recherche" element={<SearchPage />} />
        <Route path="/panier" element={<CartPage />} />
        <Route path="/commande" element={<CheckoutPage />} />
        <Route path="/commande/confirmation" element={<CheckoutConfirmationPage />} />
        <Route path="/commande/tentative/:reference" element={<CheckoutAttemptPage />} />
        <Route path="/confidentialite" element={<PrivacyPolicyPage />} />
        <Route path="/conditions-utilisation" element={<TermsOfUsePage />} />
        <Route path="/mon-compte" element={<AccountPage />} />
        <Route path="/mon-compte/retours" element={<ReturnsPage />} />
        <Route path="/mon-compte/commandes" element={<OrdersPage />} />
        <Route path="/mon-compte/commandes/:orderId" element={<OrderDetailPage />} />
        <Route path="/produit/:slug" element={<ProductPage />} />
        <Route path="/:slug" element={<CatalogPage />} />
        <Route path="*" element={<LegacyPageRedirect />} />
      </Routes>
      {emailVerified && <EmailVerifiedModal onClose={closeEmailVerifiedModal} onLogin={openLogin} />}
    </>
  );
}

function LegacyPageRedirect() {
  const location = useLocation();

  useEffect(() => {
    window.location.replace(backendUrl(`${location.pathname}${location.search}${location.hash}`));
  }, [location.hash, location.pathname, location.search]);

  return <p className="p-6 text-center text-sm text-grey">Ouverture de la page…</p>;
}
