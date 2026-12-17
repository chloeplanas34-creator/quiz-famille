# 🧠 Quiz Famille

Une plateforme de quiz quotidien pour la maison, pensée pour un **écran tactile**.
Chaque jour, **3 questions** de culture générale ; chacun·e joue, marque des points,
et le·la champion·ne du mois gagne un **cadeau** 🎁.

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

## Astuce écran tactile

Ajoutez la page à l'écran d'accueil de la tablette (« Ajouter à l'écran d'accueil »)
pour l'ouvrir en plein écran comme une appli.

---

Projet statique — HTML / CSS / JavaScript, sans dépendance.
