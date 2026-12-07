import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useFavorites } from '../context/FavoritesContext.jsx';

const formatPrice = (value) => new Intl.NumberFormat('fr-FR').format(Number(value || 0));

export default function ProductCard({ product }) {
  const { isFavorite, toggle } = useFavorites();
  const { user } = useAuth();
  const { addProduct, pending, setOpen } = useCart();
  const discount = product.oldPrice
    ? Math.round((1 - Number(product.price) / Number(product.oldPrice)) * 100)
    : null;

  return (
    <article className="group relative min-w-0">
      <div className="relative aspect-[4/5] overflow-hidden bg-grey-tint">
        <Link to={`/produit/${product.slug}`} className="absolute inset-0">
          {product.image && (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
            />
          )}
        </Link>
        {discount > 0 && (
          <span className="pointer-events-none absolute left-3 top-3 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-primary">
            -{discount}%
          </span>
        )}
        <button
          type="button"
          onClick={() => toggle({ id: product.id, name: product.name, price: product.price, image: product.image, url: `/produit/${product.slug}` })}
          aria-label={isFavorite(product.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          className="absolute right-3 top-3 z-10 text-secondary-shade drop-shadow-[0_1px_3px_rgba(0,0,0,0.25)] transition hover:scale-110 hover:text-primary"
        >
          <i className={`${isFavorite(product.id) ? 'fa-solid text-primary' : 'fa-regular'} fa-heart text-[16px]`} />
        </button>
        <button
          type="button"
          onClick={async (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (user?.isStaff) return;
            if (await addProduct(product.id)) setOpen(true);
          }}
          disabled={pending || user?.isStaff}
          className="absolute inset-x-0 bottom-0 z-10 flex translate-y-0 items-center justify-center gap-1.5 bg-primary px-1 py-2.5 text-[10px] font-semibold uppercase leading-tight tracking-[0.02em] text-white transition hover:bg-primary-shade disabled:opacity-70 sm:py-3 sm:text-xs sm:tracking-[0.08em] lg:translate-y-full lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100"
        >
          <i className={`fa-solid ${pending ? 'fa-circle-notch fa-spin' : 'fa-bag-shopping'} text-[10px]`} />
          Ajouter
        </button>
      </div>
      <Link to={`/produit/${product.slug}`} className="mt-3.5 block">
        <h3 className="truncate text-[13px] text-secondary-shade transition-colors group-hover:text-primary">{product.name}</h3>
        <div className="mt-1 flex items-center gap-1.5">
          <span className="flex gap-0.5" aria-label={`Note ${product.rating} sur 5`}>
            {Array.from({ length: 5 }, (_, i) => (
              <i key={i} className={`fa-solid fa-star text-[9px] ${i + 1 <= Math.round(product.rating) ? 'text-primary' : 'text-grey-tint'}`} />
            ))}
          </span>
          <span className="text-[11px] text-grey">({product.reviewCount})</span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="whitespace-nowrap text-sm font-semibold text-secondary-shade">{formatPrice(product.price)} FCFA</span>
          {product.oldPrice && (
            <span className="whitespace-nowrap text-xs text-grey/50 line-through">{formatPrice(product.oldPrice)} FCFA</span>
          )}
        </div>
        <p className={`mt-2 text-[10px] font-semibold uppercase tracking-[0.08em] ${product.inStock ? 'text-green-600' : 'text-red-600'}`}>
          <i className={`fa-solid ${product.inStock ? 'fa-circle-check' : 'fa-circle-xmark'} mr-1`} />
          {product.inStock ? 'En stock' : 'Rupture de stock'}
        </p>
      </Link>
    </article>
  );
}
