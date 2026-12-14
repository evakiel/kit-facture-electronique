/* ============================================================
   Diagnostic facturation électronique — moteur côté client
   Aucun appel réseau : les réponses ne quittent pas le navigateur.
   ============================================================ */

/* Lien produit : une seule valeur à changer après création du produit Gumroad. */
const PRODUCT_URL = "https://gumroad.com/l/kit-facture-electronique";

const QUESTIONS = [
  {
    id: "taille",
    title: "Quelle est la taille de votre entreprise ?",
    help: "La catégorie est appréciée par SIREN. Elle fixe votre date d'obligation d'émission.",
    options: [
      { value: "micro", label: "Micro-entreprise ou TPE (moins de 10 salariés)", points: 0, gap: "" },
      { value: "pme", label: "PME (10 à 249 salariés)", points: 0, gap: "" },
      { value: "eti", label: "ETI ou grande entreprise", points: 0, gap: "" }
    ]
  },
  {
    id: "pdp",
    title: "Avez-vous désigné une plateforme agréée (PDP) ?",
    help: "Depuis le 1er septembre 2026, la réception passe obligatoirement par une plateforme agréée.",
    options: [
      { value: "oui", label: "Oui, la plateforme est en service", points: 25, gap: "" },
      { value: "encours", label: "La démarche est lancée, pas terminée", points: 12, gap: "Finaliser la mise en service de la plateforme agréée : signature, paramétrage, test." },
      { value: "non", label: "Non, rien n'est engagé", points: 0, gap: "Désigner une plateforme agréée : c'est le point de départ, tout le reste en dépend." }
    ]
  },
  {
    id: "reception",
    title: "Avez-vous déjà reçu une facture électronique d'un fournisseur ?",
    help: "Une réception réussie prouve que votre adressage fonctionne.",
    options: [
      { value: "oui", label: "Oui, au moins une", points: 15, gap: "" },
      { value: "non", label: "Non, aucune à ce jour", points: 0, gap: "Tester la réception réelle avec un fournisseur qui émet déjà (énergie, télécom, matériel)." }
    ]
  },
  {
    id: "annuaire",
    title: "Savez-vous comment vos fournisseurs vous adresseront leurs factures ?",
    help: "Vos coordonnées de réception doivent être publiées et connues de vos fournisseurs.",
    options: [
      { value: "oui", label: "Oui, notre adresse de réception est publiée", points: 15, gap: "" },
      { value: "non", label: "Non, nous n'avons pas vérifié", points: 0, gap: "Vérifier votre identifiant de réception et le communiquer à vos fournisseurs principaux." }
    ]
  },
  {
    id: "emission",
    title: "Votre outil de facturation peut-il émettre au format structuré ?",
    help: "Formats acceptés : Factur-X, UBL ou CII. Un PDF simple ne suffit pas.",
    options: [
      { value: "oui", label: "Oui, l'option existe déjà", points: 15, gap: "" },
      { value: "inconnu", label: "Je ne sais pas", points: 5, gap: "Interroger votre éditeur : option de conformité incluse, coût par facture, connecteur vers une plateforme agréée." },
      { value: "non", label: "Non, ou aucun outil dédié", points: 0, gap: "Choisir un outil d'émission conforme, ou activer l'option chez votre éditeur actuel." }
    ]
  },
  {
    id: "flux",
    title: "Avez-vous listé vos flux de facturation ?",
    help: "Achats, ventes, particuliers, étranger : chaque flux n'a pas la même obligation.",
    options: [
      { value: "oui", label: "Oui, la liste est faite", points: 15, gap: "" },
      { value: "non", label: "Non, pas encore", points: 0, gap: "Cartographier les flux : ce qui relève de l'e-invoicing, de l'e-reporting, ou de rien." }
    ]
  },
  {
    id: "clients",
    title: "Facturez-vous des clients professionnels établis en France ?",
    help: "C'est ce qui déclenche l'obligation d'émission en 2027.",
    options: [
      { value: "oui", label: "Oui, une part significative", points: 0, gap: "" },
      { value: "peu", label: "Quelques-uns seulement", points: 0, gap: "" },
      { value: "non", label: "Non, uniquement des particuliers ou l'étranger", points: 0, gap: "" }
    ]
  },
  {
    id: "mentions",
    title: "Maîtrisez-vous les mentions obligatoires du nouveau format ?",
    help: "SIREN du client, adresse de livraison, TVA, type d'opération, données de paiement.",
    options: [
      { value: "oui", label: "Oui", points: 15, gap: "" },
      { value: "non", label: "Non, ou partiellement", points: 0, gap: "Reprendre la liste des mentions et corriger vos modèles de facture avant l'émission." }
    ]
  }
];

const BANDS = [
  { min: 0, title: "Non conforme", text: "Votre entreprise ne peut pas encore recevoir de factures électroniques de façon fiable. Chaque jour qui passe augmente le risque de blocage de paiement." },
  { min: 40, title: "Partiellement prêt", text: "Le socle existe, mais des maillons manquent. Corrigez-les maintenant : l'émission de 2027 se prépare en amont, pas en septembre." },
  { min: 75, title: "Prêt", text: "Votre dispositif tient. Il reste à verrouiller les flux particuliers et l'e-reporting." }
];

