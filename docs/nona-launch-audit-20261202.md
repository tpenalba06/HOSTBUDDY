# NONA — audit final avant lancement commercial

Date : 2 décembre 2026. Reprise de `8fa1255`. Audit exclusivement DEV/TEST.

## Verdict

**Bêta privée supervisée : NON, aujourd'hui.**
**Lancement commercial public : NON, aujourd'hui.**

Un P0 de confidentialité est effectivement reproduit. Un mot de passe Wi-Fi fictif placé dans une rubrique puis publié est retourné par le RPC public anonyme du livret. Ce chemin est distinct du séjour privé, dont les cinq scénarios HTTP passent en local contre Supabase TEST.

Les marqueurs du test ont été retirés, les livrets restaurés et les liens de recette révoqués. Aucune donnée réelle n'a servi au test. Aucune fuite entre organisations n'a été observée sur les catégories API exercées.

Booking est une limite P2 documentée, pas un blocage de lancement à lui seul. Aucun nouveau chantier Booking.

## Périmètre et niveaux de preuve

- Référence Git initiale : `8fa1255`, branche isolée `work/nona-commercial-beta`.
- Correctifs applicatifs : `7856acc`.
- Preview des correctifs : https://nona-concierge-test-20261020-pi7t8zga9.vercel.app/
- Déploiement : `dpl_AedxSvEwJ99UQUjpXcdrh8f6bK2K`, READY, staging, projet `prj_JNddG5i5NkQyvQI83Blh7X02GVzV`.
- Supabase réel : `mhhtnqfdkyudwyqlmnce`, ACTIVE_HEALTHY, eu-west-1, offre Free.
- Protection SSO Vercel conservée. Aucun accès public de bêta ouvert.
- Les parcours gestionnaire et les cinq réponses HTTP de séjour ont été testés sur l'application locale contre le véritable backend TEST. Ce ne sont ni des mocks ni une validation des mêmes parcours sur Vercel.
- La homepage et le téléphone de la Preview ont été manipulés dans le navigateur déjà authentifié auprès de Vercel.
- Sur la nouvelle Preview `pi7t8zga9`, le formulaire espagnol, le retour au français et un import texte ont été vérifiés : arrivée à 16 h dans « Mon arrivée », départ avant 10 h et retour des clés dans « Mon départ », sans mélange. Les illustrations restent identifiées. Cela ne remplace pas la recette gestionnaire hébergée.
- Deux identités fictives existantes, deux organisations distinctes. Aucun nouveau compte créé.
- Les données d'isolation étaient présentes : fixtures administratives temporaires, puis lectures et mutations avec les véritables sessions utilisateurs.
- Une inscription publique désactivée n'est pas comptée comme une inscription réussie. Un formulaire de récupération visible ne prouve pas l'acheminement d'un e-mail.

Légende : **V** = vérifié sur le périmètre indiqué ; **P** = partiel ; **F** = fermé volontairement ; **NE** = non exécuté ; **H** = preuve historique conservée.

## Matrice fonctionnelle complète

