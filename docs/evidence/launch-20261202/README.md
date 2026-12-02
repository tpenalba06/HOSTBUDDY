# Preuves de l'audit NONA du 2 décembre 2026

Tous les jeux de données sont fictifs. Aucun mot de passe, token de séjour, JWT ou clé privée dans ce dossier.

| Fichier | Ce qu'il prouve |
| --- | --- |
| launch-security-audit-20261202.json | Sessions réelles A/B, données présentes, lectures et mutations croisées, Storage, cinq scénarios HTTP locaux contre Supabase TEST |
| launch-browser-audit-20261202.json | Écrans gestionnaires, éditions/publications ; plusieurs attentes initiales non validées à ce stade |
| launch-browser-followup-20261202.json | Consultation voyageur mobile/desktop après configuration complète du harnais ; reproduction et retrait du P0 |
| launch-password-login-check-20261202.json | Quatre connexions normales par mot de passe et quatre déconnexions dans deux contextes, tableaux de bord sans erreur, relecture du coffre chiffré |
| launch-conversion-check-20261202.json | Six titres de conversion et six parcours de services confirmés ; le programme s'arrête ensuite sur son étape d'inscription, validée séparément ci-dessous |
| launch-signup-check-20261202.json | Inscription réellement refusée en 422 et message de bêta fermée affiché |
| launch-client-scan-20261202.json | Recherche de la clé administrative connue et motifs de secrets dans les fichiers publics compilés, sans afficher de valeur |

Les échecs d'attente du premier programme ne sont pas masqués : le premier serveur local de recette omettait la clé publique serveur nécessaire aux livrets. Les livrets ont ensuite été vérifiés avec la configuration complète. Les premières lectures de titres avant hydratation ne constituent pas une panne de traduction. La connexion et le tableau de bord ont été rejoués par le vrai formulaire dans le programme dédié.

Les scénarios de séjour ont été exécutés via HTTP applicatif local et la vraie base distante. Les marquer validés sur Vercel serait incorrect.

Le FAIL_P0 de confidentialité dans le suivi navigateur reste ouvert. Le marqueur fictif a été retiré et les snapshots restaurés. Il n'existe volontairement aucune capture ou transcription de ce marqueur.

Les captures sélectionnées concernent le livret synthétique A, la confirmation simulée à 45 €, le départ après correction et la connexion du gestionnaire fictif. Aucun des fichiers n'atteste un paiement Stripe réel.
