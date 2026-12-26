# SYNERGI.2 RP
Intranet fictif de jeu de rôle (non officiel).

## Installation
1. Créez un projet sur supabase.com.
2. SQL Editor : collez le contenu de `supabase.sql`, puis Run.
3. Project Settings > API : copiez l’URL et la clé `anon` dans `config.js`.
4. Créez un dépôt GitHub et envoyez-y ces fichiers (Add file > Upload files).
5. Settings > Pages > Deploy from a branch > `main`, dossier `/ (root)`.
6. Supabase > Authentication > URL Configuration : mettez l’adresse GitHub Pages dans « Site URL ».
7. Créez votre compte sur le site, puis exécutez dans SQL Editor :
   `update profiles set role='admin' where id=(select id from auth.users where email='VOTRE_EMAIL');`

Pour modifier le site : éditez un fichier sur GitHub et validez (Commit). La mise en ligne est automatique.