| Fonctionnalité | État réel | Preuve et portée | Reste / classement |
| --- | --- | --- | --- |
| Homepage, tarifs et CTA | V TEST + correctifs locaux | Homepage distante consultée ; barème source exécuté ; formulaire réellement manipulé | Ne pas confondre aperçu et inscription disponible |
| Conversion après collage de texte | V local, P distant | Maison des Pins affichée dans le téléphone ; arrivée/départ ouverts ; correction vérifiée à 1440 et 390 px | Prose ambiguë et complétude hors corpus : P2 |
| Démonstration des trois services | V local | Petit-déjeuner 3 personnes = 45 €, transfert = 35 €, départ tardif = 25 €, jusqu'à confirmation fictive, aux deux largeurs | État temporaire, zéro requête Stripe ou commande applicative dans cette recette |
| Retour Villa Mare et imports successifs | V local + H | Réinitialisation contrôlée à 1440/390 ; preuves antérieures de plusieurs imports conservées | Aucun nouveau défaut bloquant reproduit |
| Inscription publique | F, retour d'erreur V | Réglage Auth `disable_signup=true`, véritable réponse HTTP 422 et message de bêta privée | Invitation / premier nouvel utilisateur à recetter, P1-01 |
| Connexion par mot de passe | V local / Auth TEST réel | Deux comptes, deux cycles chacun, accès au bon logement | Validation hébergée à terminer, P1-02 |
| Sessions, déconnexion, reconnexion | V local / Auth TEST réel | Quatre déconnexions, stockage de session vidé, quatre connexions normales | Pas de garantie de stabilité de toutes les sessions hébergées |
| Récupération de compte | P | Formulaire affiché | Envoi, réception, expiration et changement effectif du mot de passe par ce parcours : NE, P1-01 |
| Connexion Google | NE | Le code utilise le client Lovable | Aucun appel effectué. Dépendance à retirer ou parcours autorisé à établir avant de le proposer, P1-01 |
| Onboarding nouveau gestionnaire | P / H | Organisations et comptes existants fonctionnels ; aucun nouveau compte inutile | Première inscription/invitation vierge et conservation de l'aperçu à recetter, P1-01 |
| Création/import d'un logement | H + V API | Import gestionnaire du 30 novembre : brouillon réellement créé, édité et prévisualisé. Fixtures TEST créées aujourd'hui par administration | Pas de nouvelle validation UI complète de création dans cet audit |
| Édition et sauvegarde | V local / DB TEST | Nom modifié puis restauré dans les deux éditeurs ; sauvegarde relue en base | Aucun défaut de sauvegarde reproduit |
| Publication du livret | V local / DB TEST | Deux publications cliquées et état publié relu ; livrets consultés | **P0-01 : filtrage des informations confidentielles insuffisant** |
| Archivage / suppression | P | Suppressions croisées refusées ; fixtures retirées ; tests PostgreSQL automatisés de suppression conservés | Suppression permanente par le parcours UI propriétaire : NE |
| Import Airbnb | H validé TEST | 20 annonces réelles, médiane historique 1,03 s ; dernier livret distant et photos vérifiés le 2 décembre avant cet audit | Route publique hors TEST et droits de réutilisation à finaliser, P1-07 |
| Import Booking | Limité, documenté | Challenge WAF distant confirmé dans le checkpoint initial | P2, afficher honnêtement la limite |
| Import Sunver | H partiel | Introduction et 11 recommandations récupérées ; adaptations existantes préservées | Pas de promesse de récupération des rubriques privées |
| Import HTML / données structurées | V automatisé, H réel | HTML, JSON-LD, métadonnées et adaptateurs dans la non-régression | Import arbitraire de tout document HTML via l'UI : non déclaré validé |
| Texte long dans six langues | V corpus + H navigateur | Corpus de 150 faits distincts à trois longueurs, 450 contrôles ; ancienne recette 35 recommandations visibles, secret absent | Ce corpus n'est pas une garantie de 95 % sur tout document client |
| Photos authentiques | H TEST + P | Priorité et galerie vérifiées auparavant ; pas de modification de la récupération Airbnb dans cet audit | Autorisations, conservation et commercialisation : P1-07 |
| Smart Fill et banque interne | V affichage, P droits complets | Neuf WebP internes documentés, illustrations identifiées ; couverture/sections visibles | Provenance complète de certains visuels historiques de démo à finaliser, P1-07 |
| Ajout de photos propriétaire | H / P | Option secondaire existante, locale dans la démonstration ; import privé sous autorisation dans le gestionnaire | Nouveau parcours d'upload complet : NE |
| Personnalisation des rubriques | P / H | Éditeur réel ouvert, sauvegardes et rubriques testées dans les preuves antérieures | Pas de nouvelle recette exhaustive de tous les modèles et médias |
| Liens voyageurs | V local / backend réel | Deux livrets publiés accessibles sans session Supabase dans le navigateur voyageur | Même parcours Vercel complet : NE, P1-02 |
| QR codes | P / H | Contrôle visible dans les éditeurs ; validation responsive/QR antérieure conservée | Scan physique sur téléphone et QR de séjour actuel : NE |
| Navigation mobile voyageur | V local | Deux livrets réels TEST à 390 px ; pas de débordement horizontal constaté | Échantillon, pas une couverture de tous appareils |
| Six langues de l'interface | P, correctif principal V | Neuf libellés de conversion traduits ; six langues réellement sélectionnées et titres attendus visibles | Messages secondaires encore FR/EN et contenus saisis non traduits automatiquement : P2 |
| Concierge guidé | V automatisé / P UI | Cartes serveur, prix, limitations et replis couverts par la suite | Ne pas appeler cela une génération Gemma |
| Concierge IA réel | F / non validé courant | Autorisation TEST désactivée et expirée ; paramètres d'admission présents ; aucun appel de génération dans cet audit | Disponibilité, qualité actuelle, confidentialité et coût commercial : P1-04 |
| Messagerie gestionnaire / voyageur | P | Écrans Messages chargés ; conversations/messages réellement présents et isolation API validée | Échange complet invité → gestionnaire → invité et remise de notification : NE, P1-02 |
| Services propres au gestionnaire | P | Services présents sur les vrais livrets TEST ; permissions et isolation avec données présentes | Configuration UI / demande / acceptation / suivi de bout en bout : P1-02 |
| Réservations, commandes et suivi | P | Démo complète ; écrans Commandes ; isolation des commandes ; tests serveur de prix et d'idempotence | Un vrai flux applicatif de demande et ses notifications reste à recetter sur Preview |
| Stripe Checkout | NE réseau | Aucune variable Stripe dans Preview ; code et tests simulés présents | P1-05, aucune transaction réelle effectuée |
| Stripe Connect | NE réseau | Interface Paiements disponible ; compte/vérification Connect non établis dans cet audit | P1-05 |
| Abonnements et capacité | V calcul / tests simulés, P réseau | Quotes 1–100 logements ; barrières SQL présentes ; tests PostgreSQL et doubles Stripe dans la suite | Prix Stripe, factures et droits après webhook réel TEST : P1-05 |
| Commission 2 % | V calcul / tests simulés | 4 500 centimes → 90 centimes de commission ; règles serveur et états de paiement testés | Retenue réellement constatée via Stripe TEST : NE |
| Multi-logements | P | Modèle, compteur et tarifs présents ; comptes testés sur deux organisations | Inventaire payant et capacité hébergée complets : P1-05 |
| Équipes et rôles | P | Contrôles de propriétaire et RPC en code/tests ; aucun membre externe invité | Invitation réelle, acceptation et trois rôles par UI : NE |
| Paramètres et administration | P | Préférences et écrans existants ; aucune console de super-administration générale inventée | Recette de tous les paramètres et procédures support non complète |

