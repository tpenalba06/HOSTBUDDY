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

En cours : invitation fictive et récupération officielles, première création mobile, publication et QR, messages, commande de test, sauvegarde/restauration et supervision. La bêta reste fermée tant que ces critères ne sont pas prouvés.
