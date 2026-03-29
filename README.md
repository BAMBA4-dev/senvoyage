# 🦁 SENVOYAGE — Transport inter-régional au Sénégal

> Plateforme de simulation de réservation de transport entre les régions du Sénégal.

---

## 📋 Présentation

**SENVOYAGE** est une application web statique simulant un système de réservation de transport inter-régional au Sénégal. Elle permet de rechercher des trajets, comparer des offres de compagnies fictives, remplir un formulaire passager et obtenir une confirmation avec numéro de réservation.

---

## ✅ Fonctionnalités

| Fonctionnalité | Détail |
|---|---|
| Recherche de trajet | 15 régions sénégalaises, date, nb. passagers |
| Simulation de trajets | 3 à 5 résultats aléatoires et réalistes |
| Tri des résultats | Prix ↑↓, heure de départ, durée |
| Réservation | Formulaire avec validation en temps réel |
| Confirmation | Numéro `SVG-XXXXXXX` généré aléatoirement |
| Design responsive | Mobile, tablette, desktop |
| Menu hamburger | Navigation mobile fluide |
| Toasts | Notifications succès / erreur / info |
| Animation confetti | Sur la page de confirmation |

---

## 🐛 Bugs corrigés (v2)

1. **Bouton "Réserver" inactif** → `type="button"` + fonction globale `onReserve()`
2. **Validation téléphone incorrecte** → Regex sénégalaise corrigée (`7X + 8 chiffres`)
3. **Listeners en doublon** → Les handlers `blur` ne s'accumulent plus
4. **Accès direct sans données** → Redirection automatique vers l'accueil
5. **Tri mutant le tableau** → Tri sur une copie `[...trips]`
6. **IDs de trajets fragiles** → Remplacement par des indices simples

---

## 🛠️ Technologies

- **HTML5** — Structure sémantique, 4 pages
- **CSS3** — Variables CSS, Grid, Flexbox, animations, responsive
- **JavaScript ES6+** — Vanilla, aucune dépendance
- **localStorage** — Persistance des données entre pages

---

## 📁 Structure

```
senvoyage/
├── index.html          ← Accueil + formulaire de recherche
├── results.html        ← Résultats + tri
├── reservation.html    ← Formulaire passager + récapitulatif
├── confirmation.html   ← Confirmation + numéro de réservation
├── style.css           ← Tous les styles
├── script.js           ← Toute la logique JS
└── README.md
```

---

## 🚀 Lancement

### Option 1 — Ouvrir directement
Double-cliquez sur `index.html`.  
⚠️ Certains navigateurs bloquent `localStorage` en `file://` → utiliser un serveur local.

### Option 2 — Serveur local Python
```bash
cd senvoyage/
python3 -m http.server 8080
# → http://localhost:8080
```

### Option 3 — VS Code Live Server
Clic droit sur `index.html` → **Open with Live Server**

### Option 4 — Node.js
```bash
npx serve .
```

---

## 🎨 Palette de couleurs

| Nom | Hex | Utilisation |
|---|---|---|
| Teranga Gold | `#E8A020` | Accents, prix, bouton Réserver |
| Savane Green | `#1A7A4A` | Bouton principal, confirmation |
| Flamme Red   | `#C0392B` | Alertes, badges urgents |
| Deep Night   | `#0D1B2A` | Navbar, fond hero |
| Mist         | `#F4F7FA` | Fond général |

---

*🇸🇳 Teranga — fait avec ❤️*
