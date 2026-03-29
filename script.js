/* ================================================================
   SENVOYAGE — script.js
   JavaScript principal (vanilla, aucune dépendance)
   ================================================================

   BUGS CORRIGÉS :
   ✅ Bouton "Réserver" : type="button" + stockage par index (plus d'ID fragile)
   ✅ Validation téléphone sénégalais corrigée (7X + 8 chiffres locaux)
   ✅ Listeners blur en doublon sur la page réservation éliminés
   ✅ Accès direct à reservation/confirmation sans données → redirection propre
   ✅ Tri des résultats sur une copie du tableau (ne mute pas le cache)
   ✅ Numéro de réservation généré avant la sauvegarde (pas après)

   AMÉLIORATIONS :
   ✅ Menu hamburger mobile avec fermeture au clic extérieur
   ✅ Tri des résultats (prix, heure, durée)
   ✅ Validation en temps réel (blur) sur chaque champ
   ✅ Feedback visuel "chargement" sur le bouton Réserver
   ✅ Indicateur vert sur les champs valides
   ✅ Prix et durées couvrant plus de trajets inter-villes
   ✅ Toast amélioré (success / error / info)
================================================================ */

'use strict';

/* ── DONNÉES ──────────────────────────────────────────────────── */

const REGIONS = [
  'Dakar', 'Thiès', 'Diourbel', 'Fatick', 'Kaolack',
  'Kaffrine', 'Kolda', 'Ziguinchor', 'Sédhiou',
  'Saint-Louis', 'Louga', 'Matam', 'Tambacounda',
  'Kédougou', 'Touba'
];

const COMPANIES = [
  { id: 'dakar-express',   name: 'Dakar Express',   type: 'Transport de luxe',        icon: '🚌', color: '#1A7A4A', bg: 'rgba(26,122,74,.12)' },
  { id: 'senegal-voyages', name: 'Sénégal Voyages', type: 'Transport inter-régional', icon: '🚍', color: '#C08000', bg: 'rgba(232,160,32,.12)' },
  { id: 'teranga-bus',     name: 'TERANGA Bus',      type: 'Bus confort',              icon: '🛻', color: '#2470A0', bg: 'rgba(52,152,219,.12)' },
  { id: 'sahel-transport', name: 'Sahel Transport', type: 'Transport économique',     icon: '🚐', color: '#B03020', bg: 'rgba(192,57,43,.12)' }
];

const BASE_PRICES = {
  'Dakar-Thiès': 4000,       'Dakar-Diourbel': 5500,  'Dakar-Fatick': 7000,
  'Dakar-Kaolack': 8500,     'Dakar-Kaffrine': 11000, 'Dakar-Touba': 8000,
  'Dakar-Saint-Louis': 12500,'Dakar-Louga': 10000,    'Dakar-Tambacounda': 19000,
  'Dakar-Ziguinchor': 21000, 'Dakar-Kolda': 19500,    'Dakar-Sédhiou': 18000,
  'Dakar-Kédougou': 23000,   'Dakar-Matam': 16000,
  'Thiès-Kaolack': 6000,     'Thiès-Saint-Louis': 9000,
  'Thiès-Diourbel': 2500,    'Kaolack-Kaffrine': 4000,
  'Saint-Louis-Louga': 4500, 'Tambacounda-Kédougou': 6000,
  'Ziguinchor-Kolda': 5000,  'Kolda-Sédhiou': 4000,
  'Louga-Saint-Louis': 4500, 'Fatick-Kaolack': 3000,
};

const BASE_DURATIONS = {
  'Dakar-Thiès': 70,         'Dakar-Diourbel': 120,  'Dakar-Fatick': 180,
  'Dakar-Kaolack': 210,      'Dakar-Kaffrine': 270,  'Dakar-Touba': 210,
  'Dakar-Saint-Louis': 270,  'Dakar-Louga': 240,     'Dakar-Tambacounda': 480,
  'Dakar-Ziguinchor': 540,   'Dakar-Kolda': 510,     'Dakar-Sédhiou': 480,
  'Dakar-Kédougou': 600,     'Dakar-Matam': 420,
  'Thiès-Kaolack': 120,      'Thiès-Saint-Louis': 150,
  'Thiès-Diourbel': 35,      'Kaolack-Kaffrine': 90,
  'Saint-Louis-Louga': 90,   'Tambacounda-Kédougou': 120,
  'Ziguinchor-Kolda': 120,   'Kolda-Sédhiou': 90,
  'Louga-Saint-Louis': 90,   'Fatick-Kaolack': 60,
};

