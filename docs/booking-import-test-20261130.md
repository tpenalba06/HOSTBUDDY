# Booking TEST — recette réelle du 30 novembre 2026

## Verdict

L'import Booking n'est pas validé de bout en bout sur Vercel. Le message d'autorisation interne a été remplacé par le résultat réel du contrôle de source. L'environnement local obtient plusieurs annonces avec le transport simple existant. La Preview reçoit HTTP 202 à l'étape robots.txt et s'arrête avant de demander l'annonce. Cette différence de réseau reste bloquante pour l'import distant.

## Livraison

- Code déployé : 14dc0e4c0af9391f27923dbd8b664024af25f80a.
- Branche isolée : work/nona-commercial-beta.
- Preview staging READY : https://nona-concierge-test-20261020-97ponoqix.vercel.app/
- Déploiement : dpl_9WSChL4LZDcu9Be6GMunpQ1wihj1.
- Projet : prj_JNddG5i5NkQyvQI83Blh7X02GVzV.
- Supabase TEST uniquement : mhhtnqfdkyudwyqlmnce.
- Protection Vercel conservée. Les liens temporaires de recette ont été révoqués.
- Bundle complet vérifié hors dépôt : output/nona-booking-14dc0e4-20261130.bundle.

## Parcours et correctifs

La politique TEST existante autorisait déjà les URL Airbnb et Booking génériques. Aucun nouveau verrou réintroduit n'a été démontré dans cette politique. Les anciens écrans génériques ne permettaient pas d'identifier la cause réelle.

Le HTTP direct et l'extracteur HTML restent prioritaires. Le transport Firecrawl existant est réutilisé pour Booking en TEST uniquement, avec proxy basic, sans clé, sans frais déclenchés, sans nouvelle infrastructure et sans retry. Il n'est pas utilisé après un refus des règles robots, un HTTP 403/429 ou un refus des contrôles réseau.

Les erreurs de configuration, robots, challenge, HTTP, fournisseur et contenu sont distinguées et partagées par la homepage et l'espace gestionnaire. Le statut HTTP reçu à l'étape robots est conservé dans la réponse API expurgée.

Les variantes de langue Booking correspondant au même établissement sont acceptées sans accepter un autre établissement. Le parseur traite davantage de titres anglais d'équipements. Le texte fourni par le connecteur, la localisation et les candidats photographiques ne sont plus perdus lors de la projection vers l'aperçu. Les résultats de recherche ne sont pas présentés comme un établissement importé.

L'import Airbnb conserve son chemin direct et ses contrôles photographiques.

## Sources réelles et résultats du moteur local

Ces résultats sont ceux du moteur exécuté sur de vraies réponses réseau. Ils ne constituent pas une validation de rendu distant.

| URL Booking | Résultat du moteur | Localisation | Rubriques non vides | Photos / candidats | Durée |
| --- | --- | --- | --- | --- | --- |
| /hotel/fr/negresco.fr.html | Hotel Le Negresco | Nice | 13 | 10 candidats | 9,50 s |
| /hotel/gr/amalia.en-gb.html | Amalia Hotel Athens | Athens | 3 avant amélioration des titres anglais | 9 références | 9,03 s |
| /hotel/fr/le-six.fr.html | Hotel Le Six | Paris | 12 | 9 références | 9,73 s |
| /hotel/gr/vallais-villa.fr.html | Vallais Villa | Imerovigli | 14 | 8 références | 7,48 s |
| /hotel/fr/promenade-des-anglais-a-cote-du-negresco.fr.html | Échec réel | Réponse de recherche Nice | Aucun livret accepté | Aucune photo validée | 10,17 s |

Les références photographiques ne prouvent ni le téléchargement ni le droit de conservation commerciale. Aucun droit n'a été coché pour la recette gestionnaire et aucune photo tierce n'a été persistée par cette recette.

## Recette distante réelle

Homepage, session anonyme protégée par Vercel :
- Amalia, Le Negresco et Vallais Villa atteignent le contrôle robots de Booking.
- Aucun message d'autorisation NONA.
- Le Negresco a également été testé à 1440 et 390 pixels.
- Aucun succès d'import Booking distant déclaré.

Gestionnaire TEST existant :
- Connexion réelle réussie sans création de compte.
- Import de Le Negresco depuis /app/import-url.
- Même résultat source : ok=false, source=booking, reason=blocked, stage=robots, httpStatus=202.
- Aucun brouillon créé, aucune photo importée, aucune publication.
- La réponse HTTP de la fonction NONA est lisible et expurgée. 202 désigne ici la réponse de Booking à robots.txt, pas le statut de la fonction NONA.

Non-régression Airbnb dans le navigateur de la Preview :
- https://www.airbnb.fr/rooms/21751466
- Titre visible : Villa Porto-Vecchio avec Piscine privée.
- 8 informations extraites, rubriques Adresse, Le logement et Équipements.
- Photo de l'annonce et indication TEST / droits à vérifier présentes.
- Les trois services fictifs restent présents dans le téléphone.

## Preuves locales hors Git

Dans output/nona-commercial-browser-tools/ :
- booking-provider-results-20261130.json
- booking-engine-results-20261130.json
- booking-restored-engine-results-20261130.json
- booking-remote-diagnostic-20261130.json
- booking-remote-1440-20261130.png
- booking-remote-390-20261130.png
- booking-manager-remote-20261130.png

Aucun contenu HTML brut ni secret dans ce rapport. Les preuves ne doivent pas être confondues avec une sauvegarde des sources.

## Vérifications

- Vitest final : 769 réussis, 4 ignorés.
- Tests Node : 23 réussis, 1 ignoré.
- TypeScript : réussi.
- Lint des fichiers modifiés : réussi.
- Intégrité des migrations : 29 vérifiées.
- Compilation Vercel : READY en staging.
- Sauvegarde distante 14dc0e4 confirmée par lecture de la référence Git.
- Modification antérieure de scripts/validation/beta-security.ps1 préservée, hors correctif.

## Limite et suite

La prochaine action utile est d'obtenir une réponse robots normale dans un environnement autorisé ou une voie d'accès expressément disponible. Supprimer ce contrôle, changer d'identité réseau pour éviter le refus, utiliser un proxy renforcé ou prétendre que le rendu distant fonctionne ne serait pas une correction de cette limite. Aucun changement de protection ni dépense n'a été effectué. La bêta demeure fermée.

