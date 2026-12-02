# Booking — comparaison locale / Vercel du 2 décembre 2026

## Décision

Le critère de génération d'un véritable livret Booking depuis la Preview distante n'est pas atteint. La réponse distante identifie maintenant explicitement un challenge AWS WAF. Aucun changement de comportement des importeurs Airbnb ou Booking n'a été livré durant cette mission. Une sonde de lecture TEST a été ajoutée pour mesurer la différence sans modifier leurs parcours.

## Résultats réellement mesurés

Même cible : https://www.booking.com/hotel/fr/negresco.fr.html
Même requête robots : https://www.booking.com/robots.txt
Même profil de requête que l'importeur : User-Agent HostBuddyBot/1.0 (+import a la demande du proprietaire), aucun cookie, aucun jeton de challenge, délai robots 5 secondes, limite 256 000 octets, validation DNS et adresses privées existante.

| Étape | Environnement local | Vercel TEST |
| --- | --- | --- |
| Node | v24.15.0 | v24.22.3 |
| robots HTTP | 200 | 202 |
| Type | text/plain | text/html; charset=UTF-8 |
| Server | AmazonS3 | CloudFront |
| x-amzn-waf-action | absent | challenge |
| Corps robots | 40 136 octets | 0 octet |
| Règles utilisables | Oui, annonce permise par le texte reçu | Non |
| Durée robots | 142 ms | 48 ms |
| Requête directe vers l'annonce | Effectuée après règles valides | Non effectuée |
| Annonce directe | HTTP 202, text/html, 3 962 octets, marqueurs anti-robot, zéro JSON-LD | Arrêt avant cette étape |
| Connecteur simple existant | HTTP fournisseur 200 et cible 200 | Non appelé après le challenge robots |

Le connecteur local a été réévalué une fois le 2 décembre après réception de règles robots normales. Sans clé ni authentification de compte, proxy basic uniquement, pas de retry, actions navigateur ou option enhanced. Résultat réel : Hotel Le Negresco, Nice, 448 792 caractères HTML, 31 014 caractères markdown, 20 références d'images, 8 716 ms. Les contenus bruts ne sont pas conservés dans le dépôt. La présence de références ne valide pas les droits de réutilisation des photos.

Les différences de version Node sont mesurées. Aucune causalité liée à ces versions n'est démontrée. La réception d'une réponse HTTP avec un en-tête WAF explicite situe le refus au niveau de la protection source. Une panne DNS ou TLS n'explique pas cette réponse observée.

Le champ challengeMarkers de la sonde analyse seulement le corps. Il est faux sur Vercel parce que le corps est vide. L'en-tête wafAction=challenge constitue ici le signal décisif.

La [documentation officielle AWS WAF](https://docs.aws.amazon.com/waf/latest/APIReference/API_ChallengeAction.html) décrit précisément cette combinaison HTTP 202 et x-amzn-waf-action: challenge comme une vérification qui bloque l'accès à la destination lorsque le jeton attendu manque ou n'est pas valide. Aucun jeton de ce type n'a été obtenu, transféré ou fabriqué.

## Cinq perspectives

| Perspective | Résultat et décision |
| --- | --- |
| Architecte | Une seule sonde dans l'application existante, exécutée localement et sur Vercel. Aucune nouvelle infrastructure ni changement du moteur. |
| Développeur | Statuts, types, tailles, empreintes et en-tête WAF reçus sont enregistrés. La première frontière distante en défaut est robots.txt. |
| Simplificateur | Conserver les protections et l'arrêt au challenge. Une modification du parseur ne produit pas les données que la source ne transmet pas. |
| Contradicteur | Les quatre succès locaux historiques ne valident pas Vercel. Le succès local courant utilise Firecrawl ; le HTTP direct local reçoit lui aussi une page anti-robot sur l'annonce. |
| Directeur produit | Aucun surcoût, compte prospect supplémentaire, délai de retries ou contournement ajouté. La promesse Booking distante demeure non validée. |

## Voies examinées dans les accès disponibles

1. HTTP direct existant : refus anti-robot confirmé.
2. Connecteur Firecrawl existant : succès local courant, mais le contrôle robots échoue depuis Vercel avant cet appel. Le déplacer pour éluder ce challenge n'a pas été effectué. La [documentation Scrape](https://docs.firecrawl.dev/api-reference/endpoint/scrape) ne fournit pas, à elle seule, une garantie d'autorisation d'accès Booking.
3. Connecteur autorisé configuré : aucune variable Booking ou Firecrawl présente dans les métadonnées des variables du projet TEST. Aucune valeur privilégiée lue ou affichée.

Aucune solution gratuite, autorisée et opérationnelle de bout en bout n'a été démontrée avec les accès actuels. Pour poursuivre utilement, il faut une voie de récupération qui autorise effectivement les requêtes serveur et fournisse les données sans contourner le challenge. Aucun accord externe ni coût n'a été engagé dans cette mission.

## Recette distante

- Version de diagnostic READY : https://nona-concierge-test-20261020-g1t47mja0.vercel.app/
- Déploiement staging : dpl_An5WEBohDQ4pPeTk6tAwZv39Lubp.
- Code : cd51b6f, branche work/nona-commercial-beta.
- Projet : prj_JNddG5i5NkQyvQI83Blh7X02GVzV.
- Protection SSO maintenue et vérifiée.
- Lecture de la sonde et test de la homepage dans la session navigateur déjà autorisée.
- Import réel Le Negresco depuis le champ de la homepage. Résultat visible : règles d'accès Booking non validées. Aucun livret Booking généré.
- Aucun succès mobile ou gestionnaire Booking supplémentaire déclaré.

La route de diagnostic /api/booking-network-test ne reçoit aucun paramètre et ne permet aucune URL arbitraire. Elle utilise une cible de comparaison fixe, indépendante des adaptateurs génériques de production. Elle est inactive hors du projet TEST en Preview, sans cache et limitée à une exécution par 30 secondes et par instance. Elle ne contient pas de secret et ne renvoie ni contenu source ni donnée utilisateur. Elle ne fait pas partie du parcours produit.

## Préservation et contrôles

- Aucun changement des fichiers url-source.server.ts, firecrawl.server.ts, airbnb-visible.ts, photo-candidates.ts ou des composants du téléphone dans cette mission.
- Les seuls ajouts applicatifs sont la sonde, sa route TEST et son enregistrement généré.
- Vitest : 769 réussis, 4 ignorés.
- Tests Node : 23 réussis, 1 ignoré, après réexécution autorisée à la suite d'un refus EACCES de connexion locale dans l'environnement restreint.
- TypeScript et lint des nouveaux fichiers : réussis.
- Builds local et Vercel : réussis.
- Modification préexistante de scripts/validation/beta-security.ps1 préservée.
- Aucun Lovable, paiement, abonnement ou changement de production. Bêta fermée.

## Preuves hors Git

output/nona-commercial-browser-tools/ :
- booking-local-network-20261202.json
- booking-vercel-network-20261202.json
- booking-provider-current-20261202.json

Le script booking-remote-compare-20261202.mjs a été préparé, mais n'a pas été exécuté. La vérification distante ci-dessus a été réalisée dans le navigateur connecté. Aucune capture Playwright issue de ce script n'est déclarée comme disponible.