/* ── UTILITAIRES ──────────────────────────────────────────────── */

/** Prix de base (bidirectionnel) avec fallback aléatoire */
function getBasePrice(from, to) {
  return BASE_PRICES[`${from}-${to}`] || BASE_PRICES[`${to}-${from}`]
    || Math.round((Math.random() * 14000 + 4000) / 500) * 500;
}

/** Durée de base (bidirectionnel) avec fallback aléatoire */
function getBaseDuration(from, to) {
  return BASE_DURATIONS[`${from}-${to}`] || BASE_DURATIONS[`${to}-${from}`]
    || Math.floor(Math.random() * 300 + 60);
}

/** Formate des minutes → "Xh YYmin" */
function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${String(m).padStart(2, '0')}min` : `${h}h`;
}

/** Ajoute des minutes à une heure "HH:MM" → "HH:MM" */
function addMinutes(time, mins) {
  const [h, m] = time.split(':').map(Number);
  const total  = h * 60 + m + mins;
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** Formate un nombre en FCFA */
function formatPrice(n) {
  return Number(n).toLocaleString('fr-FR') + ' FCFA';
}

/** Formate une date ISO "YYYY-MM-DD" en français long */
function formatDateFR(dateStr) {
  return new Date(dateStr + 'T00:00:00')
    .toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

/** Génère un numéro de réservation "SVG-XXXXXXX" sans ambiguïté */
function generateBookingNumber() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return 'SVG-' + Array.from({ length: 7 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

/** Sauvegarde dans localStorage avec préfixe */
function saveData(key, data) {
  try { localStorage.setItem('svg_' + key, JSON.stringify(data)); }
  catch (e) { console.warn('localStorage indisponible', e); }
}

/** Lit depuis localStorage */
function loadData(key) {
  try {
    const raw = localStorage.getItem('svg_' + key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

/** Affiche un toast temporaire */
function showToast(msg, type = '') {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    document.body.appendChild(t);
  }
  const icons = { error: '⚠️', success: '✅', '': 'ℹ️' };
  t.className = `toast${type ? ' t-' + type : ''}`;
  t.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${msg}</span>`;
  requestAnimationFrame(() => {
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3800);
  });
}

/** Injecte une valeur HTML dans un élément par id */
function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = val;
}

/* ── MENU HAMBURGER (partagé) ─────────────────────────────────── */

function initHamburger() {
  const btn  = document.getElementById('hamburger');
  const menu = document.getElementById('mobileMenu');
  if (!btn || !menu) return;

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = menu.classList.toggle('open');
    btn.classList.toggle('open', open);
  });

  document.addEventListener('click', (e) => {
    if (menu.classList.contains('open')
        && !menu.contains(e.target)
        && !btn.contains(e.target)) {
      menu.classList.remove('open');
      btn.classList.remove('open');
    }
  });
}

/* ── GÉNÉRATION DES TRAJETS ───────────────────────────────────── */

/**
 * Génère 3 à 5 trajets simulés pour une recherche donnée.
 * Les IDs sont des indices simples (0-4) pour éviter tout problème
 * de correspondance entre localStorage et DOM.
 */