## Sécurité réellement exercée

**36 tables publiques ont RLS activée**, et les deux buckets observés sont privés. Cela ne remplace pas les tests API.

Les deux utilisateurs disposent de sessions Auth réelles indépendantes. Pour chaque catégorie suivante, une ligne propre à chaque organisation a été lue, puis la lecture étrangère, une modification sans changement de valeur et une tentative de suppression sur des fixtures jetables ont été exercées dans les deux sens :
- logements ;
- rubriques ;
- informations de logement ;
- services ;
- commandes ;
- conversations ;
- messages ;
- métadonnées média.

Pour la facturation, les comptes de paiement propres étaient présents et lisibles, puis la lecture et la modification étrangères ont été refusées. Aucune suppression de donnée financière existante n'a été tentée.

Les réponses 200 avec un tableau vide indiquaient zéro ligne affectée ; elles n'ont pas été prises pour une écriture réussie. Les données ont été relues après chaque tentative. Les réponses 403 ont également été enregistrées. Aucun test de lecture sur une table vide n'a été compté comme une preuve d'isolation.

**Storage** : téléchargement propre réussi, téléchargement étranger refusé et génération d'une URL signée étrangère refusée, dans les deux sens.

**Séjour privé, HTTP applicatif local vers la base TEST réelle** :
- valide : 200, données fictives attendues ;
- expiré : 404, aucun secret ;
- révoqué : 404, aucun secret ;
- inexistant : 404, aucun secret ;
- autre logement : 404, aucun secret ;
- origine étrangère : 403 ;
- cache privé / no-store ;
- RPC privé direct anonyme refusé.
Les cinq scénarios n'ont pas été validés depuis les endpoints protégés Vercel. Le contrôle SQL ne leur est pas substitué.

Les migrations 0027/0028 figurent dans l'historique distant. Le manifeste local de 29 migrations passe l'intégrité. L'historique Supabase consulté contient trois entrées : il n'est pas présenté comme la preuve d'une application séquentielle des 29 fichiers.

