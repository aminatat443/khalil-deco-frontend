# Khalil Déco — frontend React

Le frontend Vite est indépendant du projet Laravel. Les routes et actions qui ne sont pas
encore migrées restent provisoirement accessibles sur le backend Laravel.

## Développement

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Le serveur Vite démarre sur `http://localhost:5173`. Renseigner `VITE_API_URL` (base des routes
JSON, par défaut `http://localhost:8000/api`) et `VITE_BACKEND_URL` (URL du site Laravel pour
les pages Blade encore en service).

## Build et déploiement Netlify

```bash
cd frontend
npm run build
```

Le build est produit dans `frontend/dist`. Netlify est configuré par le `netlify.toml` à la
racine du dépôt : répertoire de base `frontend`, commande `npm run build`, publication `dist`.
Sur Netlify, définir `VITE_API_URL` et `VITE_BACKEND_URL` avec les URL publiques de Laravel.

## Backend Laravel

Les routes JSON utilisées par l’accueil, la recherche, le catalogue, les fiches produit, le
panier, le profil et la connexion sont `/api/home`, `/api/storefront/contact`, `/api/search`,
`/api/catalog/{slug}`, `/api/products/{slug}`,
`/api/products/{slug}/reviews`, `/api/cart`, `/api/cart/items`, `/api/cart/items/variant`,
`/api/cart/handoff`, `/api/search/suggestions`, `/api/newsletter/subscribe`,
`/api/assistant/message`, `GET /api/checkout`, `POST /api/checkout/coupon`,
`POST /api/checkout`, `GET /api/checkout/attempts/{reference}`, `/api/auth/login`, `/api/auth/register`,
`/api/auth/verification/resend`, `/api/auth/me`, `/api/auth/logout`, `GET /api/account`,
`PUT /api/account/address`, `GET /api/account/returns`, `GET /api/account/orders`,
`GET /api/account/orders/{id}`, `GET /api/account/orders/{id}/status`,
`POST /api/account/orders/{id}/return`, `POST /api/account/returns`,
`POST /api/account/orders/{id}/payment/retry` et `DELETE /api/account`. Le panier invité utilise
un jeton opaque distinct du jeton d’authentification, conservé dans `sessionStorage`; Laravel
recalcule les prix et conserve le panier. Le checkout React communique directement avec les API;
les anciens transferts vers les pages Laravel restent disponibles via un lien à usage unique
qui expire après cinq minutes. Les paniers des utilisateurs authentifiés sont synchronisés avec
leur compte via le jeton bearer.
En local, lancer Laravel depuis `backend/` (`php artisan serve`). Définir
`FRONTEND_URL` dans l'environnement Laravel pour l'origine frontend autorisée par CORS; sa
valeur de développement par défaut est `http://localhost:5173`. Sur Render, cette variable doit
être renseignée avec l'origine exacte Netlify ou le domaine frontend personnalisé. Configurer
le répertoire racine du service Render sur `backend/`.

L'authentification API utilise Laravel Sanctum avec jetons bearer, stockés côté navigateur
uniquement dans `sessionStorage` et expirant par défaut après 24 heures. Google OAuth est
traité par Laravel puis transmet un jeton Sanctum au frontend par popup, vers l'origine définie
par `FRONTEND_URL`. Laravel crée et valide aussi les liens signés de vérification email; les
inscriptions React reviennent sur le frontend avec une confirmation et un accès à la connexion.
L’accueil, le catalogue, la recherche, les fiches produit, le panier, le checkout, le profil,
l’historique et les détails de commande ainsi que les retours sont portés par React.
L’administration non migrée reste gérée par Laravel. Pour les commandes backend, se placer dans
`backend/` ; le Dockerfile Laravel est `backend/Dockerfile` et les migrations sont exécutées au
démarrage du conteneur.
# khalil-deco-frontend