function generateTrips(from, to, date, passengers) {
  const basePrice    = getBasePrice(from, to);
  const baseDuration = getBaseDuration(from, to);
  const count        = Math.floor(Math.random() * 3) + 3; // 3–5

  const allDeps = ['06:00','07:00','07:30','09:00','10:30','11:00','13:00','14:30','16:00','17:30','18:00'];
  const deps    = allDeps.sort(() => Math.random() - .5).slice(0, count).sort();
  const cos     = [...COMPANIES].sort(() => Math.random() - .5).slice(0, count);

  return cos.map((company, i) => {
    const variation = Math.random() * 0.44 - 0.07; // −7 % à +37 %
    const price     = Math.round((basePrice * (1 + variation)) / 100) * 100;
    const duration  = Math.max(30, baseDuration + Math.floor(Math.random() * 40 - 15));
    const departure = deps[i];
    const arrival   = addMinutes(departure, duration);

    const badges = [];
    if (i === 0)                                               badges.push({ label: '🏆 Meilleur prix',      cls: 'badge-green' });
    if (['dakar-express', 'teranga-bus'].includes(company.id)) badges.push({ label: '❄️ Climatisé',         cls: 'badge-blue'  });
    if (company.id === 'teranga-bus')                          badges.push({ label: '📶 WiFi',               cls: 'badge-blue'  });
    if (Math.random() > 0.55)                                  badges.push({ label: '⚡ Directo',             cls: 'badge-gold'  });
    if (Math.random() > 0.65)                                  badges.push({ label: '🔥 Places limitées',    cls: 'badge-red'   });

    return {
      /* FIX : id = index simple → correspondance fiable avec le tableau */
      id: i,
      company,
      departure, arrival, duration,
      price,
      priceTotal: price * passengers,
      passengers,
      badges, from, to, date
    };
  });
}

/* ── PAGE : ACCUEIL ───────────────────────────────────────────── */

function initHomePage() {
  const form    = document.getElementById('searchForm');
  if (!form) return;

  const fromSel = document.getElementById('from');
  const toSel   = document.getElementById('to');
  const dateInp = document.getElementById('date');
  const todayBtn= document.getElementById('todayBtn');

  /* Peuplement des listes */
  REGIONS.forEach(r => {
    fromSel.innerHTML += `<option value="${r}">${r}</option>`;
    toSel.innerHTML   += `<option value="${r}">${r}</option>`;
  });

  /* Date par défaut = aujourd'hui */
  const today = new Date().toISOString().split('T')[0];
  dateInp.value = today;
  dateInp.min   = today;

  /* Bouton "Aujourd'hui" */
  todayBtn.addEventListener('click', () => {
    dateInp.value = today;
    clearErr('date');
    showToast('Date réglée sur aujourd\'hui ✅', 'success');
  });

  /* Effacer les erreurs dès qu'on interagit */
  fromSel.addEventListener('change', () => clearErr('from'));
  toSel.addEventListener('change',   () => clearErr('to'));
  dateInp.addEventListener('change', () => clearErr('date'));

  /* Soumission */
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = fromSel.value;
    const t = toSel.value;
    const d = dateInp.value;
    const p = parseInt(document.getElementById('passengers').value, 10);

    let ok = true;
    if (!f)       { setErr('from', 'Veuillez choisir un lieu de départ.'); ok = false; } else clearErr('from');
    if (!t)       { setErr('to', 'Veuillez choisir un lieu d\'arrivée.'); ok = false;  }
    else if (t===f){ setErr('to', 'Le départ et l\'arrivée doivent être différents.'); ok = false; }
    else            clearErr('to');
    if (!d)       { setErr('date', 'Veuillez choisir une date de voyage.'); ok = false; } else clearErr('date');

    if (!ok) { showToast('Veuillez corriger les erreurs.', 'error'); return; }

    /* Sauvegarde et redirection */
    saveData('search', { from: f, to: t, date: d, passengers: p });
    window.location.href =
      `results.html?from=${encodeURIComponent(f)}&to=${encodeURIComponent(t)}&date=${d}&passengers=${p}`;
  });
}

/* Helpers erreurs accueil */
function setErr(id, msg) {
  const el = document.getElementById(id);         if (el) el.classList.add('error');
  const em = document.getElementById(id + 'Error'); if (em) { em.textContent = msg; em.classList.add('show'); }
}
function clearErr(id) {
  const el = document.getElementById(id);         if (el) el.classList.remove('error');
  const em = document.getElementById(id + 'Error'); if (em) em.classList.remove('show');
}

/* ── PAGE : RÉSULTATS ─────────────────────────────────────────── */

