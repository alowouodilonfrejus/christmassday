# CHRISTMAS GALAXY

Une expérience de Noël immersive en 3D. Créez des vœux personnalisés, générez un lien unique et partagez-le avec vos proches. Le destinataire découvre une carte de Noël numérique avec son nom et votre message.

---

## 🎄 Aperçu

**CHRISTMAS GALAXY** est un site web interactif de Noël construit avec React 19, Vite, TypeScript et Tailwind CSS. Il intègre Three.js pour le rendu 3D (sapin de Noël, galaxie, étoiles) et GSAP pour les animations.

Chaque visiteur peut :
- Rédiger un message de Noël personnalisé
- Générer un lien unique à partager
- Offrir une expérience immersive au destinataire

Le destinataire qui ouvre le lien découvre une carte de vœux premium avec son nom, le message de l'expéditeur, et peut à son tour créer ses propres vœux.

---

## ✨ Fonctionnalités

- **Expérience 3D immersive** : sapin de Noël né dans une galaxie, animations Three.js et GSAP
- **Module de vœux personnalisés** : formulaire avec nom destinataire, expéditeur et message
- **Génération de liens uniques** : chaque vœu possède son propre URL (`/greeting/:id`)
- **Partage social** : WhatsApp, Facebook, Telegram, Messenger, e-mail, copie du lien
- **Page de réception premium** : galaxie animée, révélation du message avec animations, bouton « Ouvrir mon cadeau »
- **Métadonnées Open Graph** : aperçu attractif lors du partage sur les réseaux sociaux
- **Responsive** : adapté mobile et ordinateur
- **Persistance optionnelle** : Supabase (PostgreSQL) ou localStorage (mode démo)

---

## 🛠️ Technologies

React 19 · TypeScript · Vite · Tailwind CSS · Three.js · GSAP · React Router DOM · Lucide React · Supabase (optionnel) · Vercel

---

## 🚀 Installation et démarrage local

### Prérequis
- Node.js 18+
- npm ou yarn

### Étapes

```bash
# Cloner le dépôt
git clone https://github.com/alowouodilonfrejus/christmassday.git
cd christmassday

# Installer les dépendances
npm install

# Lancer le serveur de développement
npm run dev

# Ouvrir http://localhost:5173
```

### Scripts disponibles

| Commande | Description |
|----------|-------------|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run preview` | Aperçu du build de production |

---

## 🌐 Déploiement sur Vercel

1. Connectez votre dépôt GitHub à [Vercel](https://vercel.com)
2. Importez le projet `christmassday`
3. Configurez :
   - **Framework** : Vite
   - **Build Command** : `npm run build`
   - **Output Directory** : `dist`
4. Cliquez sur **Deploy**

### Variables d'environnement (optionnel — pour Supabase)

Dans **Settings → Environment Variables** de votre projet Vercel :

| Variable | Valeur |
|----------|--------|
| `VITE_USE_SUPABASE` | `true` |
| `VITE_SUPABASE_URL` | `https://votre-projet.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `votre-clé-anonyme-publique` |

Puis **Redeploy**.

---

## 🗄️ Configuration Supabase (optionnel)

Si vous souhaitez stocker les vœux en base de données distante :

1. Créez un projet sur [Supabase](https://supabase.com)
2. Dans l'éditeur SQL, exécutez le contenu de `supabase/schema.sql`
3. Ajoutez les variables d'environnement ci-dessus sur Vercel

Sans cette configuration, les vœux sont stockés en `localStorage` (mode démo, fonctionnel mais limité à l'appareil actuel).

---

## 📖 Utilisation

### En tant qu'expéditeur
1. Allez sur le site
2. Remplissez le formulaire « Envoie un peu de magie à quelqu'un ✨ » (en bas de page)
3. Générez le lien et partagez-le (WhatsApp, Facebook, copie du lien, etc.)

### En tant que destinataire
1. Cliquez sur le lien reçu
2. Découvrez l'écran galaxie immersif
3. Cliquez sur « Ouvrir mon cadeau »
4. Lisez votre message personnalisé
5. Retournez à CHRISTMAS GALAXY pour créer vos propres vœux

---

## 📁 Structure du projet

```
christmassday/
├── api/
│   └── og.ts              # Fonction serverless Open Graph (Vercel)
├── supabase/
│   └── schema.sql         # Schéma de la base de données
├── src/
│   ├── main.tsx           # Point d'entrée React + Router
│   ├── App.tsx            # Routage principal (/ et /greeting/:id)
│   ├── index.css          # Styles globaux Tailwind
│   ├── types/
│   │   ├── christmas.ts   # Types existants (sapin, vœux, etc.)
│   │   └── greeting.ts    # Types des vœux personnalisés
│   ├── hooks/
│   │   └── useGreetings.ts# Hook de gestion des vœux
│   ├── services/
│   │   └── greetingApi.ts # Couche API (Supabase + localStorage)
│   ├── utils/
│   │   └── greetingMeta.ts# Métadonnées Open Graph
│   ├── components/
│   │   ├── greeting/
│   │   │   ├── GreetingForm.tsx           # Formulaire de création
│   │   │   ├── GreetingLanding.tsx        # Page de réception premium
│   │   │   ├── SocialShareButtons.tsx     # Modal de partage
│   │   │   └── CopyLinkButton.tsx         # Bouton copier le lien
│   │   ├── layout/          # Header, Footer
│   │   ├── sections/        # Hero, Magic, Wishes, Final
│   │   ├── three/           # Scène 3D (sapin, galaxie, effets)
│   │   └── ui/              # Composants UI (message, contrôles, son)
│   └── audio/
│       └── soundEngine.ts   # Moteur audio (cloche, explosions)
├── vercel.json            # Configuration Vercel (routage, OG)
├── vite.config.ts         # Configuration Vite
└── package.json
```

---

## 📄 Licence

Ce projet est sous licence MIT.

---

Fait avec ❤️ pour Noël 2026.