# NONA — exécution du sprint de lancement

Reprise de 79c2f89. Exclusivement Supabase TEST mhhtnqfdkyudwyqlmnce et Vercel TEST. Booking reporté. Aucun Lovable, paiement, achat ou changement de production.

## Étape 1 — confidentialité des publications

Migrations additives 0029_public_guide_privacy et 0030_private_access_fields : conservation exacte des anciens snapshots dans publication_private_archives (RLS administrateur de l’organisation), puis nettoyage des snapshots existants. Aucun original de rubrique ou traduction supprimé. Les fonctions internes brutes ne sont plus exécutables par anon, authenticated ni service_role. Le builder de publication et le RPC public sont filtrés ; un trigger protège aussi les écritures de snapshot. Les règles de publication et de prix existantes ne sont pas remplacées.

Les rubriques Wi-Fi et Accès et clés sont privées par défaut, intégralement, y compris leurs médias. Les libellés de secrets dans les six langues et les éléments marqués visibility=private sont exclus. Lorsqu’une rubrique mélange public et privé, ses traductions et médias sont retirés de la publication par précaution. Les informations publiques restantes sont conservées. L’éditeur permet de marquer une consigne confidentielle ; le marquage survit à la sauvegarde et à l’édition des champs. Une instruction arbitraire non marquée et sans indice de confidentialité ne peut pas être devinée : elle doit être marquée privée.

Le panneau existant de séjour récupère les consignes originales avec un RPC réservé à l’administrateur du logement, sur action explicite, puis réutilise issue_guest_stay_access. Aucun secret privé n’est envoyé au concierge. Le chargement HTTP public est private, no-store. Les nouvelles copies hors connexion sont filtrées ; la version IndexedDB passe à 2, invalidant les anciennes copies lors de la mise à jour. Le service worker retire ses anciennes copies du lecteur. Une copie déjà téléchargée sur un appareil qui ne se reconnecte jamais ne peut pas être effacée à distance ; les identifiants réels éventuellement exposés auparavant devraient être renouvelés par leur propriétaire. Ici, tous les marqueurs de recette sont fictifs.

### Cinq perspectives

| Rôle | Décision appliquée |
| --- | --- |
| Architecte | Fermer la frontière SQL de publication et la réponse applicative ; réutiliser le séjour privé existant. |
| Simplificateur | Conserver les originaux et archiver les anciennes publications, sans réécrire le moteur métier. |
| Développeur | Projection récursive, trigger et invalidation des anciennes copies locales ; aucun secret dans les journaux. |
| Contradicteur | Reproduire le défaut avant correction puis comparer les requêtes réelles ; conserver la distinction local/Preview. |
| Directeur produit | Conserver le téléphone et la DA ; partager les consignes avec un lien privé limité dans le temps. |

### Preuves réellement exécutées

Avant migration : un mot de passe synthétique était réellement retourné par le RPC anonyme. Après migration : anon et les deux sessions reçoivent le snapshot nettoyé ; l’administrateur retrouve les originaux et l’archive, l’autre organisation et anon ne les lisent pas. Une nouvelle publication reste nettoyée. Le média de la rubrique confidentielle n’est ni référencé ni téléchargeable anonymement.

Application locale contre le véritable Supabase TEST : HTTP du livret sans les deux marqueurs, consigne publique 16 h conservée ; concierge guidé sans secret et zéro appel fournisseur. Les cinq scénarios sont exercés par requête HTTP et dans cinq contextes navigateur mobiles indépendants : valide 200 avec les seules consignes autorisées, expiré/révoqué/inexistant/autre logement 404 sans secret ; no-store et fragment retiré. Voir [preuves](evidence/sprint-launch-20261202/privacy.json). La validation distante Vercel est suivie séparément ; aucune équivalence implicite.

Non-régression : inventaire 31 migrations, 781 tests Vitest réussis et 4 ignorés ; 23 tests Node réussis et 1 ignoré ; lint sans erreur (23 avertissements existants), TypeScript, build et smoke SSR passent. Les empreintes des 29 migrations historiques restent intactes. Le suivi 0030 traite aussi le champ canonique access situé dans Arrivée et les rubriques marquées privées, sans réécrire 0029 déjà appliquée. Les nouveaux tests couvrent les snapshots et API anonymes, les traductions, les médias, les originaux, le refus inter-organisations des nouveaux accès privés et l’invalidation d’une ancienne copie IndexedDB.