const DEADLINES = {
  micro: "Réception obligatoire depuis le 1er septembre 2026. Émission et e-reporting au plus tard le 1er septembre 2027.",
  pme: "Réception obligatoire depuis le 1er septembre 2026. Émission et e-reporting au plus tard le 1er septembre 2027.",
  eti: "Réception et émission obligatoires depuis le 1er septembre 2026. L'e-reporting est également en vigueur."
};

const state = {};
let step = 0;

const $ = (id) => document.getElementById(id);
const quizCard = $("quiz-card");
const resultCard = $("result");
const body = $("quiz-body");
const bar = $("bar").firstElementChild;
const stepLabel = $("step-label");
const backBtn = $("back");

function maxPoints() {
  return QUESTIONS.reduce((sum, q) => sum + Math.max(...q.options.map((o) => o.points)), 0);
}

function render() {
  const q = QUESTIONS[step];
  bar.style.width = `${(step / QUESTIONS.length) * 100}%`;
  stepLabel.textContent = `Question ${step + 1} sur ${QUESTIONS.length}`;
  $("bar").setAttribute("aria-valuenow", String(Math.round((step / QUESTIONS.length) * 100)));
  backBtn.disabled = step === 0;

  body.innerHTML = `
    <h2 class="q-title">${q.title}</h2>
    <p class="q-help">${q.help}</p>
    <div class="options" role="radiogroup" aria-label="${q.title}">
      ${q.options.map((o) => `
        <button type="button" class="option${state[q.id] === o.value ? " selected" : ""}"
                role="radio" aria-checked="${state[q.id] === o.value}" data-value="${o.value}">
          <span class="dot"></span><span>${o.label}</span>
        </button>`).join("")}
    </div>`;

  body.querySelectorAll(".option").forEach((btn) => {
    btn.addEventListener("click", () => {
      state[q.id] = btn.dataset.value;
      if (step < QUESTIONS.length - 1) { step++; render(); }
      else { showResult(); }
    });
  });
}

function compute() {
  let score = 0;
  const gaps = [];
  QUESTIONS.forEach((q) => {
    const opt = q.options.find((o) => o.value === state[q.id]);
    if (!opt) return;
    score += opt.points;
    if (opt.gap) gaps.push({ text: opt.gap, lost: Math.max(...q.options.map((o) => o.points)) - opt.points });
  });
  gaps.sort((a, b) => b.lost - a.lost);
  return { percent: Math.round((score / maxPoints()) * 100), gaps: gaps.map((g) => g.text) };
}

function showResult() {
  const { percent, gaps } = compute();
  quizCard.classList.add("hidden");
  resultCard.classList.remove("hidden");
  $("score").textContent = `${percent} %`;
  $("score").className = "score " + (percent >= 75 ? "ok" : percent >= 40 ? "mid" : "bad");
  const band = [...BANDS].reverse().find((b) => percent >= b.min);
  $("band-title").textContent = band.title;
  $("band-text").textContent = band.text;

  const deadline = DEADLINES[state.taille] || DEADLINES.micro;
  const list = $("gaps");
  list.innerHTML = "";
  if (!gaps.length) {
    const li = document.createElement("li");
    li.textContent = "Aucun manquement détecté. Vérifiez chaque année la liste des plateformes agréées.";
    list.appendChild(li);
  } else {
    gaps.forEach((g) => {
      const li = document.createElement("li");
      li.textContent = g;
      list.appendChild(li);
    });
  }
  const li = document.createElement("li");
  li.className = "deadline-item";
  li.textContent = `Échéance : ${deadline}`;
  list.appendChild(li);

  resultCard.scrollIntoView({ behavior: "smooth", block: "start" });
}

function restart() {
  Object.keys(state).forEach((k) => delete state[k]);
  step = 0;
  resultCard.classList.add("hidden");
  quizCard.classList.remove("hidden");
  render();
  quizCard.scrollIntoView({ behavior: "smooth", block: "start" });
}

backBtn.addEventListener("click", () => { if (step > 0) { step--; render(); } });
$("restart").addEventListener("click", restart);

/* --- Formulaire email : POST vers la fonction Cloudflare Pages --- */
$("lead-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("form-msg");
  const email = $("email").value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    msg.textContent = "Vérifiez l'adresse email.";
    msg.className = "form-msg err";
    return;
  }
  msg.textContent = "Envoi…";
  msg.className = "form-msg";
  try {
    const res = await fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, score: compute().percent, taille: state.taille || "" })
    });
    if (!res.ok) throw new Error("http");
    msg.textContent = "C'est envoyé. Vérifiez votre boîte de réception (et les indésirables).";
    msg.className = "form-msg ok";
    e.target.reset();
  } catch (err) {
    msg.textContent = "L'envoi n'a pas abouti. Réessayez dans un instant.";
    msg.className = "form-msg err";
  }
});

/* --- Lien produit unique pour tous les boutons --- */
document.querySelectorAll("[data-product-link]").forEach((a) => { a.href = PRODUCT_URL; });

render();
