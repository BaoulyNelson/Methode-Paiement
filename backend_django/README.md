# Backend Django — PayFlow Store & POS

API REST Django / Django REST Framework complète correspondant à la boutique e-commerce, la caisse POS multi-paiements (USD/HTG avec suivi en temps réel de la monnaie rendue), le back-office Admin, la recherche de produits en ligne et le studio codes-barres.

## Prérequis

- Python 3.11+
- PostgreSQL (recommandé en production) ou SQLite (par défaut en local)

## Installation rapide

```bash
cd backend_django
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Générez ensuite les migrations, appliquez-les, chargez les données initiales et créez votre administrateur :

```bash
python manage.py makemigrations store
python manage.py migrate
python manage.py seed_payflow
python manage.py createsuperuser
python manage.py runserver 0.0.0.0:8000
```

Documentation interactive Swagger : `http://localhost:8000/api/docs/`

## Lancer les tests

```bash
python manage.py test tests
```

## Endpoints principaux

| Méthode | Route | Rôle | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health/` | Public | État du service |
| `POST` | `/api/auth/token/` | Public | Connexion JWT (`access` + `refresh` + rôle) |
| `GET` | `/api/auth/me/` | Authentifié | Profil courant |
| `GET` / `PATCH` | `/api/settings/` | Public / Admin | Nom boutique, taux `htg_rate`, taxe TCA |
| `GET` / CRUD | `/api/payment-methods/` | Public / Admin | `Moncash`, `Natcash`, `Sogebank GDS/US`, `Unibank US`, `ZELLE USD` |
| `GET` / CRUD | `/api/categories/` | Public / Admin | Gestion des catégories |
| `GET` / CRUD | `/api/products/` | Public / Admin | Catalogue, marges, stock, contrôle anti-doublon |
| `GET` | `/api/products/by-barcode/?code=...` | Public | Scan rapide POS (accepte `CODE` ou `Nom — CODE`) |
| `POST` | `/api/products/{id}/adjust-stock/` | Caissier/Admin | Ajustement de stock avec journal `StockMovement` |
| `POST` | `/api/products/{id}/duplicate/` | Admin | Duplication d'un produit |
| `GET` | `/api/products/export-csv/` | Admin | Export CSV UTF-8 BOM protégé |
| `GET` | `/api/online/search/?q=...` | Caissier/Admin | Recherche **DummyJSON** + **Open Food Facts** avec indicateur `already_imported` |
| `GET` | `/api/online/barcode/{code}/` | Caissier/Admin | Recherche par code-barres fabricant |
| `GET` | `/api/barcodes/formats/` | Public | Spécifications `EAN13`, `UPC`, `EAN8`, `CODE128`, `CODE39`, `ITF14` |
| `POST` | `/api/barcodes/generate/` | Caissier/Admin | Génération valide avec clé GS1 |
| `POST` | `/api/barcodes/validate/` | Caissier/Admin | Normalisation / calcul de clé GS1 |
| `GET` | `/api/barcodes/render/?value=...&format=EAN13&output=svg` | Public | Rendu image SVG ou PNG |
| `GET` / CRUD | `/api/customers/` | Caissier/Admin | Clients CRM (nombre de commandes & total dépensé) |
| `GET` / CRUD | `/api/suppliers/` | Admin | Fournisseurs |
| `GET` / `POST` | `/api/stock-movements/` | Caissier/Admin | Historique des mouvements de stock |
| `GET` / CRUD | `/api/promos/` | Admin | Codes promo (`BIENVENUE10`, `POS25`) |
| `POST` | `/api/promos/validate/` | Public | Validation de remise panier |
| `POST` | `/api/orders/ecommerce/` | Public | Commande boutique (prix/taxes/stock recalculés côté serveur) |
| `POST` | `/api/orders/pos/` | Caissier/Admin | Encaissement POS multi-paiements + monnaie rendue exacte (`tendered_in_currency`, `change_in_currency`) |
| `GET` | `/api/orders/{id}/receipt/` | Caissier/Admin | Ticket de caisse complet avec **montant reçu** et **monnaie rendue** |
| `POST` | `/api/orders/{id}/status/` | Admin | Changement de statut (réintégration stock auto sur `refunded`) |
| `GET` | `/api/orders/export-csv/` | Admin | Export CSV des commandes |
| `GET` | `/api/dashboard/analytics/` | Admin | KPI, séries quotidiennes, répartition paiements, top ventes, alertes stock |

## Production (PostgreSQL + Gunicorn)

1. Définissez `DJANGO_DEBUG=false`, un `DJANGO_SECRET_KEY` long et unique, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS` et `DATABASE_URL=postgresql://user:pass@host:5432/payflow`.
2. Lancez `python manage.py collectstatic --noinput` puis `gunicorn config.wsgi:application --bind 0.0.0.0:8000`.
