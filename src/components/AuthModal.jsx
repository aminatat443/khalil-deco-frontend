import { useEffect, useRef, useState } from 'react';
import api, { backendUrl } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthModal({ open = false, onClose }) {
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
    if (open) {
      setMode('login');
      setError('');
      setSuccess('');
      setUnverifiedEmail('');
    }
  }, [open]);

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
      if (event.data.user.isStaff) {
        window.location.assign(event.data.redirect || backendUrl('/admin'));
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
        const result = await login({ email: form.get('email'), password: form.get('password') });
        if (result.user?.isStaff) {
          window.location.assign(backendUrl('/admin'));
          return;
        }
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
    <div
      aria-hidden={!open}
      inert={!open}
      className={`fixed inset-0 z-[70] flex items-center justify-center p-6 transition-opacity ease-out ${open ? 'opacity-100 duration-250' : 'pointer-events-none opacity-0 duration-150'}`}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer la fenêtre de connexion"
        className={`absolute inset-0 bg-secondary-shade/40 transition-opacity ease-out ${open ? 'opacity-100 duration-250' : 'opacity-0 duration-150'}`}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        className={`relative max-h-[90vh] w-full max-w-md overflow-y-auto bg-white px-7 py-9 transition-[opacity,transform] ease-out sm:px-10 sm:py-10 ${open ? 'scale-100 opacity-100 duration-250' : 'scale-95 opacity-0 duration-150'}`}
      >
        <button type="button" onClick={onClose} className="absolute right-6 top-6 text-secondary-shade transition hover:text-primary" aria-label="Fermer"><i className="fa-solid fa-xmark" /></button>
        <h2 id="auth-title" className="font-display text-2xl italic text-secondary-shade sm:text-3xl">{mode === 'login' ? 'Connexion' : 'Créer un compte'}</h2>
        <p className="mt-2 text-sm text-grey">{mode === 'login' ? 'Accédez à votre compte Khalil Déco.' : 'Rejoignez Khalil Déco.'}</p>

        {mode === 'login' && (
          <>
            <button type="button" onClick={openGoogleAuth} disabled={googleLoading} className="mt-8 flex w-full items-center justify-center gap-3 border border-secondary-shade/20 py-3.5 text-xs font-semibold uppercase tracking-[0.1em] text-secondary-shade transition hover:border-secondary-shade disabled:opacity-50">
              {googleLoading
                ? <i className="fa-solid fa-circle-notch fa-spin text-sm" />
                : <GoogleLogo />}
              {googleLoading ? 'Connexion avec Google…' : 'Continuer avec Google'}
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

function GoogleLogo() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
      <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z" />
      <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" />
      <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" />
    </svg>
  );
}