function initResultsPage() {
  const container = document.getElementById('tripsContainer');
  if (!container) return;

  /* Lecture des paramètres d'URL */
  const params     = new URLSearchParams(window.location.search);
  const from       = params.get('from') || '';
  const to         = params.get('to')   || '';
  const date       = params.get('date') || '';
  const passengers = parseInt(params.get('passengers'), 10) || 1;

  if (!from || !to) {
    container.innerHTML = noResultsHTML('Paramètres manquants.', 'Retournez à l\'accueil pour effectuer une recherche.');
    return;
  }

  /* Remplissage de l'en-tête */
  setEl('routeFrom',       from);
  setEl('routeTo',         to);
  setEl('routeDate',       formatDateFR(date));
  setEl('routePassengers', passengers + ' passager' + (passengers > 1 ? 's' : ''));

  /* Initialiser le tri */
  const sortSel = document.getElementById('sortSelect');
  if (sortSel) sortSel.value = 'price-asc';

  /* Skeleton loading */
  container.innerHTML = Array(4).fill(skeletonCardHTML()).join('');
  setEl('resultsCount', 'Recherche en cours…');

  setTimeout(() => {
    const trips = generateTrips(from, to, date, passengers);
    /* FIX : on sauvegarde le tableau complet pour pouvoir le retrouver par index */
    saveData('trips', trips);
    renderTrips(trips);

    /* Tri dynamique */
    if (sortSel) {
      sortSel.addEventListener('change', () => {
        /* FIX : tri sur une copie du tableau, ne mute pas le cache */
        const cached = loadData('trips') || trips;
        const sorted = [...cached];
        switch (sortSel.value) {
          case 'price-asc':    sorted.sort((a,b) => a.priceTotal - b.priceTotal); break;
          case 'price-desc':   sorted.sort((a,b) => b.priceTotal - a.priceTotal); break;
          case 'time-asc':     sorted.sort((a,b) => a.departure.localeCompare(b.departure)); break;
          case 'duration-asc': sorted.sort((a,b) => a.duration - b.duration); break;
        }
        renderTrips(sorted);
      });
    }
  }, 750);
}

/** Affiche les cartes de trajets dans #tripsContainer */
function renderTrips(trips) {
  const container = document.getElementById('tripsContainer');
  const count = trips.length;
  setEl('resultsCount', `<strong>${count} trajet${count > 1 ? 's' : ''} disponible${count > 1 ? 's' : ''}</strong> trouvé${count > 1 ? 's' : ''}`);
  container.innerHTML = trips.map(tripCardHTML).join('');
}

/** Squelette de chargement */
function skeletonCardHTML() {
  return `<div class="trip-card" style="pointer-events:none" aria-hidden="true">
    <div style="display:flex;justify-content:space-between;margin-bottom:20px;align-items:center">
      <div style="display:flex;gap:12px;align-items:center">
        <div class="skeleton" style="width:46px;height:46px;border-radius:11px"></div>
        <div>
          <div class="skeleton" style="width:130px;height:14px;margin-bottom:8px"></div>
          <div class="skeleton" style="width:80px;height:11px"></div>
        </div>
      </div>
      <div class="skeleton" style="width:90px;height:32px;border-radius:8px"></div>
    </div>
    <div class="skeleton" style="height:44px;margin-bottom:16px;border-radius:8px"></div>
    <div class="skeleton" style="height:48px;border-radius:8px"></div>
  </div>`;
}

/**
 * Génère le HTML d'une carte de trajet.
 * FIX : data-idx stocke l'index du tableau (entier),
 *       type="button" évite toute soumission de formulaire.
 */
function tripCardHTML(trip) {
  const { company, departure, arrival, duration, price, priceTotal, passengers, badges, id } = trip;
  const badgesHTML = badges.map(b => `<span class="badge ${b.cls}">${b.label}</span>`).join('');
  const ppLabel    = passengers > 1
    ? ` <span style="font-size:.72rem;color:var(--text-muted);font-weight:400">× ${passengers} pers.</span>`
    : '';

  return `
  <div class="trip-card">
    <div class="trip-top">
      <div class="company-badge">
        <div class="company-icon" style="background:${company.bg};color:${company.color}">${company.icon}</div>
        <div>
          <div class="company-name">${company.name}</div>
          <div class="company-type">${company.type}</div>
        </div>
      </div>
      <div class="trip-price">
        <div class="price-amount">${formatPrice(priceTotal)}${ppLabel}</div>
        <div class="price-per-pax">par personne : ${formatPrice(price)}</div>
      </div>
    </div>

    <div class="trip-timeline">
      <div class="time-point">
        <div class="time-hour">${departure}</div>
        <div class="time-city">${trip.from}</div>
      </div>
      <div class="timeline-bar">
        <div class="timeline-line"></div>
        <div class="timeline-duration">⏱ ${formatDuration(duration)}</div>
      </div>
      <div class="time-point">
        <div class="time-hour">${arrival}</div>
        <div class="time-city">${trip.to}</div>
      </div>
    </div>

    ${badgesHTML ? `<div class="trip-badges">${badgesHTML}</div>` : ''}

    <button type="button" class="btn-reserve" data-idx="${id}" onclick="onReserve(this)">
      Réserver ce trajet →
    </button>
  </div>`;
}

