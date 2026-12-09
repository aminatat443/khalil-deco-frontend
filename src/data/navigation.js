const navigationCategory = (slug, name, children) => {
  return {
    id: slug,
    name,
    slug,
    children: children.map(([childName, childSlug]) => ({ id: childSlug, name: childName, slug: childSlug })),
  };
};

export const DEFAULT_NAVIGATION = [
  navigationCategory('faux-plafonds', 'Faux plafonds', [
    ['Corniches', 'corniches'], ['Dalles de plafond', 'dalles-de-plafond'], ['Plaques de plâtre', 'plaques-de-platre'],
    ['Profilés', 'profiles'], ['Rails et montants', 'rails-et-montants'], ['Suspentes', 'suspentes'],
    ['Ossatures métalliques', 'ossatures-metalliques'], ['Trappes de visite', 'trappes-de-visite'],
  ]),
  navigationCategory('quincaillerie', 'Quincaillerie', [
    ['Vis', 'vis'], ['Chevilles', 'chevilles'], ['Équerres', 'equerres'], ['Fixations', 'fixations'],
    ['Connecteurs', 'connecteurs'], ['Tiges filetées', 'tiges-filetees'], ['Accessoires de montage', 'accessoires-de-montage'],
  ]),
  navigationCategory('decoration', 'Décoration', [
    ['Papier peint', 'papier-peint'], ['Panneaux décoratifs', 'panneaux-decoratifs'], ['Miroirs', 'miroirs'],
    ['Cadres', 'cadres'], ['Éléments muraux', 'elements-muraux'], ['Revêtements décoratifs', 'revetements-decoratifs'],
  ]),
  navigationCategory('eclairage', 'Éclairage', [
    ['Spots LED', 'spots-led'], ['Rubans LED', 'rubans-led'], ['Suspensions', 'suspensions'],
    ['Plafonniers', 'plafonniers'], ['Appliques murales', 'appliques-murales'], ['Éclairage décoratif', 'eclairage-decoratif'],
  ]),
  navigationCategory('outils-accessoires', 'Outils & accessoires', [
    ['Cutter', 'cutter'], ['Mètre', 'metre'], ['Niveau', 'niveau'],
    ['Perceuse & accessoires', 'perceuse-accessoires'], ['Spatules', 'spatules'], ['Matériel de finition', 'materiel-de-finition'],
  ]),
];

const mergeItems = (fallback, incoming = []) => {
  const items = new Map(fallback.map((item) => [item.slug, item]));
  for (const item of incoming) {
    const previous = items.get(item.slug);
    items.set(item.slug, previous
      ? { ...previous, ...item, children: mergeItems(previous.children ?? [], item.children ?? []) }
      : item);
  }
  return [...items.values()];
};

export const mergeNavigation = (navigation = []) => mergeItems(DEFAULT_NAVIGATION, navigation);