Les Advisors TEST ont été relus après migration. Les nouveaux RPC privés vérifient explicitement l’administration du logement ; l’exécution publique de get_public_guide est intentionnelle. Pas de nouvelle alerte critique annoncée. Référence Supabase : https://supabase.com/docs/guides/database/database-linter.

## Étape 2 — préparation bêta

| Critère | Résultat exécuté | Limite restante |
| --- | --- | --- |
| Invitation d’un nouvel utilisateur | Invitation officielle `generateLink(type=invite)` et consommation `verifyOtp(type=invite)`, une seule nouvelle identité fictive ; inscriptions publiques toujours fermées | Pas d’e-mail envoyé à un destinataire réel ; livraison non validée |
| Récupération du compte | Jeton officiel de récupération consommé par l’API ; nouveau mot de passe accepté, ancien refusé, rejeu du jeton refusé ; mot de passe temporaire conservé dans le coffre chiffré existant | Livraison d’e-mail et formulaire de réinitialisation complet non validés ; ne pas assimiler le test API à ces étapes |
| Premier accès et logement | Connexion normale, création d’organisation au premier accès, création manuelle, questions essentielles, publication gratuite et retour à la liste via l’interface mobile 390 px | Même parcours gestionnaire sur Vercel non exécuté |
| Publication, QR et visiteur | État publié relu, QR généré, livret ouvert dans un contexte voyageur indépendant, 390/1440 px sans débordement | QR de la capture locale pointant vers loopback ; ne pas le diffuser comme QR distant |
| Séjour privé | Cinq scénarios par HTTP réel et navigateur mobile contre Supabase TEST ; 200 valide, 404 dans les quatre refus, sans secret | Les cinq réponses HTTP sur le domaine Vercel protégé restent à rejouer |
| Messagerie | Formulaire voyageur mobile envoyé réellement, réponse gestionnaire dans son interface, réponse reçue dans le dialogue voyageur ; continuation également vérifiée par API et interface gestionnaire | Notification e-mail externe non validée ; parcours intégral distant non exécuté |
| Service et commande | Service propre au logement créé dans l’interface gestionnaire, explicitement « RECETTE TEST — accueil gratuit », 0 € ; demande réelle sur l’endpoint applicatif, commande reçue dans l’interface du gestionnaire | Aucune prestation réelle ni paiement ; flux payant hors périmètre de ce pilote |
| Sauvegarde/restauration contrôlée | Copie du pilote chiffrée hors Git, onze tables et octets d’un média privé ; déchiffrement vérifié, modification puis restauration d’une ligne fictive, restauration d’une copie Storage et comparaison de l’empreinte | Il ne s’agit pas d’une restauration complète PostgreSQL/Auth |
| Sauvegarde complète existante | Run NONA-OPS `46760426025`, 1er décembre 22:30 UTC, succès : 77 tables, données Auth requises présentes, archive chiffrée récupérée et vérifiée par le job ; artifact non expiré | Restauration intégrale de ce dump non réalisée ici ; il précède les migrations de ce sprint, conservées sur GitHub |
| Médias existants | Run `46764581832` : export et vérification cryptographique PASS, 27 objets ; archive présente et récupérable via le connecteur autorisé | Le job échoue ensuite sur la recherche de l’artifact par nom. Correctif par identifiant immuable sauvegardé, exécution suivante non validée |
| Supervision | Run planifié de santé `46778318452`, 2 décembre 00:22 UTC : Auth, fermeture des inscriptions, Storage privé, DB et lecture des alertes PASS ; nouvelle alerte interne émise et reçue pendant le sprint, lecture anonyme refusée | Fréquence horaire/fraîcheur indépendante et réception d’une notification par une personne non prouvées |

La première recherche d’un fichier `test.yml` retournait 404 : cela ne signifiait pas que NONA-OPS était inaccessible. La lecture de la branche `ops` a retrouvé les vrais workflows `database.yml`, `backup.yml` et `health.yml`, puis leurs résultats. [Preuves de suivi](evidence/sprint-launch-20261202/ops-followup.json).