**Secrets frontend** : 136 fichiers publics compilés examinés, zéro occurrence de la clé administrative TEST connue, zéro motif long de clé secrète Supabase/Stripe et zéro occurrence de l'ancienne référence Supabase de production recherchée. Ce contrôle ciblé n'est pas une certification exhaustive de tous types de secrets.

Les avertissements Advisors ont été lus : fonctions SECURITY DEFINER exposées, protection contre mots de passe compromis désactivée, et optimisations RLS/index. Les RPC publics intentionnels ne sont pas déclarés automatiquement vulnérables. Aucune politique n'a été élargie pour faire passer un test.

## Liste fermée des P0 : un défaut ouvert

### P0-01 — Mot de passe Wi-Fi publié dans le snapshot public

Reproduction effective sur un logement fictif TEST :
1. Ajouter un marqueur confidentiel fictif à un item Wi-Fi, dans le modèle de contenu existant.
2. Publier par le RPC du gestionnaire autorisé.
3. Lire le livret par le RPC public avec la clé publiable, sans session utilisateur.
4. Le marqueur est présent dans la réponse.

Preuve : `launch-browser-followup-20261202.json`, état `FAIL_P0`. La valeur du marqueur n'est jamais journalisée ou capturée. La rubrique temporaire a été retirée et une nouvelle publication a restauré le livret ; son absence a été vérifiée.

Cause : `build_public_guide_live` copie le contenu des rubriques dans le snapshot public ; le modèle Wi-Fi autorise une ligne de mot de passe. Le séjour privé correctement protégé n'empêche pas ce second chemin.

Correction à réaliser avant toute invitation :
- Réutiliser le stockage privé de séjour existant pour les champs confidentiels.
- Séparer explicitement champs publics et secrets dans l'édition.
- Appliquer le filtrage côté serveur / publication et à la réponse publique, y compris les snapshots déjà créés, sans perdre la copie privée autorisée.
- Tester l'accès anonyme direct ainsi que les cinq séjours et la non-régression des livrets.

Ce changement touche le contrat de données et les publications existantes. Il ne fait pas partie des petits correctifs sans risque appliqués pendant cet audit. Aucun changement de production effectué.

## Liste fermée des P1 avant lancement

| ID | Travail restant | Bêta supervisée | Public payant | Critère de sortie |
| --- | --- | --- | --- | --- |
| P1-01 | Entrée client et récupération | Invitation / premier compte nécessaires | Inscription et récupération complètes nécessaires | Premier nouvel utilisateur invité ou inscrit, onboarding, réception de mail et récupération réellement vérifiés ; Google proposé seulement avec un parcours autorisé |
| P1-02 | Recette hébergée des parcours actifs | Oui | Oui | Deux comptes, séjour privé, messages, service, commande, QR et navigation vérifiés sur la Preview réelle ; aucune étape NE convertie en succès |
| P1-03 | Sauvegarde, restauration, supervision et support | Minimum avant données réelles | Oui | Sauvegarde DB/Auth/Storage récente, restauration contrôlée, alerte reçue, procédure d'incident et contact support opérationnels |
| P1-04 | Concierge IA inclus et coût maîtrisé | Seulement si annoncé actif au pilote | Oui pour la promesse retenue | Autorisation courante bornée, preuve d'offre/coût et d'absence d'auto-recharge, génération réelle et recette qualité/confidentialité ; aucun plafond mensuel activé implicitement |
| P1-05 | Paiement, Connect et capacité payante | Paiements désactivés ; un logement gratuit selon les règles | Oui | Checkout/Connect/webhooks TEST, montants/prix/2 %, capacité et échecs de paiement vérifiés sans argent réel |
| P1-06 | Documents contractuels, RGPD et droits visuels | Information et cadre pilote nécessaires | Oui | Textes approuvés, acteurs/transferts/conservation/effacement/support précisés ; droits de tous les assets utilisés vérifiés |
| P1-07 | Périmètre public de l'import et configuration de lancement | TEST protégé existant | Oui | Adapter la promesse aux sources autorisées réellement activées ; lever ou communiquer les restrictions hors TEST, valider configuration commerciale et limites de coûts |

