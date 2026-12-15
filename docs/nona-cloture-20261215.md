# Clôture NONA TEST du 15 décembre 2026

Base 6a782c37630f410ad611a5b1b1b9348cd60bfc93 sur work/nona-commercial-beta. Aucun changement applicatif. Bêta fermée.

## Auth

Une génération administrative de lien de récupération sur le pilote fictif a renvoyé localhost dans redirect_to pour la destination demandée https://nona-concierge-test-20261020-c5zdibdrj.vercel.app/auth?mode=reset. Aucun lien envoyé ni consommé. Les formulaires de connexion et récupération sont accessibles sous SSO. CLI et tableau de bord Supabase sans session de gestion. Ajouter uniquement cette URL précise aux redirections TEST, vérifier la destination effective puis tester invitation, livraison, définition et réinitialisation par formulaire, rejet de l’ancien mot de passe et reconnexion. Conserver les inscriptions publiques fermées.

## Recette distante

[Livret pilote](https://nona-concierge-test-20261020-c5zdibdrj.vercel.app/l/nona-sprint-maison-pilote-fictive-2a7382) sur dpl_DABZU1eQVhin7B5Yg2GHAZtAeYXF, READY staging.

- Gestionnaire par session Supabase TEST normale avec mot de passe du pilote fictif. Lecture du logement 200 puis publish_property 204. Générateur src/lib/qr.ts avec origine distante, PNG et SVG produits. [PNG](evidence/closing-20261215/qr.png) décodé avec jsQR 1.4.0, destination identique au livret ouvert dans la Preview. Écran gestionnaire Vercel non validé.
- Navigateur voyageur Vercel, titre du pilote et rubriques affichés. Message envoyé depuis le formulaire. Session pilote, lecture de la conversation 200 avec texte exact, réponse 201, mise à jour 204. Réponse vérifiée dans la conversation du navigateur voyageur.
- Service de recette gratuit, quantité 1, reçu affiché en attente à 0 EUR. Lecture gestionnaire 200, même référence, total 0 et statut pending. Aucun paiement.
- Fragment de séjour inexistant de 64 zéros retiré, refus visible. Pas de statut HTTP déduit du rendu. Les cinq réponses HTTP distantes et quatre autres rendus restent à contrôler. Les [preuves précédentes](nona-launch-sprint-20261202.md) concernent une application locale reliée à Supabase TEST. CLI Vercel déconnectée, SSO du navigateur actif.

## Exploitation

NONA-OPS 41565dd, succès les 13 et 14 décembre pour database, backup, health et http. Exécutions GitHub vérifiées.

- [DB/Auth](https://github.com/tpenalba06/NONA-OPS/actions/runs/49387845107) le 14, 78 tables, 778421 octets, Auth et chiffrement authentifié vérifiés après récupération. Artefact 16807855960.
- [Médias](https://github.com/tpenalba06/NONA-OPS/actions/runs/49395187850) le 14, 27 objets, 6685807 octets, récupération et contrôle cryptographique réussis. Artefact 16810652924.
- Expiration des deux archives le 21 décembre UTC. Restauration intégrale non exécutée. Le job DB indique restoration_proven=false. Pas de pg_restore ou Docker sur le PATH local ni de clés de déchiffrement OPS dans le coffre de recette. Utiliser un job isolé dans le périmètre des secrets NONA-OPS avec un quota gratuit vérifié, restaurer sur une cible vierge jetable et comparer données, Auth et empreintes des objets. Ne jamais écraser TEST.
- [Santé](https://github.com/tpenalba06/NONA-OPS/actions/runs/49472872957) et [HTTP](https://github.com/tpenalba06/NONA-OPS/actions/runs/49468677743) réussis le 15. Boîte interne à zéro événement au contrôle.
- Notifications GitHub de véritables échecs retrouvées dans la boîte du responsable pour [DB/Auth le 10](https://github.com/tpenalba06/NONA-OPS/actions/runs/48629161907), [médias le 8](https://github.com/tpenalba06/NONA-OPS/actions/runs/48097099982) et [santé le 2](https://github.com/tpenalba06/NONA-OPS/actions/runs/46980775215). Réception prouvée pour ces échecs, sans injection de nouvel incident applicatif.
