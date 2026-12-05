export default function EmailVerifiedModal({ onClose, onLogin }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-6">
      <button type="button" onClick={onClose} aria-label="Fermer" className="absolute inset-0 bg-secondary-shade/40" />
      <section role="dialog" aria-modal="true" aria-labelledby="email-verified-title" className="relative w-full max-w-sm bg-white px-10 py-10 text-center">
        <button type="button" onClick={onClose} className="absolute right-6 top-6 text-secondary-shade transition hover:text-primary" aria-label="Fermer">
          <i className="fa-solid fa-xmark" />
        </button>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-600">
          <i className="fa-solid fa-check" />
        </div>
        <h2 id="email-verified-title" className="mt-6 font-display text-2xl italic text-secondary-shade">Email vérifié</h2>
        <p className="mt-3 text-sm text-grey">Votre adresse email est vérifiée. Connectez-vous pour accéder à votre compte.</p>
        <button type="button" onClick={onLogin} className="mt-8 w-full bg-secondary-shade px-6 py-4 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary">
          Se connecter
        </button>
      </section>
    </div>
  );
}
