import { Link, useLocation } from 'react-router-dom';
import StoreAssistant from '../components/StoreAssistant.jsx';
import StoreFooter from '../components/StoreFooter.jsx';
import StoreHeader from '../components/StoreHeader.jsx';

const money = (value) => new Intl.NumberFormat('fr-FR').format(Number(value || 0));

export default function CheckoutConfirmationPage() {
  const { state } = useLocation();
  const order = state?.receipt;
  const awaitingPayment = order?.status === 'En attente de paiement';

  return (
    <>
      <StoreHeader />
      <main className="mx-auto max-w-2xl px-6 py-20 sm:px-10">
        <div className="text-center">
          <i className={`fa-solid ${awaitingPayment ? 'fa-hourglass-half text-tertiary-shade' : 'fa-circle-check text-primary'} text-3xl`} />
          <h1 className="mt-6 font-display text-3xl font-normal italic text-secondary-shade sm:text-4xl">
            {order ? (awaitingPayment ? `Presque terminé, ${order.customerName}.` : `Merci ${order.customerName} !`) : 'Votre commande a bien été enregistrée.'}
          </h1>
          <p className="mt-3 text-sm text-grey">
            {order
              ? <>Votre commande <span className="font-medium text-secondary-shade">{order.orderNumber}</span> {awaitingPayment ? 'a été enregistrée — il reste à finaliser le paiement.' : 'a bien été reçue.'}</>
              : 'Un récapitulatif vous sera envoyé par email.'}
          </p>
        </div>

        {order ? (
          <>
            <section className="mt-12 border border-secondary-shade/10 p-8">
              <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-grey">Récapitulatif</h2>
              <div className="mt-4 divide-y divide-secondary-shade/10">
                {order.items.map((item, index) => (
                  <div key={`${item.productName}-${index}`} className="flex items-center justify-between gap-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-secondary-shade">{item.productName}</p>
                      {item.variantLabel && <p className="text-xs text-grey">{item.variantLabel}</p>}
                      <p className="text-xs text-grey">Qté : {item.quantity}</p>
                    </div>
                    <p className="text-sm font-medium text-secondary-shade">{money(item.subtotal)} FCFA</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-1.5 border-t border-secondary-shade/10 pt-4 text-sm text-grey">
                <div className="flex justify-between"><span>Sous-total</span><span>{money(order.subtotal)} FCFA</span></div>
                <div className="flex justify-between"><span>Livraison{order.deliveryZone ? ` (${order.deliveryZone})` : ''}</span><span>{money(order.deliveryFee)} FCFA</span></div>
                {Number(order.discount) > 0 && <div className="flex justify-between text-primary"><span>Réduction</span><span>−{money(order.discount)} FCFA</span></div>}
              </div>
              <div className="mt-3 flex justify-between border-t border-secondary-shade/10 pt-3">
                <span className="text-sm font-medium uppercase tracking-[0.1em] text-secondary-shade">Total</span>
                <span className="font-display text-xl italic text-secondary-shade">{money(order.total)} FCFA</span>
              </div>
            </section>

            <div className="mt-6 border border-secondary-shade/10 p-6 text-sm text-grey">
              <p><span className="font-medium text-secondary-shade">Livraison à :</span> {order.deliveryAddress}, {order.deliveryQuartier} {order.deliveryCity}, {order.deliveryRegion}</p>
              <p><span className="font-medium text-secondary-shade">Moyen de paiement :</span> {order.paymentMethod}</p>
              <p className="mt-2"><span className="font-medium text-secondary-shade">Paiement :</span> {order.paymentStatus === 'paid' ? 'Payé' : 'En attente'}</p>
            </div>
          </>
        ) : (
          <p className="mt-8 border border-secondary-shade/10 p-6 text-center text-sm text-grey">
            Vous pourrez consulter le suivi de vos commandes depuis votre compte si vous êtes connecté.
          </p>
        )}

        <div className="mt-10 flex flex-wrap items-center justify-center gap-6">
          <Link to="/" className="inline-block bg-secondary-shade px-8 py-4 text-xs font-semibold uppercase tracking-[0.15em] text-white transition hover:bg-primary">Retour à la boutique</Link>
          {order?.invoiceUrl && <a href={order.invoiceUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold uppercase tracking-[0.15em] text-secondary-shade transition hover:text-primary"><i className="fa-solid fa-file-invoice mr-1.5" />Télécharger la facture</a>}
        </div>
      </main>
      <StoreFooter />
      <StoreAssistant />
    </>
  );
}
