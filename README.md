```markdown
# Workspace Multi-Agents (Web & Mobile)

Ce dépôt sert de **template** pour démarrer des projets autonomes et structurés dans **GitHub Codespaces**, orchestrés par **6 agents spécialisés** (**PM**, **Architecte**, **Backend**, **Frontend**, **QA**, **DevOps**) appliquant les règles de sobriété **Ponytail**.

Chaque agent suit un protocole strict (`AGENTS.md`), lit sa fiche de rôle (`agents/*.md`), produit un cahier des charges dans `docs/` et met à jour `docs/STATUS.md`.

---

## Architecture du système

- **Routeur de modèles IA (FreeLLMAPI)** : tourne en local (port `3001` par défaut), agrège des fournisseurs gratuits (ex. Google AI Studio, Groq) et expose un point d'entrée unifié (`http://localhost:3001/v1`) avec une clé unifiée (`freellmapi-...`).
- **Agent CLI + Protocole Ponytail** : exécute les tâches dans le workspace selon `AGENTS.md` (périmètre strict par rôle, code minimal et vérifié, bilan de fin d'étape).
- **Affichage pixel art** : l'extension VS Code (`pablodelucca.pixel-agents`) et `@anthropic-ai/claude-code` déclarés dans `.devcontainer/devcontainer.json` s'installent automatiquement au démarrage du Codespace.
- **Cahiers des charges (`docs/`)** : chaque étape produit un livrable dédié de `01` à `06` et met à jour `docs/STATUS.md`.

---

## Arborescence du template

```text
.
├── .devcontainer/
│   └── devcontainer.json
├── agents/
│   ├── pm.md
│   ├── architect.md
│   ├── backend.md
│   ├── frontend.md
│   ├── qa.md
│   └── devops.md
├── docs/
│   └── STATUS.md
├── .gitignore
├── AGENTS.md
└── README.md

```

---

## Prérequis compte GitHub (à faire 1 seule fois pour tous tes repos)

1. **Secrets Codespaces** (`GitHub → Settings → Codespaces → Secrets`) : enregistre tes clés API fournisseurs (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, etc.) avec accès à **All repositories** pour qu'elles soient injectées automatiquement dans chaque nouveau Codespace.
2. **Dépôt personnel `dotfiles**` (`GitHub → Settings → Codespaces → Dotfiles`) : relie ton dépôt `dotfiles` contenant `install.sh` afin d'appliquer automatiquement ta configuration globale Ponytail (`~/.config/ponytail/config.json`) et tes alias terminal à chaque démarrage.

---

## Étape 1 : Créer un nouveau projet et ouvrir le Codespace

1. Sur ce dépôt template, clique sur **Use this template** > **Create a new repository**.
2. Donne un nom à ton projet et crée le dépôt.
3. Clique sur **Code** > **Codespaces** > **Create codespace on main**.

---

## Étape 2 : Démarrer FreeLLMAPI dans le Codespace

Dans un premier terminal du Codespace, lance **FreeLLMAPI** (sur le port `3001`) sans modifier le dossier du projet :

```bash
# Option A : démarrage direct via npx sans cloner de dépôt
npx freellmapi

```

```bash
# Option B : installation via le script officiel
curl -fsSL [https://freellmapi.co/install.sh](https://freellmapi.co/install.sh) | bash

```

```bash
# Option C (recommandée): lancement depuis un clone séparé dans /tmp (hors du dossier projet)
git clone https://github.com/tashfeenahmed/freellmapi.git /tmp/freellmapi && cd /tmp/freellmapi && npm install && printf "ENCRYPTION_KEY=%s\nPORT=3001\n" "$(openssl rand -hex 32)" > .env && npm run dev

```

Ensuite :

1. Ouvre l'onglet **Ports** en bas de VS Code, repère le port **3001** et clique sur **Open in Browser** (`http://localhost:3001`).
2. Crée ton compte local sur le dashboard, va dans **Keys**, ajoute tes clés API fournisseurs (`GEMINI_API_KEY`, `GROQ_API_KEY`, etc.) et vérifie que leur statut est actif.
3. Copie ta **clé unifiée** (`freellmapi-...`) affichée en haut de la page **Keys**.

---

## Étape 3 : Relier ton agent CLI à FreeLLMAPI

Dans un second terminal du Codespace, configure ton outil CLI pour qu'il passe par FreeLLMAPI :

```bash
# Prévisualiser les changements sans écrire de fichier (optionnel)
npx freellmapi --dry-run setup-claude --url http://localhost:3001 --api-key freellmapi-ta-cle-unifiee

# Configurer Claude Code sur FreeLLMAPI
npx freellmapi setup-claude --url http://localhost:3001 --api-key freellmapi-ta-cle-unifiee

# Ou lancer Claude Code en injectant la clé uniquement pour la session courante
export FREELLMAPI_URL="http://localhost:3001"
export FREELLMAPI_API_KEY="freellmapi-ta-cle-unifiee"
npx freellmapi launch

```

Autres commandes utiles du CLI FreeLLMAPI :

```bash
# Lister les outils supportés et leurs URLs de base
npx freellmapi list

# Configurer d'autres agents / clients compatibles
npx freellmapi setup-codex --url http://localhost:3001 --api-key freellmapi-ta-cle-unifiee
npx freellmapi setup-opencode --url http://localhost:3001 --api-key freellmapi-ta-cle-unifiee
npx freellmapi setup-aider --url http://localhost:3001 --api-key freellmapi-ta-cle-unifiee
npx freellmapi setup-generic --url http://localhost:3001 --api-key freellmapi-ta-cle-unifiee

# Lancer Codex avec les identifiants injectés
npx freellmapi launch-codex

```

Tester rapidement que le routeur répond :

```bash
curl -i http://localhost:3001/v1/chat/completions \
  -H "Authorization: Bearer freellmapi-ta-cle-unifiee" \
  -H "Content-Type: application/json" \
  -d '{"model":"auto","messages":[{"role":"user","content":"Réponds uniquement OK."}]}'

```

---

## Étape 4 : Exécuter les 6 agents et produire les cahiers des charges

Lance **un agent à la fois** dans le dossier du projet en respectant l'ordre de `AGENTS.md` et `docs/STATUS.md` :

### 1. Product Manager (`agents/pm.md` -> `docs/01-CAHIER-DES-CHARGES-PRODUIT.md`)

```text
Lis AGENTS.md, agents/pm.md et docs/STATUS.md.
Renseigne l'en-tête du projet et passe l'étape 1 (Product Manager) en statut 🟡 En cours dans docs/STATUS.md.
Voici mon idée de projet : [décris ton projet web ou mobile ici].
Rédige docs/01-CAHIER-DES-CHARGES-PRODUIT.md selon la structure demandée dans agents/pm.md, puis mets l'étape 1 en ✅ Terminé dans docs/STATUS.md.

```
###Exemple

```text

Lis AGENTS.md, agents/pm.md et docs/STATUS.md.
Renseigne l'en-tête du projet et passe l'étape 1 (Product Manager) en statut 🟡 En cours dans docs/STATUS.md.
Voici mon idée de projet : Dashboard météo animé avec une API REST publique gratuite, fond qui change selon la météo réelle.
Rédige docs/01-CAHIER-DES-CHARGES-PRODUIT.md selon la structure demandée dans agents/pm.md, puis mets l'étape 1 en ✅ Terminé dans docs/STATUS.md.

```

### 2. Architecte & UI/UX (`agents/architect.md` -> `docs/02-CAHIER-DES-CHARGES-TECHNIQUE.md`)

```text
Lis AGENTS.md, agents/architect.md, docs/01-CAHIER-DES-CHARGES-PRODUIT.md et docs/STATUS.md.
Mets à jour docs/STATUS.md pour l'étape 2 (🟡 En cours), rédige docs/02-CAHIER-DES-CHARGES-TECHNIQUE.md selon les règles de agents/architect.md,
puis mets l'étape 2 en ✅ Terminé dans docs/STATUS.md.

```

###Exemple

```text

Lis AGENTS.md, agents/architect.md, docs/STATUS.md et docs/01-CAHIER-DES-CHARGES-PRODUIT.md.
Passe l'étape 2 (Architecte & UI/UX) en statut 🟡 En cours dans docs/STATUS.md.
Conçois l'architecture technique, le choix de l'API météo gratuite et le design system / animations sobres (protocole Ponytail), rédige docs/02-CAHIER-DES-CHARGES-TECHNIQUE.md selon agents/architect.md, puis mets l'étape 2 en ✅ Terminé dans docs/STATUS.md.

```

### 3. Développeur Backend (`agents/backend.md` -> `docs/04-CAHIER-DES-CHARGES-BACKEND.md`)

```text
Lis AGENTS.md, agents/backend.md, docs/01-CAHIER-DES-CHARGES-PRODUIT.md, docs/02-CAHIER-DES-CHARGES-TECHNIQUE.md et docs/STATUS.md.
Mets à jour docs/STATUS.md pour l'étape 3 (🟡 En cours), implémente le backend dans son périmètre, rédige docs/04-CAHIER-DES-CHARGES-BACKEND.md, puis mets l'étape 3 en ✅ Terminé dans docs/STATUS.md.

```

###Exemple

```text

Lis AGENTS.md, agents/backend.md, docs/STATUS.md, docs/01-CAHIER-DES-CHARGES-PRODUIT.md et docs/02-CAHIER-DES-CHARGES-TECHNIQUE.md.
Passe l'étape 3 (Développeur Backend) en statut 🟡 En cours dans docs/STATUS.md.
Rédige docs/04-CAHIER-DES-CHARGES-BACKEND.md selon agents/backend.md, implémente le périmètre backend prévu dans ton rôle en respectant la sobriété logicielle, puis mets l'étape 3 en ✅ Terminé dans docs/STATUS.md.

```

### 4. Développeur Frontend / Mobile (`agents/frontend.md` -> `docs/03-CAHIER-DES-CHARGES-FRONTEND.md`)

```text
Lis AGENTS.md, agents/frontend.md, docs/01-CAHIER-DES-CHARGES-PRODUIT.md, docs/02-CAHIER-DES-CHARGES-TECHNIQUE.md et docs/STATUS.md.
Mets à jour docs/STATUS.md pour l'étape 4 (🟡 En cours),
implémente le frontend/mobile dans son périmètre, rédige docs/03-CAHIER-DES-CHARGES-FRONTEND.md,
puis mets l'étape 4 en ✅ Terminé dans docs/STATUS.md.

```

###Exemple

```text

Lis AGENTS.md, agents/frontend.md, docs/STATUS.md, docs/01-CAHIER-DES-CHARGES-PRODUIT.md, docs/02-CAHIER-DES-CHARGES-TECHNIQUE.md et docs/04-CAHIER-DES-CHARGES-BACKEND.md (si présent).
Passe l'étape 4 (Développeur Frontend) en statut 🟡 En cours dans docs/STATUS.md.
Rédige docs/03-CAHIER-DES-CHARGES-FRONTEND.md selon agents/frontend.md,
implémente le dashboard météo animé avec fond dynamique selon la météo réelle et l'API REST publique gratuite,
puis mets l'étape 4 en ✅ Terminé dans docs/STATUS.md.

```

### 5. QA & Code Reviewer (`agents/qa.md` -> `docs/05-CAHIER-DES-CHARGES-QA.md`)

```text
Lis AGENTS.md, agents/qa.md, les cahiers des charges 01 à 04 et docs/STATUS.md.
Mets à jour docs/STATUS.md pour l'étape 5 (🟡 En cours), audite le projet, ajoute les tests, rédige docs/05-CAHIER-DES-CHARGES-QA.md,
puis mets l'étape 5 en ✅ Terminé (ou 🔴 Bloqué si No-Go) dans docs/STATUS.md.

```

###Exemple

```text

Lis AGENTS.md, agents/qa.md, docs/STATUS.md et les cahiers des charges dans docs/.
Passe l'étape 5 en statut 🟡 En cours dans docs/STATUS.md.
Vérifie le fonctionnement de l'application, exécute ou rédige les tests/vérifications prévues dans agents/qa.md, documente les résultats et éventuels correctifs,
puis mets l'étape 5 en ✅ Terminé dans docs/STATUS.md.

```

### 6. DevOps & Release (`agents/devops.md` -> `docs/06-CAHIER-DES-CHARGES-DEPLOIEMENT.md` + `README.md`)

```text
Lis AGENTS.md, agents/devops.md, les cahiers des charges 02 à 05 et docs/STATUS.md.
Mets à jour docs/STATUS.md pour l'étape 6 (🟡 En cours), vérifie le build et les tests, rédige docs/06-CAHIER-DES-CHARGES-DEPLOIEMENT.md, mets à jour README.md du projet,
puis passe l'étape 6 en ✅ Terminé dans docs/STATUS.md.

```

###Exemple

```text

Lis AGENTS.md, agents/release.md (ou la fiche de l'étape 6 dans agents/), docs/STATUS.md et l'ensemble des livrables.
Passe l'étape 6 en statut 🟡 En cours dans docs/STATUS.md.
Vérifie la propreté du dépôt, la documentation, le build/lancement et la conformité globale, mets à jour la documentation si nécessaire,
puis mets l'étape 6 en ✅ Terminé dans docs/STATUS.md avec un résumé final clair.

```

---

## Sauvegarde sur GitHub

Pense à enregistrer régulièrement l'avancement dans ton dépôt projet :

```bash
git status
git add .
git commit -m "chore: avancement agents et cahiers des charges"
git push

```

---

## Bonnes pratiques et limites

* **Paliers gratuits** : les fournisseurs gratuits ont des limites de requêtes et de tokens ; enchaîne les agents un par un et vérifie les quotas/logs sur le dashboard FreeLLMAPI (`http://localhost:3001`) en cas d'erreur `429` ou `5xx`.
* **Sécurité** : ne commite jamais de clés API, fichiers `.env` ou bases SQLite locales (déjà exclus via `.gitignore`).

```

```
