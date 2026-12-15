# Clôture NONA TEST du 15 décembre 2026

Base 6a782c37630f410ad611a5b1b1b9348cd60bfc93 sur work/nona-commercial-beta. Aucun changement applicatif. Bêta fermée.

## Auth

Après le checkpoint 5a10ba3, la redirection vers localhost a été corrigée pour la Preview. Une seule entrée exacte ajoutée sur Supabase TEST, https://nona-concierge-test-20261020-c5zdibdrj.vercel.app/auth?mode=reset. Aucun joker, aucune modification de Site URL ni des inscriptions. Nouvelle génération administrative de récupération sur le pilote fictif, redirect_to identique à la destination demandée. Ce lien n’a pas été consommé.

La demande réelle de récupération depuis le formulaire Vercel sur la boîte de recette existante a affiché « Sign-in failed. Please try again. ». Journaux du 15 décembre vers 20 h 42 UTC, POST /auth/v1/recover HTTP 403, « External email disabled on isolated recovery TEST ». Fonction nona_recovery_private.block_email vérifiée en lecture seule. La protection de la [cible de reprise](nona-isolated-recovery-permissions-20261009.md) est intentionnelle et reste active. Aucun SMTP personnalisé configuré. Aucune réception observée. Le compte existant n’a pas été modifié. La tentative d’invitation vers un alias distinct a été arrêtée par le contrôle automatique avant exécution.

Pour la recette de livraison, choisir une boîte de test explicitement autorisée et un routage limité à cette boîte sans réactiver les envois aux comptes restaurés. Le service intégré Supabase limite les destinataires aux membres de l’équipe. Ne pas accorder à un pilote externe des permissions d’administration pour recevoir un e-mail. Vérifier invitation, réception, formulaire, refus de l’ancien mot de passe et reconnexion avant ouverture.

### Formulaire de récupération vérifié après 89688d5

Le 15 décembre, génération administrative d’un lien de récupération sur le gestionnaire fictif A, sans envoi externe. Navigateur vierge, interface NONA locale sur localhost:3000 connectée à Supabase TEST réel. Le retour vers /auth?mode=reset a chargé le formulaire et le changement a reçu PUT /auth/v1/user HTTP 200. Redirection /app observée. Ancien mot de passe refusé (invalid_credentials), nouveau accepté pour le même compte, coffre chiffré relu, réutilisation du lien refusée (otp_expired). Cette preuve couvre le formulaire et le backend, sans livraison par e-mail et sans validation du formulaire de réinitialisation sur la Preview distante.

## Recette distante

[Livret pilote](https://nona-concierge-test-20261020-c5zdibdrj.vercel.app/l/nona-sprint-maison-pilote-fictive-2a7382) sur dpl_DABZU1eQVhin7B5Yg2GHAZtAeYXF, READY staging.

- Gestionnaire par session Supabase TEST normale avec mot de passe du pilote fictif. Lecture du logement 200 puis publish_property 204. Générateur src/lib/qr.ts avec origine distante, PNG et SVG produits. [PNG](evidence/closing-20261215/qr.png) décodé avec jsQR 1.4.0, destination identique au livret ouvert dans la Preview. Écran gestionnaire Vercel non validé.
- Navigateur voyageur Vercel, titre du pilote et rubriques affichés. Message envoyé depuis le formulaire. Session pilote, lecture de la conversation 200 avec texte exact, réponse 201, mise à jour 204. Réponse vérifiée dans la conversation du navigateur voyageur.
- Service de recette gratuit, quantité 1, reçu affiché en attente à 0 EUR. Lecture gestionnaire 200, même référence, total 0 et statut pending. Aucun paiement.
- Fragment de séjour inexistant de 64 zéros retiré, refus visible. Pas de statut HTTP déduit du rendu. Les cinq réponses HTTP distantes et quatre autres rendus restent à contrôler. Les [preuves précédentes](nona-launch-sprint-20261202.md) concernent une application locale reliée à Supabase TEST. La CLI Vercel est connectée à une autre équipe. Le projet TEST est absent de son périmètre et la demande de lecture de la Preview a renvoyé 302. Aucune protection désactivée.

## Exploitation

NONA-OPS 41565dd, succès les 13 et 14 décembre pour database, backup, health et http. Exécutions GitHub vérifiées.

- [DB/Auth](https://github.com/tpenalba06/NONA-OPS/actions/runs/49387845107) le 14, 78 tables, 778421 octets, Auth et chiffrement authentifié vérifiés après récupération. Artefact 16807855960.
- [Médias](https://github.com/tpenalba06/NONA-OPS/actions/runs/49395187850) le 14, 27 objets, 6685807 octets, récupération et contrôle cryptographique réussis. Artefact 16810652924.
- Expiration des deux archives le 21 décembre UTC. Restauration intégrale non exécutée. Le job DB indique restoration_proven=false. Pas de pg_restore ou Docker sur le PATH local ni de clés de déchiffrement OPS dans le coffre de recette. Utiliser un job isolé dans le périmètre des secrets NONA-OPS avec un quota gratuit vérifié, restaurer sur une cible vierge jetable et comparer données, Auth et empreintes des objets. Ne jamais écraser TEST.
- [Santé](https://github.com/tpenalba06/NONA-OPS/actions/runs/49472872957) et [HTTP](https://github.com/tpenalba06/NONA-OPS/actions/runs/49468677743) réussis le 15. Boîte interne à zéro événement au contrôle.
- Notifications GitHub de véritables échecs retrouvées dans la boîte du responsable pour [DB/Auth le 10](https://github.com/tpenalba06/NONA-OPS/actions/runs/48629161907), [médias le 8](https://github.com/tpenalba06/NONA-OPS/actions/runs/48097099982) et [santé le 2](https://github.com/tpenalba06/NONA-OPS/actions/runs/46980775215). Réception prouvée pour ces échecs, sans injection de nouvel incident applicatif.
