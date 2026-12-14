/**
 * Cloudflare Pages Function — capture d'email du diagnostic.
 * Route : POST /api/lead
 * Variables d'environnement : RESEND_API_KEY, RESEND_FROM, LEAD_NOTIFY_TO, PUBLIC_PRODUCT_URL
 *
 * Emplacement : `functions/` à la racine du projet (pas dans `site/`).
 * Le deploiement doit passer par Git ou Wrangler : le glisser-deposer du
 * tableau de bord ignore ce dossier.
 * À vérifier après le premier deploiement.
 */

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });

const validEmail = (e) => typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length < 200;

export async function onRequestPost(context) {
  const { request, env } = context;

  let data;
  try {
    data = await request.json();
  } catch {
    return json({ ok: false, error: "invalid_json" }, 400);
  }

  const email = (data.email || "").trim().toLowerCase();
  if (!validEmail(email)) return json({ ok: false, error: "invalid_email" }, 400);
  if (!env.RESEND_API_KEY) return json({ ok: false, error: "not_configured" }, 500);

  const score = Number.isFinite(Number(data.score)) ? Number(data.score) : null;
  const taille = typeof data.taille === "string" ? data.taille.slice(0, 20) : "";

  const send = (payload) =>
    fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

  try {
    // 1. Notification interne (nouveau lead)
    if (env.LEAD_NOTIFY_TO) {
      await send({
        from: env.RESEND_FROM || "onboarding@resend.dev",
        to: [env.LEAD_NOTIFY_TO],
        subject: `Nouveau lead — score ${score ?? "?"} % (${taille || "taille inconnue"})`,
        text: `Email : ${email}\nScore : ${score ?? "?"} %\nTaille : ${taille || "non renseignée"}`
      });
    }

    // 2. Message au prospect
    await send({
      from: env.RESEND_FROM || "onboarding@resend.dev",
      to: [email],
      subject: "Votre plan d'action — facturation électronique 2026-2027",
      text: [
        "Bonjour,",
        "",
        "Voici votre plan d'action pour la facturation électronique.",
        "",
        "1. Désigner une plateforme agréée si ce n'est pas fait : sans elle, aucune réception n'est possible.",
        "2. Tester une réception réelle avec un fournisseur qui émet déjà.",
        "3. Vérifier que votre outil de facturation peut émettre en Factur-X ou UBL.",
        "4. Cartographier vos flux : achats, ventes B2B France, ventes aux particuliers, étranger.",
        "5. Corriger les mentions obligatoires de vos modèles de facture.",
        "",
        "Le Kit complet (grille de choix, tableur, courriels, calendrier) :",
        (env.PUBLIC_PRODUCT_URL || "https://gumroad.com/l/kit-facture-electronique"),
        "",
        "— Kit Facture Électronique",
        "Information générale, ne constitue pas un conseil juridique ou fiscal.",
        "Répondre STOP pour ne plus recevoir de messages."
      ].join("\n")
    });

    return json({ ok: true });
  } catch {
    return json({ ok: false, error: "send_failed" }, 502);
  }
}