P1-02 est une **condition de validation non terminée**, pas l'affirmation d'une panne fonctionnelle. Les autres lignes peuvent également contenir des prérequis externes et des preuves manquantes : la matrice en précise la nature.

## P2 et P3

**P2 après lancement, sous réserve d'une communication honnête** :
- Booking non disponible en récupération directe distante.
- Amélioration du classement de textes ambigus et des informations nécessitant une vérification gestionnaire.
- Compléter les messages secondaires et l'harmonisation visuelle des formulaires dans les six langues.
- Étendre la recette des rôles d'équipe si cette fonction reste hors du pilote initial.
- Optimisations des index / plans RLS et mesures de charge, sans réécriture préventive.

**P3** :
- Nouveaux PMS/channel managers et imports de masse.
- Extension du catalogue d'illustrations au-delà du minimum vérifié.
- Traduction automatique nouvelle, automatisations avancées et fonctions secondaires.
Aucune de ces évolutions n'est requise pour corriger le P0.

## Tarification contrôlée

| Logements | Mensuel calculé |
| --- | --- |
| 1 | 0 € |
| 2 | 9,99 € |
| 3 | 9,99 € |
| 4 | 12,98 € |
| 10 | 30,92 € |
| 30 | 90,72 € |
| 100 | 300,02 € |

Commission : 2 % du montant concerné, avec arrondi au centime ; 45 € donne 0,90 €. Ces calculs sont effectivement exécutés, sans transaction.

Le paragraphe légal ancien indiquant deux logements inclus a été corrigé à trois. Les documents restent des brouillons ; aucune approbation juridique n'est fabriquée.

Aucune clé, prix ou webhook Stripe n'est configuré dans les variables Preview inspectées. Deux tentatives de lecture de contexte Stripe n'ont produit qu'une demande d'authentification répétée, sans compte exploitable. Aucun compte Live consulté ni modifié.

## Coûts et exploitation

