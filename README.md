# 🧠 Quiz Famille

Une plateforme de quiz quotidien pour la maison, pensée pour un **écran tactile**.
Chaque jour, **3 questions** de culture générale ; chacun·e joue, marque des points,
et le·la champion·ne du mois gagne un **cadeau** 🎁.

**🌐 Le site : https://chloeplanas34-creator.github.io/quiz-famille/**

## Comment ça marche

- **🎮 Jouer** — chaque membre choisit son profil et répond aux 3 questions du jour.
  - Bonne réponse : **5 pts** (réglable)
  - **Bonus rapidité** : plus on répond vite, plus on gagne de points
  - **Bonus série** : des points en plus pour chaque bonne réponse d'affilée
- **🏆 Scores** — le classement du mois en cours et le cadeau à gagner.
- **🛠️ Construction** — ajouter les joueurs, créer les questions, définir le cadeau et le barème.

## Où sont stockées les données ?

Tout est enregistré **dans le navigateur de l'appareil** (`localStorage`).
Rien n'est envoyé sur internet. Les scores vivent donc sur l'écran tactile où l'on joue.

> 💡 Pour ne rien perdre : onglet **Construction → Maintenance → Exporter** crée un
> fichier de sauvegarde que l'on peut ré-importer plus tard.

## Utilisation en local

Ouvrir simplement `index.html` dans un navigateur (double-clic), ou le publier sur
GitHub Pages.

## Installer comme une appli (PWA)

Le site est une **Progressive Web App** : il s'installe comme une vraie appli et
**fonctionne hors-ligne**.

- **Android / Chrome** : un bouton « 📲 Installer l'appli » apparaît en haut ; sinon
  menu ⋮ → « Installer l'application » / « Ajouter à l'écran d'accueil ».
- **iPhone / iPad (Safari)** : bouton Partager → « Sur l'écran d'accueil ».
- **Ordinateur (Chrome/Edge)** : icône d'installation dans la barre d'adresse.

Une fois installée : icône dédiée, ouverture en **plein écran** (sans barre de
navigateur) et accès **sans connexion** — parfait pour un écran tactile à la maison.

---

Projet statique — HTML / CSS / JavaScript, sans dépendance.
