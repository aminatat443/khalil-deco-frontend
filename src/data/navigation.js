const slugify = (value) => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

const navigationCategory = (name, children) => {
  const slug = slugify(name);
  return {
    id: slug,
    name,
    slug,
    children: children.map((childName) => {
      const childSlug = slugify(`${name}-${childName}`);
      return { id: childSlug, name: childName, slug: childSlug };
    }),
  };
};

export const DEFAULT_NAVIGATION = [
  navigationCategory('Femme', ['Robes', 'Ensembles', 'Tops', 'Chemisiers', 'T-shirts', 'Pantalons', 'Jeans', 'Jupes', 'Vestes', 'Manteaux', 'Pulls', 'Tenues tendance']),
  navigationCategory('Homme', ['Chemises', 'T-shirts', 'Polos', 'Pantalons', 'Jeans', 'Shorts', 'Ensembles', 'Vestes', 'Pulls', 'Sweats', 'Tenues casual', 'Tenues élégantes']),
  navigationCategory('Chaussures', ['Sneakers', 'Baskets', 'Sandales', 'Escarpins', 'Mocassins', 'Bottes', 'Chaussures homme', 'Chaussures femme', 'Chaussures casual', 'Chaussures élégantes']),
  navigationCategory('Accessoires', ['Sacs', 'Sacs à main', 'Sacs à dos', 'Portefeuilles', 'Ceintures', 'Lunettes', 'Bijoux', 'Montres', 'Casquettes', 'Chapeaux', 'Foulards']),
  navigationCategory('Maison & Décoration', ['Décoration murale', 'Vases', 'Miroirs', 'Bougies', 'Luminaires', 'Coussins', 'Tapis', 'Objets décoratifs', 'Rangement', 'Accessoires de table', 'Décoration chambre', 'Décoration salon']),
];
