# Maison Khayt

Boutique en ligne complète pour une maison de mode marocaine **fictive** : une collection de huit pièces suspendue à une tringle que l’on fait défiler, un panier, une commande payée à la livraison, un suivi et une administration.

**Voir le site : [maison-khayt.vercel.app](https://maison-khayt.vercel.app)**

![La tringle de l’accueil, une robe du soir tournée vers l’avant](docs/rail.jpg)

> Maison Khayt est une marque fictive. Aucune commande n’est livrée et aucun paiement n’est demandé. Les commandes de plus de 7 jours sont effacées et les stocks remis à neuf chaque nuit. N’utilisez pas vos vraies coordonnées.

## Ce que fait le site

- **Accueil** : la tringle suit le défilement de la page, à la molette, au doigt, en glissant ou avec les flèches. Une pièce survolée se tourne, et un clic l’ouvre en grand.
- **Boutique** : filtres par catégorie, taille, couleur et prix, tri et recherche. Les filtres sont dans l’adresse, donc une sélection se partage.
- **Fiche produit** : vues de face, de dos et de profil, tailles épuisées signalées.
- **Commande** : paiement à la livraison, 35 DH de port, offert dès 1 500 DH.
- **Suivi** : avec la référence et le téléphone donnés à la commande.
- **Administration** : commandes, statuts, stocks, prix et visibilité des produits. Une annulation remet les pièces en stock.

| Fiche produit | Administration (commandes de test) |
| --- | --- |
| ![Fiche du Trench Ivoire](docs/produit.jpg) | ![Aperçu de l’administration](docs/administration.jpg) |

## Technique

Next.js 16 (App Router) et React 19, TypeScript, Tailwind CSS 4, Postgres (Neon) avec Drizzle, Zod, Vitest, Playwright. Hébergement Vercel.

## Lancer le projet sous Windows

Il faut Node.js 22 ou plus récent et une base Postgres, par exemple un projet Neon gratuit. Dans l’invite de commandes (CMD) :

```bat
git clone https://github.com/youness003/maison-khayt.git
cd maison-khayt
npm install
copy .env.example .env.local
```

Dans `.env.local`, remplissez `DATABASE_URL` et `CRON_SECRET`, puis :

```bat
npm run db:migrate
npm run db:seed
npm run admin:setup
npm run dev
```

Le site s’ouvre sur http://localhost:3000 et l’administration sur http://localhost:3000/admin.

### Variables d’environnement

| Nom | Rôle |
| --- | --- |
| `DATABASE_URL` | Connexion Postgres |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` | Compte administrateur, écrits par `npm run admin:setup` |
| `CRON_SECRET` | Protège la remise à zéro quotidienne : une longue valeur aléatoire |
| `SITE_URL` | Facultatif : adresse publique, si ce n’est pas celle de Vercel |

### Tests

Les tests vident la base qu’ils utilisent. Ils refusent de démarrer si elle est sur le même serveur que celle de `.env.local`. Créez `.env.test.local` avec `TEST_DATABASE_URL` et `E2E_DATABASE_URL`, deux bases séparées, puis :

```bat
npx playwright install chromium
npm test
npm run build
npm run test:e2e
```

## Choix de sécurité

- **Prix et stock** : le navigateur n’envoie que des identifiants et des quantités. Le serveur relit les prix, et la base décompte le stock dans une transaction : deux clients ne peuvent pas acheter la même dernière pièce.
- **Double envoi** : une clé par commande, donc un double clic n’en crée qu’une.
- **Administration** : session vérifiée dans chaque page et chaque action. Mot de passe haché avec scrypt, cookie signé, `HttpOnly` et `Secure`, valable 8 heures.
- **Limites** : connexions, commandes et recherches de suivi limitées par adresse. L’adresse IP n’est jamais enregistrée en clair.
- **Données personnelles** : page de confirmation accessible seulement par un lien impossible à deviner, suivi sans nom ni adresse, valeurs retirées des erreurs de base de données.
- **Navigateur** : Content-Security-Policy avec un nonce à chaque page.

Limite connue : la session n’est pas enregistrée en base. Un cookie volé resterait valable jusqu’à son expiration, sauf changement de mot de passe.

## Crédits

Conception et développement : [YNS](https://ynskourri.vercel.app).

Design du rail et visuels inspirés du template Verrel de MotionSites.ai.