- Supabase TEST est réellement sur Free et la base mesure environ 15,7 Mo.
- Le bucket d'export historique observé ne contient aucun objet. Cela ne prouve pas qu'aucune sauvegarde externe existe ; une sauvegarde externe récente et sa restauration n'ont pas été établies ici.
- Les preuves OPS d'octobre sont conservées. Les exécutions planifiées actuelles n'ont pas été vérifiées. Un chemin de workflow consulté répond 404 ; ce résultat ne prouve pas à lui seul une panne du dépôt.
- La réponse Vercel d'équipe consultée ne fournit pas son plan de facturation. Aucun montant payé ou plan actuel n'est inventé.
- Repères tarifaires officiels au 2 décembre : [Vercel Pro 20 USD/mois](https://vercel.com/pricing), [Supabase Pro à partir de 25 USD/mois](https://supabase.com/pricing). Ce sont des options de référence, pas des achats ni une estimation de facture totale ; taxes, dépassements, e-mails, médias et IA peuvent s'ajouter.
- [Les conditions Vercel Hobby](https://vercel.com/legal/terms) limitent cette offre aux usages personnels ou non commerciaux. La compatibilité du plan retenu avec le lancement doit être établie.
- Supabase Free peut être mis en pause après une semaine d'inactivité ; Pro inclut des sauvegardes quotidiennes conservées sept jours selon sa page tarifaire.
- Aucun nouveau service, abonnement ou budget continu activé.
- Autorisation IA observée : désactivée, expirée le 4 novembre, réserve cumulée 2 400 000 micro-EUR. Cette réserve n'est pas un coût effectivement débité. Zéro appel de génération déclenché dans cet audit.
- Ni la présence d'une clé Ollama ni les anciens appels gratuits n'attestent la gratuité commerciale actuelle.
- Les journaux, alertes et processus support restent à vérifier en exploitation réelle ; le code de journalisation expurgée ne prouve pas la réception d'une alerte.

## Cinq perspectives appliquées

| Rôle | Décision |
| --- | --- |
| Architecte | Tracer navigateur, API, RLS, Storage et publication ; le P0 se situe dans la projection publique, pas dans les politiques d'organisation testées |
| Simplificateur | Réutiliser le séjour privé et les composants existants ; pas de nouveau moteur, service ou infrastructure |
| Développeur | Corriger les quatre défauts simples et conserver les résultats HTTP, les lignes propres et les relectures après mutation |
| Contradicteur | Distinguer données de test réelles, mocks, preuves historiques, limites du harnais et contrôles non exécutés ; garder le FAIL_P0 malgré les tests unitaires verts |
| Directeur produit | Fermer le périmètre de lancement, sortir Booking du chemin critique, privilégier confidentialité, entrée client et exploitation avant les fonctionnalités secondaires |

## Correctifs effectivement livrés

- Consigne de restitution des clés classée au départ et retirée de l'aperçu d'accès / arrivée ; test de non-régression et valeurs visibles dans le téléphone aux deux largeurs.
- Formulaire de conversion : titre, aide, modes, labels, droits photo et bouton principal dans les six langues. Les messages secondaires non traduits ne sont pas déclarés résolus.
- Erreur Auth `signup_disabled` explicitement expliquée, avec messages six langues ; véritable 422 et texte français vérifiés.
- Tarif légal : trois logements inclus.

La DA, la mascotte, le téléphone, les photographies Airbnb et les adaptateurs de récupération n'ont pas été refondus. Aucun Lovable utilisé.

## Vérification et sauvegarde

`npm run check` complet réussi :
- intégrité de 29 migrations ;
- lint sans erreur, 23 avertissements existants ;
- 770 tests Vitest réussis, 4 ignorés ;
- 23 tests Node réussis, 1 ignoré ;
- TypeScript, build et homepage SSR compilée ;
- sources complètes reconstruites et contrôlées dans le build Vercel.

Les mots de passe des deux comptes fictifs existants ont été renouvelés par l'API administrative autorisée et enregistrés dans le coffre Windows DPAPI existant, hors Git. Une relecture du coffre a réussi. Aucun mot de passe ni JWT n'est dans les preuves. Aucun nouveau compte créé.

Les fixtures API créées ont été retirées ; les séjours de recette ont été révoqués. Les données antérieures ont été préservées. La modification préexistante de `beta-security.ps1` est restée hors des commits de cet audit ; une copie de son diff est sauvegardée hors Git.

## Charge restante estimée

Estimation pour une personne connaissant le dépôt, sans nouvelle fonction ni infrastructure, hors délais externes :
- P0 et non-régression de confidentialité : **1 à 2 jours**.
- Entrée pilote, recette hébergée et minimum sauvegarde/support : **2 à 3 jours**.
- **Bêta supervisée : environ 3 à 5 jours de travail**, si le P0 est corrigé et les validations indispensables accessibles. Périmètre conseillé : un gestionnaire, un logement publié gratuit, paiements désactivés ; seconde capacité uniquement selon les règles existantes ou une simulation TEST explicitement vérifiée.
- Stripe TEST, IA, périmètre public d'import, finitions contractuelles/opérationnelles : **5 à 7 jours supplémentaires**.
- **Public payant : environ 8 à 12 jours de travail au total**, hors validation contractuelle, configuration Stripe/KYC, SMTP et décision sur les coûts continus.

Ce ne sont pas des dates promises. Le P0 peut nécessiter une reprise des snapshots ; les dépendances externes peuvent allonger le calendrier. Une nouvelle découverte bloquante imposerait de réviser cette estimation, pas d'ouvrir préventivement un chantier général.

## Décisions humaines réellement restantes

Aucune manipulation de clé, terminal ou jeton demandée.
- Approbation des textes contractuels / RGPD et du périmètre du pilote.
- Accord distinct avant toute nouvelle dépense ou activation IA/facturation continue, si nécessaire.
- Destinataires autorisés avant une invitation externe.
- Accord de déploiement production seulement après les critères de sortie.

La création d'un lien temporaire d'automatisation Vercel a été rejetée par l'approbation automatique comme une modification de sécurité contraire à la consigne de non-contournement SSO. Aucune méthode équivalente n'a été utilisée pour éluder ce refus. La session navigateur authentifiée existante a servi aux vérifications publiques ; la recette protégée complète reste NE.

## Preuves

Dossier [evidence/launch-20261202](evidence/launch-20261202/README.md). Les captures montrent des données fictives. Elles ne constituent ni une sauvegarde du code ni une attestation de sécurité globale.