/**
 * Gestion du clic "Réserver".
 * FIX : type="button" dans le HTML + fonction globale = 0 risque de soumission.
 * On stocke l'INDEX du trajet, pas un ID fragile.
 */
function onReserve(btn) {
  const idx    = parseInt(btn.getAttribute('data-idx'), 10);
  const trips  = loadData('trips');

  if (!trips || trips[idx] === undefined) {
    showToast('Trajet introuvable. Veuillez relancer la recherche.', 'error');
    return;
  }

  /* Feedback visuel court */
  btn.disabled = true;
  const orig = btn.innerHTML;
  btn.innerHTML = '<span>⏳</span> Chargement…';

  setTimeout(() => {
    saveData('selectedTrip', trips[idx]);
    window.location.href = 'reservation.html';
  }, 300);
}

/** HTML affiché quand il n'y a pas de résultats */
function noResultsHTML(title, desc) {
  return `
  <div class="no-results">
    <div class="nr-icon">🔍</div>
    <h3>${title}</h3>
    <p>${desc}</p>
    <a href="index.html" class="btn-go-home">← Retour à l'accueil</a>
  </div>`;
}

/* ── PAGE : RÉSERVATION ───────────────────────────────────────── */

function initReservationPage() {
  const form = document.getElementById('reservationForm');
  if (!form) return;

  /* FIX : redirection si pas de trajet sélectionné */
  const trip = loadData('selectedTrip');
  if (!trip) {
    showToast('Veuillez d\'abord choisir un trajet.', 'error');
    setTimeout(() => { window.location.href = 'index.html'; }, 1500);
    return;
  }

  /* Remplissage du récapitulatif */
  setEl('recapFrom',      trip.from);
  setEl('recapTo',        trip.to);
  setEl('recapCompany',   `${trip.company.icon} ${trip.company.name}`);
  setEl('recapDate',      formatDateFR(trip.date));
  setEl('recapHoraires',  `${trip.departure} → ${trip.arrival} (${formatDuration(trip.duration)})`);
  setEl('recapPassengers',trip.passengers + ' passager' + (trip.passengers > 1 ? 's' : ''));
  setEl('recapPrice',     formatPrice(trip.price) + ' / pers.');
  setEl('recapTotal',     formatPrice(trip.priceTotal));

  /* Remplissage du header */
  setEl('resFrom', trip.from);
  setEl('resTo',   trip.to);

  /* FIX : validation en temps réel (blur) — handlers stockés pour éviter les doublons */
  const blurHandlers = {};
  ['firstName', 'lastName', 'phone'].forEach(id => {
    blurHandlers[id] = () => validateField(id);
    document.getElementById(id).addEventListener('blur', blurHandlers[id]);
  });

  /* Soumission */
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v1 = validateField('firstName');
    const v2 = validateField('lastName');
    const v3 = validateField('phone');
    if (!v1 || !v2 || !v3) {
      showToast('Veuillez corriger les erreurs.', 'error');
      return;
    }

    const booking = {
      /* FIX : numéro généré ici, avant la sauvegarde */
      number:    generateBookingNumber(),
      passenger: {
        firstName: document.getElementById('firstName').value.trim(),
        lastName:  document.getElementById('lastName').value.trim(),
        phone:     document.getElementById('phone').value.trim()
      },
      trip,
      createdAt: new Date().toISOString()
    };

    saveData('booking', booking);
    window.location.href = 'confirmation.html';
  });
}

/**
 * Valide un champ du formulaire de réservation.
 * Retourne true si valide.
 * FIX : regex téléphone sénégalais corrigée :
 *   - Local     : 7X + 8 chiffres (9 chiffres au total)
 *   - Intl +221 : +221 + 7X + 8 chiffres
 *   - Intl 00221: 00221 + 7X + 8 chiffres
 */
