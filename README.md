# Kit Facture Electronique — site + diagnostic

Site statique (diagnostic en 8 questions) et une Pages Function `POST /api/lead`
qui envoie deux emails via Resend (accuse au prospect + notification interne).

Depense a ce jour : 0 €. Aucune dependance, aucune compilation.

## Structure

```
functions/api/lead.js   Pages Function -> /api/lead   (A LA RACINE, obligatoire)
site/index.html         page d'atterrissage + diagnostic
site/app.js             moteur du diagnostic (navigateur), PRODUCT_URL y est defini
site/styles.css
wrangler.toml           nom du projet + dossier de sortie "site"
.env.example            modele des variables (ne jamais versionner .env)
```

Regle Cloudflare : le dossier `functions/` doit etre **a la racine du projet**, pas
dans `site/`. Un envoi par glisser-deposer depuis le tableau de bord ignore
`functions/` : c'est pourquoi le deploiement passe par Git ou par Wrangler.

## Deploiement

Voir `DEPLOIEMENT.md`. Deux chemins, tous les deux avec les Functions :

1. **Depot GitHub + Cloudflare Pages** (aucun terminal requis).
2. **Wrangler CLI** (`npx wrangler pages deploy`) quand Node.js est disponible.

## Variables a definir dans Cloudflare (Settings > Variables and Secrets)

| Nom | Exemple |
|---|---|
| `RESEND_API_KEY` | `re_...` |
| `RESEND_FROM` | `Kit Facture Electronique <contact@ton-domaine.fr>` |
| `LEAD_NOTIFY_TO` | `toi@exemple.fr` |
| `PUBLIC_PRODUCT_URL` | `https://ton-nom.gumroad.com/l/kit-facture-electronique` |

Les valeurs ne vont jamais dans le depot. `.env` est ignore par Git.

## Contenu a vendre

Le Kit (fichiers telechargeables) se depose dans Gumroad, pas dans ce depot.
