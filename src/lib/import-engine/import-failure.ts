type Failure = {
  status?: string;
  reason?: string;
  stage?: string | undefined;
  httpStatus?: number | undefined;
  platform?: string;
  source?: string;
};

/** Both import screens report the same server evidence, without raw responses or URLs. */
export function importFailureText(failure: Failure, french: boolean) {
  const status = failure.reason ?? failure.status;
  if (status === "authorization_required")
    return french
      ? "L’import URL n’est pas activé dans cet environnement. Ouvre la Preview TEST à jour."
      : "URL import is unavailable in this environment. Open the current TEST Preview.";
  if (status === "limited") return french ? "Réessaie dans une minute." : "Try again in a minute.";
  const source = failure.source ?? failure.platform;
  const name =
    source === "booking"
      ? "Booking"
      : source === "airbnb"
        ? "Airbnb"
        : french
          ? "Le site source"
          : "The source website";
  const http = failure.httpStatus ? ` (HTTP ${failure.httpStatus})` : "";
  if (failure.stage === "challenge")
    return french
      ? `${name} renvoie une vérification anti-robot${http}. Aucun livret n’a été importé. Tu peux fournir le texte de ton annonce.`
      : `${name} returned an anti-bot check${http}. No guide was imported. You can provide your listing text.`;
  if (failure.stage === "provider")
    return french
      ? `Le service de récupération n’a pas obtenu de page exploitable${http}. Tu peux fournir le texte de ton annonce.`
      : `The retrieval service did not obtain a usable page${http}. You can provide your listing text.`;
  if (failure.stage === "content")
    return french
      ? `La réponse de ${name} ne contient pas d’annonce de logement exploitable. Tu peux fournir le texte de ton annonce.`
      : `The response from ${name} does not contain a usable property listing. You can provide your listing text.`;
  if (failure.stage === "http")
    return french
      ? `${name} ne fournit pas de page exploitable${http}. Tu peux fournir le texte de ton annonce.`
      : `${name} did not provide a usable page${http}. You can provide your listing text.`;
  if (failure.stage === "robots")
    return french
      ? `Les règles d’accès de ${name} n’ont pas pu être validées pour cette page. Tu peux fournir le texte de ton annonce.`
      : `Access rules for ${name} could not be validated for this page. You can provide your listing text.`;
  return french
    ? "Ce lien n’a pas pu être lu. Tu peux coller le texte de l’annonce."
    : "This link could not be read. You can paste the listing text.";
}
