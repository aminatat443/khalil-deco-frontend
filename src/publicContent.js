import { mergeNavigation } from './data/navigation.js';

let publicContentRequest;

export function getPublicContent() {
  const url = import.meta.env.VITE_PUBLIC_CONTENT_URL;
  if (!url) return Promise.resolve(null);

  if (!publicContentRequest) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);

    publicContentRequest = fetch(url, { signal: controller.signal, cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error(`Chargement du catalogue public impossible (${response.status}).`);
        return response.json();
      })
      .then((content) => {
        if (!content?.home || !Array.isArray(content.home.navigation) || !content.products || typeof content.products !== 'object') {
          throw new Error('Le snapshot public est invalide.');
        }
        return content;
      })
      .catch((error) => {
        publicContentRequest = null;
        throw error;
      })
      .finally(() => window.clearTimeout(timeout));
  }

  return publicContentRequest;
}

export function getCachedCatalog(slug, content, searchKey = '') {
  const navigation = mergeNavigation(content?.home?.navigation ?? []);
  const root = navigation.find((category) => category.slug === slug);
  const category = root ?? navigation
    .flatMap((parent) => parent.children ?? [])
    .find((item) => item.slug === slug);

  if (!category) return null;

  const categorySlugs = new Set(root
    ? [root.slug, ...(root.children ?? []).map((child) => child.slug)]
    : [category.slug]);
  let products = Object.values(content.products)
    .map((entry) => entry.product)
    .filter((product) => categorySlugs.has(product.category.slug))
    .map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      oldPrice: product.oldPrice,
      image: product.favoriteImage,
      inStock: product.inStock,
      rating: content.products[product.slug]?.rating ?? 0,
      reviewCount: content.products[product.slug]?.reviewCount ?? 0,
    }));

  const params = new URLSearchParams(searchKey);
  const selectedIds = params.getAll('categories[]');
  if (selectedIds.length) {
    const selectedSlugs = new Set((root?.children ?? [])
      .filter((child) => selectedIds.includes(String(child.id)))
      .map((child) => child.slug));
    if (selectedSlugs.size) {
      products = products.filter((product) => selectedSlugs.has(content.products[product.slug]?.product?.category?.slug));
    } else {
      const selectedNumericIds = new Set(selectedIds.filter((id) => /^\d+$/.test(id)));
      products = products.filter((product) => selectedNumericIds.has(String(content.products[product.slug]?.product?.category?.id)));
    }
  }
  if (params.has('prix_min')) products = products.filter((product) => Number(product.price) >= Number(params.get('prix_min')));
  if (params.has('prix_max')) products = products.filter((product) => Number(product.price) <= Number(params.get('prix_max')));
  if (params.get('nouveautes') === '1') products = products.filter((product) => content.products[product.slug]?.product?.isNew);
  if (params.get('promotions') === '1') products = products.filter((product) => content.products[product.slug]?.product?.isPromo);
  if (params.get('tri') === 'nouveautes') products.sort((a, b) => Number(content.products[b.slug]?.product?.isNew) - Number(content.products[a.slug]?.product?.isNew));
  if (params.get('tri') === 'prix_croissant') products.sort((a, b) => Number(a.price) - Number(b.price));
  if (params.get('tri') === 'prix_decroissant') products.sort((a, b) => Number(b.price) - Number(a.price));

  const perPage = 20;
  const count = products.length;
  const lastPage = Math.max(1, Math.ceil(count / perPage));
  const currentPage = Math.min(Math.max(1, Number(params.get('page')) || 1), lastPage);

  return {
    category: { id: category.id, name: category.name, slug: category.slug, parent: null },
    navigation,
    subCategories: root?.children ?? [],
    products: products.slice((currentPage - 1) * perPage, currentPage * perPage),
    count,
    currentPage,
    lastPage,
    priceFloor: 0,
    priceCeil: 500000,
    whatsappPhone: content.home.whatsappPhone,
  };
}

export function getCachedSearch(searchKey, content) {
  if (!content?.products) return null;

  const params = new URLSearchParams(searchKey);
  const query = (params.get('q') ?? '').trim().toLocaleLowerCase('fr-FR');
  let products = Object.values(content.products)
    .map((entry) => entry.product)
    .filter((product) => !query || product.name.toLocaleLowerCase('fr-FR').includes(query))
    .filter((product) => params.get('nouveautes') !== '1' || product.isNew)
    .filter((product) => params.get('promotions') !== '1' || product.isPromo)
    .filter((product) => !params.has('prix_min') || Number(product.price) >= Number(params.get('prix_min')))
    .filter((product) => !params.has('prix_max') || Number(product.price) <= Number(params.get('prix_max')));

  if (params.get('tri') === 'prix_croissant') products = products.sort((a, b) => Number(a.price) - Number(b.price));
  if (params.get('tri') === 'prix_decroissant') products = products.sort((a, b) => Number(b.price) - Number(a.price));

  const perPage = 20;
  const count = products.length;
  const lastPage = Math.max(1, Math.ceil(count / perPage));
  const currentPage = Math.min(Math.max(1, Number(params.get('page')) || 1), lastPage);

  return {
    query: params.get('q'),
    products: products.slice((currentPage - 1) * perPage, currentPage * perPage).map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      oldPrice: product.oldPrice,
      image: product.favoriteImage,
      inStock: product.inStock,
      rating: content.products[product.slug]?.rating ?? 0,
      reviewCount: content.products[product.slug]?.reviewCount ?? 0,
    })),
    count,
    currentPage,
    lastPage,
    priceFloor: 0,
    priceCeil: 500000,
    navigation: mergeNavigation(content.home.navigation ?? []),
    whatsappPhone: content.home.whatsappPhone,
  };
}
