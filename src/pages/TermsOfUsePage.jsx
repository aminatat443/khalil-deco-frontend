import { Link } from 'react-router-dom';
import StoreFooter from '../components/StoreFooter.jsx';
import StoreHeader from '../components/StoreHeader.jsx';

export default function TermsOfUsePage() {
  return (
    <>
      <StoreHeader />
      <main className="mx-auto max-w-3xl px-6 py-16 sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-grey">Informations légales</p>
        <h1 className="mt-3 font-display text-3xl font-normal italic text-secondary-shade sm:text-4xl">Conditions d’utilisation</h1>
        <div className="mt-10 space-y-8 text-sm leading-7 text-grey">
          <section>
            <h2 className="font-semibold text-secondary-shade">Accès au site et acceptation</h2>
            <p className="mt-2">Les présentes conditions encadrent l’accès et l’utilisation du site Khalil Déco, notamment la consultation du catalogue, la création d’un compte et l’utilisation des services proposés. En utilisant le site, vous acceptez ces conditions. Si vous ne les acceptez pas, veuillez ne pas utiliser les services concernés.</p>
          </section>
          <section>
            <h2 className="font-semibold text-secondary-shade">Compte utilisateur</h2>
            <p className="mt-2">Lorsque vous créez un compte, vous devez fournir des informations exactes et les maintenir à jour. Vous êtes responsable de la confidentialité de vos identifiants et des activités effectuées depuis votre compte. Contactez-nous dès que possible si vous pensez qu’une personne y a accédé sans autorisation.</p>
          </section>
          <section>
            <h2 className="font-semibold text-secondary-shade">Produits et commandes</h2>
            <p className="mt-2">Nous nous efforçons de présenter des informations et des visuels de produits exacts. Les couleurs et l’apparence peuvent toutefois varier selon l’écran utilisé. La disponibilité, les prix, les frais et les modalités applicables à une commande sont ceux indiqués sur le site au moment de l’achat. Une commande est soumise à sa confirmation par Khalil Déco et, le cas échéant, à la validation du paiement.</p>
          </section>
          <section>
            <h2 className="font-semibold text-secondary-shade">Utilisation autorisée</h2>
            <p className="mt-2">Vous vous engagez à utiliser le site conformément à la loi et à ne pas perturber son fonctionnement, accéder sans autorisation à ses systèmes, transmettre de contenu illicite ou porter atteinte aux droits d’autrui.</p>
          </section>
          <section>
            <h2 className="font-semibold text-secondary-shade">Contenus et disponibilité du service</h2>
            <p className="mt-2">Les textes, visuels, marques et autres contenus du site sont protégés par les règles applicables de propriété intellectuelle. Toute reproduction ou utilisation au-delà de la consultation normale du site nécessite l’autorisation du titulaire des droits. Nous pouvons faire évoluer ou interrompre certaines fonctionnalités pour des raisons opérationnelles ou de maintenance.</p>
          </section>
          <section>
            <h2 className="font-semibold text-secondary-shade">Données personnelles et contact</h2>
            <p className="mt-2">Le traitement des données personnelles est décrit dans notre <Link to="/confidentialite" className="font-semibold text-primary underline">politique de confidentialité</Link>. Pour toute question relative à ces conditions, contactez Khalil Déco à l’aide des coordonnées affichées sur le site.</p>
          </section>
          <p>Pour revenir à la boutique, consultez la <Link to="/" className="font-semibold text-primary underline">page d’accueil</Link>.</p>
        </div>
      </main>
      <StoreFooter />
    </>
  );
}
