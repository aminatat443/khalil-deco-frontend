let publicContentRequest;

export function getPublicContent() {
  const url = import.meta.env.VITE_PUBLIC_CONTENT_URL;
  if (!url) return Promise.resolve(null);

  if (!publicContentRequest) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);

    publicContentRequest = fetch(url, { signal: controller.signal, cache: 'no-cache' })
      .then((response) => {
        if (!response.ok) throw new Error(`Chargement du catalogue public impossible (${response.status}).`);
        return response.json();
      })
      .then((content) => {
        if (!content?.home || !content?.products) throw new Error('Le snapshot public est invalide.');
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

export function getCachedCatalog(slug, content) {
  const navigation = content?.home?.navigation ?? [];
  const root = navigation.find((category) => category.slug === slug);
  const category = root ?? navigation
    .flatMap((parent) => parent.children ?? [])
    .find((item) => item.slug === slug);

  if (!category) return null;

  const categorySlugs = new Set(root
    ? [root.slug, ...(root.children ?? []).map((child) => child.slug)]
    : [category.slug]);
  const products = Object.values(content.products)
    .map((entry) => entry.product)
    .filter((product) => categorySlugs.has(product.category.slug))
    .map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      oldPrice: product.oldPrice,
      image: product.favoriteImage,
      rating: content.products[product.slug]?.rating ?? 0,
      reviewCount: content.products[product.slug]?.reviewCount ?? 0,
    }));

  return {
    category: { id: category.id, name: category.name, slug: category.slug, parent: null },
    navigation,
    subCategories: root?.children ?? [],
    products: products.slice(0, 20),
    count: products.length,
    currentPage: 1,
    lastPage: 1,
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
      rating: content.products[product.slug]?.rating ?? 0,
      reviewCount: content.products[product.slug]?.reviewCount ?? 0,
    })),
    count,
    currentPage,
    lastPage,
    priceFloor: 0,
    priceCeil: 500000,
    navigation: content.home.navigation ?? [],
    whatsappPhone: content.home.whatsappPhone,
  };
}