function validateField(id) {
  const el  = document.getElementById(id);
  const em  = document.getElementById(id + 'Error');
  const val = el ? el.value.trim() : '';
  let msg   = '';

  switch (id) {
    case 'firstName':
      if (!val)          msg = 'Le prénom est requis.';
      else if (val.length < 2) msg = 'Minimum 2 caractères.';
      break;
    case 'lastName':
      if (!val)          msg = 'Le nom est requis.';
      else if (val.length < 2) msg = 'Minimum 2 caractères.';
      break;
    case 'phone': {
      const clean = val.replace(/[\s\-\.]/g, '');
      const local = /^7[0-9]{8}$/.test(clean);
      const intl  = /^(\+221|00221)7[0-9]{8}$/.test(clean);
      if (!val)        msg = 'Le numéro de téléphone est requis.';
      else if (!local && !intl) msg = 'Format invalide. Ex : 77 123 45 67';
      break;
    }
  }

  if (el) {
    el.classList.toggle('error', !!msg);
    el.classList.toggle('valid', !msg && val.length > 0);
  }
  if (em) {
    em.textContent = msg;
    em.classList.toggle('show', !!msg);
  }
  return !msg;
}

/* ── PAGE : CONFIRMATION ──────────────────────────────────────── */

function initConfirmationPage() {
  /* FIX : redirection si pas de réservation */
  const booking = loadData('booking');
  if (!booking) {
    document.querySelector('.confirmation-container').innerHTML = noResultsHTML(
      'Aucune réservation trouvée.',
      'Revenez à l\'accueil pour effectuer une nouvelle recherche.'
    );
    return;
  }

  const { number, passenger, trip } = booking;

  setEl('confirmNumber',    number);
  setEl('confirmPassenger', `${passenger.firstName} ${passenger.lastName}`);
  setEl('confirmPhone',     passenger.phone);
  setEl('confirmFrom',      trip.from);
  setEl('confirmTo',        trip.to);
  setEl('confirmCompany',   `${trip.company.icon} ${trip.company.name}`);
  setEl('confirmHoraires',  `${trip.departure} → ${trip.arrival}`);
  setEl('confirmDate',      formatDateFR(trip.date));
  setEl('confirmPassengers',trip.passengers + ' passager' + (trip.passengers > 1 ? 's' : ''));
  setEl('confirmTotal',     formatPrice(trip.priceTotal));

  /* Confetti */
  launchConfetti();

  /* Bouton nouvelle recherche — nettoie le localStorage */
  const btn = document.getElementById('newSearchBtn');
  if (btn) {
    btn.addEventListener('click', () => {
      ['search', 'trips', 'selectedTrip', 'booking'].forEach(k => {
        localStorage.removeItem('svg_' + k);
      });
      window.location.href = 'index.html';
    });
  }
}

/** Animation confetti */
function launchConfetti() {
  const wrap = document.getElementById('confettiWrap');
  if (!wrap) return;
  wrap.innerHTML = '';
  const colors = ['#E8A020','#1A7A4A','#C0392B','#F5C35A','#2CA065','#FFFFFF','#3498DB'];
  for (let i = 0; i < 70; i++) {
    const el   = document.createElement('div');
    el.className = 'confetti-piece';
    const size = (Math.random() * 9 + 5).toFixed(1);
    el.style.cssText = `
      left:${(Math.random() * 102).toFixed(1)}vw;
      background:${colors[Math.floor(Math.random() * colors.length)]};
      width:${size}px; height:${size}px;
      border-radius:${Math.random() > .45 ? '50%' : '3px'};
      animation-duration:${(Math.random() * 2.2 + 1.6).toFixed(2)}s;
      animation-delay:${(Math.random() * 1.4).toFixed(2)}s;
    `;
    wrap.appendChild(el);
  }
}

/* ── INITIALISATION ───────────────────────────────────────────── */

document.addEventListener('DOMContentLoaded', () => {
  /* Détection de la page via data-page="..." sur <body> */
  const page = document.body.dataset.page;
  switch (page) {
    case 'home':         initHomePage();         break;
    case 'results':      initResultsPage();      break;
    case 'reservation':  initReservationPage();  break;
    case 'confirmation': initConfirmationPage(); break;
  }
  /* Menu hamburger présent sur toutes les pages */
  initHamburger();
});
