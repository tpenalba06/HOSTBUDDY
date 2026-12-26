# NONA · Lot pilote du 26 décembre 2026

Ce lot local part de f183131. La Preview invitée reste inchangée. Les tests de composants utilisent jsdom, des données contrôlées et des fournisseurs simulés.

## Vérifications avant de remplacer la Preview

| Parcours | Preuve locale | Contrôle restant sur une Preview protégée distincte |
|---|---|---|
| Gestionnaire | -app.published.test.tsx vérifie le lien public, le refus du presse-papiers, la copie puis le changement de logement. | Publier un brouillon autorisé sur mobile et ordinateur. Comparer le lien et le QR. Vérifier la lisibilité à 390 px et le retour à la liste. |
| Voyageur | concierge-beta-regression.server.test.ts couvre les faux positifs et les dangers explicites. | Tester les réponses visibles du livret et la confidentialité. Réserver la validation du modèle distant à une fenêtre autorisée et gratuite. |
| Abonnements | -app.payments.onboarding.test.tsx vérifie les montants pour 1, 2, 3, 4, 10, 30 et 100 logements. | Rapprocher les prix et les quantités avec le catalogue du compte Stripe TEST formellement rattaché à NONA. Contrôler Checkout, portail, changement de capacité et webhooks en bac à sable. |
| Prestations | Un lien dépend de sa commande, de l’état Connect et de l’acceptation horodatée des frais. Une demande échouée retire le lien précédent de l’écran. | Vérifier une commande TEST, la commission de 2 %, le remboursement et les doublons de webhook. Retirer un lien de l’écran ne le révoque pas chez le fournisseur. |
| Information des visiteurs | legal-content.test.ts interdit les notes internes ciblées et conserve le statut provisoire des textes. | Faire approuver les textes et le contact de support. Confirmer les coordonnées, le régime fiscal, les droits sur la marque et les visuels, les prestataires et transferts, la conservation, l’effacement et les conditions commerciales. |

Conserver le pilote supervisé sans paiement réel. Avant diffusion publique, valider la récupération de compte autonome, la disponibilité effective de l’IA, les sources d’import annoncées, la supervision et la procédure de support. Ne pas élargir les accès de la Preview invitée pour tester ce lot.