Le défaut du job médias est localisé après l’export et l’upload : « Artifact not found for name ». L’archive existe ensuite et son téléchargement via le connecteur réussit. Une indisponibilité de la recherche par nom à cet instant est constatée ; une cause interne GitHub plus précise n’est pas démontrée. Le correctif minimal, documenté par [GitHub](https://github.com/actions/download-artifact/blob/v4/README.md), utilise l’identifiant retourné par l’upload, sans changer les permissions, le calendrier, les secrets ou la destination. Commit NONA-OPS : `41565dde2e9187ba1508d4936f0af62559d03617`. Contenu distant relu et conforme ; aucun job déclenché ni coût engagé, validation d’exécution encore ouverte.

## Preview et sauvegardes Git

- Code déployé : `f53e265a47a89ace4d9cf8f96a8613c87b58a93e`, après `5611f1a`.
- Preview : https://nona-concierge-test-20261020-c5zdibdrj.vercel.app/
- Déploiement : `dpl_DABZU1eQVhin7B5Yg2GHAZtAeYXF`, READY, staging, projet TEST, `live=false`.
- Protection SSO relue : activée, `all_except_custom_domains`. Aucun secret de bypass ni nouveau lien de partage créé.
- Livret distant réellement manipulé : `/l/recette-isolation-pilote-a-2f24ac`, arrivée publique conservée, rubriques Wi-Fi privées absentes, langues FR/EN sans traduction confidentielle. Les marqueurs ont ensuite été retirés et le livret original republié.
- Les cinq scénarios privés et le parcours gestionnaire ont été vérifiés en local contre le backend TEST réel, **pas** intégralement sur Vercel. `vercel whoami` constate une CLI déconnectée ; la session SSO du navigateur permet le contrôle public. Aucun autre mécanisme de protection n’a été contourné.
- Les scripts PowerShell préexistants n’ont pas été modifiés par ce sprint. Les preuves sauvegardées ne contiennent ni mot de passe, clé, jeton, session ni archive de données privées.

Le premier essai de déploiement a échoué à l’installation : `npm ci` exigeait un verrou npm absent. Le déploiement READY utilise le `bun.lock` existant figé et `NITRO_PRESET=vercel`. Aucune dépendance ni architecture ajoutée.

Le dernier `npm run check` passe avec la configuration publique TEST explicite : 31 migrations, 781 tests Vitest réussis/4 ignorés, 23 tests Node réussis/1 ignoré, lint sans erreur, TypeScript, build et smoke SSR. Scan de 136 fichiers publics compilés : zéro occurrence de la clé administrative connue, zéro motif de secret, zéro référence de connexion au projet de production. Une précédente compilation sans configuration TEST reprenait les valeurs par défaut du dépôt ; elle n’a pas été déployée et a été remplacée pour cette vérification.

## Décision de sortie du sprint

**P0-01 : corrigé et validé en TEST sur les chemins exercés.** Les originaux et l’archive privée sont conservés, les anciennes et nouvelles publications sont filtrées, les cinq séjours restent protégés. Les contrôles d’isolation acquis avant ce sprint sont préservés ; seuls les nouveaux accès privés de récupération ont été retestés.

**Bêta privée : NON OUVERTE.** Aucun gestionnaire externe invité. Les preuves manquantes restantes sont :

1. Livraison d’une invitation et récupération via e-mail/formulaire avec une boîte de recette autorisée ; les tests sur `example.invalid` ne peuvent pas le prouver. Conserver les inscriptions publiques fermées et utiliser le parcours administratif d’invitation déjà exercé.
2. Recette intégrale sur le domaine Vercel protégé avec une authentification d’automatisation normale autorisée : nouveau gestionnaire, cinq séjours, messages et commande. La CLI n’a pas de session ; ne pas remplacer cette connexion par une modification SSO. Aucune clé à communiquer dans le chat.
3. Restauration contrôlée complète du dump PostgreSQL/Auth dans une destination TEST autorisée si exigée par le protocole de récupération, validation du correctif de téléchargement médias, contrôle de fraîcheur et réception de l’alerte par le responsable. La restauration d’une ligne et de médias ainsi que la sauvegarde complète récente sont déjà prouvées séparément.

Ces points sont des validations opérationnelles manquantes, pas de nouvelles fuites déclarées. Aucune nouvelle fonction commerciale n’est requise pour les fermer. Le pilote reste limité à un logement gratuit, sans paiement réel ni IA activée implicitement. Les décisions contractuelles, coûts continus et production restent séparées conformément à la liste fermée de l’audit.

Les résultats et captures sont dans [le dossier de preuves](evidence/sprint-launch-20261202/README.md).
