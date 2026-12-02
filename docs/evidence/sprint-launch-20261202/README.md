# Preuves du sprint du 2 décembre 2026

- privacy.json : migration des snapshots existants, accès anonymes et authentifiés, conservation des originaux/archives, confidentialité du concierge, cinq séjours HTTP et navigateur mobile contre Supabase TEST réel.
- canonical-and-remote.json : champ access sans marquage privé, défaut privé conservé et vérification manuelle du livret distant FR/EN dans la session SSO autorisée.
- onboarding.json : invitation fictive officielle et récupération par API ; première création mobile. Aucun acheminement d’e-mail ni formulaire de réinitialisation validé.
- pilot-flow.json : publication mobile, QR, visiteur, messages via véritables endpoints, réponse gestionnaire UI et réception de commande gratuite UI ; mise en page 390/1440 px. La création du service via UI a été effectuée dans une exécution précédente du même harnais et le même service a ensuite été réutilisé.
- message-ui.json : formulaire voyageur mobile, réponse gestionnaire et lecture de la réponse dans le même formulaire voyageur, tous réellement exécutés.
- backup-monitoring.json : copie chiffrée hors Git de onze tables du pilote et des octets d’un média privé, restauration d’une ligne fictive et d’une copie Storage, réception d’une alerte interne TEST. Ce n’est pas une sauvegarde PostgreSQL/Auth complète ni une preuve de supervision planifiée.
- ops-followup.json : vrais runs NONA-OPS, sauvegarde complète DB/Auth récente, panne de récupération médias localisée, correctif sauvegardé et santé planifiée ; remplace la conclusion initiale d’accès absent dans backup-monitoring.json.
- client-scan.json : scan de compilation explicitement configurée sur le backend TEST.

Les captures sont locales contre le véritable backend TEST : le QR pointe donc vers loopback. Elles ne prouvent pas le parcours gestionnaire distant. Aucun mot de passe, clé, jeton de séjour, session ou contenu chiffré de sauvegarde n’est conservé ici. Les données visibles sont fictives.

Les attentes initiales avant hydratation, sélecteurs ambigus et lecture d’un corps réseau annulé par le double effet du serveur de développement ont été corrigées dans le harnais ; elles ne sont pas déclarées comme bugs applicatifs. Le contrôle final complet a été exécuté avec la configuration publique TEST sans imposer VERCEL_ENV à tous les tests unitaires. Le premier paquet Vercel a échoué sur npm ci faute de verrou npm ; le second utilise bun.lock figé et le preset Vercel, et est READY.
