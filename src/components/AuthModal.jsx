import { useEffect, useRef, useState } from 'react';
import api, { backendUrl } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthModal({ onClose }) {
  const { login, loginWithToken } = useAuth();
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const googlePopup = useRef(null);
  const googlePopupPoll = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const handleGoogleMessage = (event) => {
      if (
        event.source !== googlePopup.current
        || event.origin !== new URL(backendUrl()).origin
        || event.data?.khalilGoogleAuth !== true
      ) return;

      window.clearInterval(googlePopupPoll.current);
      googlePopupPoll.current = null;
      googlePopup.current = null;
      setGoogleLoading(false);

      if (!event.data.success) {
        setError(event.data.message || 'La connexion avec Google a échoué. Réessayez.');
        return;
      }

      if (typeof event.data.token !== 'string' || !event.data.user) {
        setError('La connexion avec Google n’a pas pu être finalisée. Réessayez.');
        return;
      }

      loginWithToken({ token: event.data.token, user: event.data.user });
      if (event.data.user.isStaff && event.data.redirect) {
        window.location.assign(event.data.redirect);
      } else {
        onCloseRef.current();
      }
    };

    window.addEventListener('message', handleGoogleMessage);
    return () => {
      window.removeEventListener('message', handleGoogleMessage);
      window.clearInterval(googlePopupPoll.current);
      if (googlePopup.current && !googlePopup.current.closed) googlePopup.current.close();
    };
  }, [loginWithToken]);

  const openGoogleAuth = () => {
    setError('');
    const popup = window.open(
      backendUrl('/auth/google?frontend=1'),
      'khalil-google-auth',
      'popup,width=480,height=640',
    );

    if (!popup) {
      setError('Autorisez les fenêtres pop-up pour continuer avec Google.');
      return;
    }

    googlePopup.current = popup;
    setGoogleLoading(true);
    googlePopupPoll.current = window.setInterval(() => {
      if (popup.closed) {
        window.clearInterval(googlePopupPoll.current);
        googlePopupPoll.current = null;
        setGoogleLoading(false);
      }
    }, 400);
  };

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setLoading(true);
    setError('');
    setSuccess('');
    setUnverifiedEmail('');

    try {
      if (mode === 'login') {
        await login({ email: form.get('email'), password: form.get('password') });
        onClose();
        return;
      }

      const { data } = await api.post('/auth/register', {
        name: form.get('name'),
        email: form.get('email'),
        password: form.get('password'),
        password_confirmation: form.get('password_confirmation'),
      });
      setSuccess(data.message);
    } catch (requestError) {
      const response = requestError.response?.data;
      setError(
        Object.values(response?.errors ?? {})[0]?.[0]
          || response?.message
          || 'Une erreur est survenue. Réessayez.',
      );
      if (response?.unverified_email) setUnverifiedEmail(response.unverified_email);
    } finally {
      setLoading(false);
    }
  };

  const resendVerification = async () => {
    setResending(true);
    setError('');
    try {
      const { data } = await api.post('/auth/verification/resend', { email: unverifiedEmail });
      setSuccess(data.message);
      setUnverifiedEmail('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Une erreur est survenue. Réessayez.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-6">
      <button type="button" onClick={onClose} aria-label="Fermer la fenêtre de connexion" className="absolute inset-0 bg-secondary-shade/40" />
      <section role="dialog" aria-modal="true" aria-labelledby="auth-title" className="relative max-h-[90vh] w-full max-w-md overflow-y-auto bg-white px-7 py-9 sm:px-10 sm:py-10">
        <button type="button" onClick={onClose} className="absolute right-6 top-6 text-secondary-shade transition hover:text-primary" aria-label="Fermer"><i className="fa-solid fa-xmark" /></button>
        <h2 id="auth-title" className="font-display text-2xl italic text-secondary-shade sm:text-3xl">{mode === 'login' ? 'Connexion' : 'Créer un compte'}</h2>
        <p className="mt-2 text-sm text-grey">{mode === 'login' ? 'Accédez à votre compte Khalil Déco.' : 'Rejoignez Khalil Déco.'}</p>

        {mode === 'login' && (
          <>
            <button type="button" onClick={openGoogleAuth} disabled={googleLoading} className="mt-8 flex w-full items-center justify-center gap-3 border border-secondary-shade/20 py-3.5 text-xs font-semibold uppercase tracking-[0.1em] text-secondary-shade transition hover:border-secondary-shade disabled:opacity-50">
              <i className="fa-brands fa-google" />{googleLoading ? 'Connexion avec Google…' : 'Continuer avec Google'}
            </button>
            <div className="my-6 flex items-center gap-4"><div className="h-px flex-1 bg-secondary-shade/10" /><span className="text-[10px] uppercase tracking-[0.15em] text-grey">ou</span><div className="h-px flex-1 bg-secondary-shade/10" /></div>
          </>
        )}

        {success && (
          <div role="status" className="mt-6 border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-700">
            {mode === 'register' && <i className="fa-solid fa-envelope-circle-check mr-2" />}{success}
          </div>
        )}

        {mode === 'login' || !success ? (
          <form onSubmit={submit} className="space-y-5">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">Nom complet</label>
                <input id="auth-name" name="name" type="text" required className="w-full border-b border-secondary-shade/20 bg-transparent py-2 text-sm text-secondary-shade outline-none focus:border-primary" />
              </div>
            )}
            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">Email</label>
              <input id="auth-email" name="email" type="email" required autoComplete="email" className="w-full border-b border-secondary-shade/20 bg-transparent py-2 text-sm text-secondary-shade outline-none focus:border-primary" />
            </div>
            <div className={mode === 'register' ? 'grid grid-cols-2 gap-4' : ''}>
              <div>
                <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">Mot de passe</label>
                <input id="auth-password" name="password" type="password" required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className="w-full border-b border-secondary-shade/20 bg-transparent py-2 text-sm text-secondary-shade outline-none focus:border-primary" />
              </div>
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-password-confirmation" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade">Confirmer</label>
                  <input id="auth-password-confirmation" name="password_confirmation" type="password" required autoComplete="new-password" className="w-full border-b border-secondary-shade/20 bg-transparent py-2 text-sm text-secondary-shade outline-none focus:border-primary" />
                </div>
              )}
            </div>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            {unverifiedEmail && (
              <button type="button" onClick={resendVerification} disabled={resending} className="text-xs font-semibold text-primary hover:underline disabled:opacity-50">
                {resending ? 'Envoi…' : "Renvoyer l'email de vérification"}
              </button>
            )}
            <button type="submit" disabled={loading} className="w-full bg-primary px-6 py-4 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary-shade disabled:opacity-50">
              {loading ? (mode === 'login' ? 'Connexion…' : 'Création…') : (mode === 'login' ? 'Se connecter' : 'Créer mon compte')}
            </button>
          </form>
        ) : null}

        <p className="mt-6 text-center text-xs text-grey">
          {mode === 'login' ? 'Pas encore de compte ?' : 'Déjà un compte ?'}{' '}
          <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setSuccess(''); }} className="font-semibold text-secondary-shade hover:text-primary">
            {mode === 'login' ? 'Créer un compte' : 'Se connecter'}
          </button>
        </p>
      </section>
    </div>
  );
}
