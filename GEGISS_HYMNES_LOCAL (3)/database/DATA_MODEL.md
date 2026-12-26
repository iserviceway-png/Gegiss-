# Modèle de données GEGISS

**169 tables relationnelles** (MySQL 8 / MariaDB 10.4+ et PostgreSQL 13+, structure identique).

- Clés étrangères : **244**
- Colonnes `legacy_id` : identifiants de l'application (localStorage) pour importer les données existantes sans perdre les liens.
- Colonnes `extra` (JSON/JSONB) : attributs propres à un module, non relationnels.

| # | Table | Rôle | Colonnes | Clés étrangères |
|---|---|---|---|---|
| 1 | `unions` | Unions (niveau supérieur) | 6 | — |
| 2 | `federations` | Fédérations / Missions / Associations | 7 | `unions` |
| 3 | `districts` | Districts pastoraux | 6 | `federations` |
| 4 | `churches` | Églises locales (profil et abonnement) | 23 | `districts` |
| 5 | `currencies` | Monnaies prises en charge | 7 | — |
| 6 | `church_currencies` | Monnaies utilisées par église | 5 | `churches` |
| 7 | `roles` | Rôles applicatifs | 4 | — |
| 8 | `permissions` | Permissions par module et action | 4 | — |
| 9 | `role_permissions` | Rôle ↔ permission | 2 | `permissions`, `roles` |
| 10 | `users` | Comptes utilisateurs | 24 | `churches`, `districts`, `federations`, `roles`, `unions`, `users` |
| 11 | `user_module_rights` | Droits fins par utilisateur et module | 9 | `users` |
| 12 | `user_sessions` | Sessions serveur (jetons hachés) | 9 | `users` |
| 13 | `login_attempts` | Journal des tentatives de connexion | 8 | — |
| 14 | `password_resets` | Réinitialisations de mot de passe | 7 | `users` |
| 15 | `api_tokens` | Jetons d'API (hachés, avec portée) | 11 | `churches`, `users` |
| 16 | `blocked_ips` | Adresses IP bloquées | 6 | — |
| 17 | `rate_limits` | Compteurs de limitation de débit | 5 | — |
| 18 | `audit_logs` | Journal d'audit inaltérable (insertion seule) | 11 | — |
| 19 | `security_alerts` | Alertes de sécurité | 9 | `users` |
| 20 | `data_trash` | Corbeille (suppressions récupérables) | 7 | `users` |
| 21 | `user_archives` | Comptes archivés | 11 | `users` |
| 22 | `uco_devices` | Appareils enregistrés (espace UCO) | 7 | `churches` |
| 23 | `app_settings` | Paramètres généraux (clé/valeur) | 6 | `churches` |
| 24 | `relay_items` | Relais de synchronisation messagerie/courrier | 8 | — |
| 25 | `departments` | Départements de l'église | 12 | `churches` |
| 26 | `members` | Membres | 21 | `churches`, `departments` |
| 27 | `department_members` | Départements ↔ membres | 7 | `departments`, `members` |
| 28 | `member_numbers` | Numéros d'identification des membres | 11 | `churches`, `members` |
| 29 | `member_cards` | Cartes membres (clé QR hachée) | 7 | `members` |
| 30 | `card_prints` | Impressions de cartes | 6 | `members`, `users` |
| 31 | `member_archives` | Dossiers de membres archivés | 10 | `churches` |
| 32 | `status_requests` | Demandes de changement de statut | 11 | `churches`, `members` |
| 33 | `member_transfers` | Transferts de membres entre églises | 15 | `churches`, `members` |
| 34 | `baptisms` | Baptêmes | 15 | `churches`, `members` |
| 35 | `visitors` | Visiteurs | 13 | `churches` |
| 36 | `visitor_visits` | Passages des visiteurs | 5 | `visitors` |
| 37 | `elders` | Anciens d'église (anciennat) | 12 | `churches`, `members` |
| 38 | `elder_messages` | Messages de l'anciennat | 9 | `churches`, `elders` |
| 39 | `committee_members` | Comité d'église | 13 | `churches`, `members` |
| 40 | `talents` | Talents des membres | 10 | `churches`, `members` |
| 41 | `member_notifications` | Notifications aux membres | 12 | `members` |
| 42 | `personal_ministries` | Ministère personnel | 13 | `churches` |
| 43 | `pastoral_visits` | Visites pastorales | 11 | `churches`, `members` |
| 44 | `church_issues` | Problèmes signalés | 9 | `churches` |
| 45 | `church_events` | Événements de l'église | 11 | `churches` |
| 46 | `pastor_assignments` | Affectations des pasteurs | 14 | `churches`, `federations` |
| 47 | `activities` | Activités | 11 | `churches`, `departments` |
| 48 | `department_events` | Événements de département | 11 | `churches`, `departments` |
| 49 | `department_finance_entries` | Finances des départements | 16 | `churches`, `departments` |
| 50 | `ja_club_types` | Types de clubs JA | 5 | — |
| 51 | `ja_clubs` | Clubs Jeunesse Adventiste | 8 | `churches`, `ja_club_types` |
| 52 | `ja_club_members` | Membres des clubs JA | 6 | `ja_clubs`, `members` |
| 53 | `ja_logs` | Journal de la jeunesse | 6 | `churches` |
| 54 | `worship_services` | Cultes | 12 | `churches` |
| 55 | `weekly_programs` | Programme de la semaine | 11 | `churches` |
| 56 | `pastor_programs` | Programme du pasteur | 10 | `churches` |
| 57 | `worship_events` | Gestion des cultes — événements | 9 | `churches` |
| 58 | `worship_program_items` | Gestion des cultes — déroulement | 11 | `churches`, `worship_events` |
| 59 | `worship_assignments` | Gestion des cultes — responsables | 10 | `churches`, `members`, `worship_events` |
| 60 | `sabbath_lessons` | Leçons de l'école du sabbat | 10 | `churches` |
| 61 | `worship_music` | Musique des cultes | 9 | `churches`, `worship_events` |
| 62 | `worship_groups` | Groupes de culte | 7 | `churches` |
| 63 | `worship_rehearsals` | Répétitions | 9 | `churches` |
| 64 | `church_announcements` | Annonces de l'église | 10 | `churches` |
| 65 | `worship_collections` | Collectes de culte | 10 | `churches`, `worship_events` |
| 66 | `worship_followups` | Suivi des cultes | 9 | `churches`, `worship_events` |
| 67 | `worship_logistics` | Logistique des cultes | 10 | `churches`, `worship_events` |
| 68 | `worship_attendance` | Présences aux cultes | 10 | `churches`, `members`, `worship_events` |
| 69 | `worship_templates` | Modèles de déroulement | 7 | `churches` |
| 70 | `attendance_records` | Pointage de présence | 9 | `churches`, `members` |
| 71 | `service_plans` | Plans de service | 8 | `churches` |
| 72 | `church_notifications` | Notifications d'église | 9 | `churches` |
| 73 | `music_plans` | Plans de musique | 7 | `churches` |
| 74 | `music_calendar` | Calendrier de musique | 8 | `churches` |
| 75 | `teachings` | Enseignements publics | 16 | `churches` |
| 76 | `teaching_votes` | Votes sur les enseignements | 7 | `teachings` |
| 77 | `teaching_documents` | Documents d'enseignement | 9 | `teachings` |
| 78 | `public_files` | Fichiers publics | 9 | `churches` |
| 79 | `hymn_files` | Fichiers de cantiques | 8 | `churches` |
| 80 | `finance_entries` | Entrées et sorties financières | 20 | `churches`, `departments`, `members`, `users` |
| 81 | `finance_accounts` | Comptes / soldes par monnaie | 7 | `churches` |
| 82 | `finance_transfers` | Transferts financiers | 14 | `churches`, `members` |
| 83 | `budgets` | Budgets | 10 | `churches` |
| 84 | `church_needs` | Besoins / demandes de financement | 13 | `churches` |
| 85 | `fiscal_closings` | Clôtures annuelles | 8 | `churches` |
| 86 | `finance_locks` | Verrous de périodes financières | 7 | `churches` |
| 87 | `treasury_archives` | Archives de trésorerie | 15 | `churches` |
| 88 | `clergy_services` | Rémunération du clergé — services | 6 | `federations` |
| 89 | `clergy_grades` | Rémunération du clergé — grades | 7 | — |
| 90 | `clergy_members` | Rémunération du clergé — personnel | 11 | `churches`, `clergy_grades`, `clergy_services` |
| 91 | `clergy_pay_cycles` | Rémunération du clergé — cycles | 9 | `federations` |
| 92 | `clergy_advances` | Avances sur salaire | 17 | `churches`, `clergy_members` |
| 93 | `clergy_advance_repayments` | Remboursements d'avances | 6 | `clergy_advances` |
| 94 | `clergy_documents` | Documents de rémunération | 8 | `churches` |
| 95 | `reports` | Rapports (église → fédération → union) | 17 | `users` |
| 96 | `report_validations` | Validations de rapports | 6 | `reports`, `users` |
| 97 | `report_kpis` | Indicateurs de rapport | 7 | `reports` |
| 98 | `assets` | Biens de l'église | 19 | `churches` |
| 99 | `asset_operations` | Opérations sur les biens | 9 | `assets` |
| 100 | `asset_files` | Pièces jointes des biens | 8 | `assets` |
| 101 | `asset_history` | Historique des biens | 6 | `assets` |
| 102 | `asset_archives` | Biens archivés | 8 | `assets` |
| 103 | `documents` | Documents du secrétariat | 16 | `churches` |
| 104 | `document_attachments` | Pièces jointes des documents | 9 | `documents` |
| 105 | `correspondences` | Correspondance entre églises / fédérations | 22 | `churches`, `documents` |
| 106 | `correspondence_attachments` | Pièces jointes de la correspondance | 9 | `correspondences` |
| 107 | `contact_messages` | Messages de contact / secrétariat | 16 | `churches` |
| 108 | `courrier_directions` | Courrier — directions | 9 | — |
| 109 | `courrier_directeurs` | Courrier — directeurs | 12 | `courrier_directions`, `users` |
| 110 | `courrier_secretaires` | Courrier — secrétaires | 10 | `courrier_directeurs`, `courrier_directions`, `users` |
| 111 | `courriers` | Courrier — courriers enregistrés | 28 | `churches`, `courrier_directeurs`, `courrier_directions`, `courrier_secretaires`, `users` |
| 112 | `courrier_circuits` | Courrier — circuit de traitement | 14 | `courriers` |
| 113 | `courrier_instructions` | Courrier — instructions | 12 | `courrier_directeurs`, `courrier_secretaires`, `courriers` |
| 114 | `courrier_reponses` | Courrier — réponses | 13 | `courriers`, `users` |
| 115 | `courrier_corrections` | Courrier — corrections demandées | 13 | `courrier_directeurs`, `courrier_reponses`, `courrier_secretaires`, `courriers` |
| 116 | `courrier_transferts` | Courrier — transferts | 10 | `courrier_directeurs`, `courriers` |
| 117 | `courrier_pieces_jointes` | Courrier — pièces jointes | 12 | `courrier_reponses`, `courriers`, `users` |
| 118 | `courrier_validations` | Courrier — validations | 11 | `courrier_directeurs`, `courrier_reponses`, `courriers` |
| 119 | `courrier_envois` | Courrier — envois | 12 | `courriers`, `users` |
| 120 | `courrier_representations` | Courrier — représentations | 15 | `courrier_directeurs`, `courriers` |
| 121 | `courrier_archives` | Courrier — archives | 11 | `courriers`, `users` |
| 122 | `courrier_historique` | Courrier — historique | 10 | `courriers`, `users` |
| 123 | `courrier_notifications` | Courrier — notifications | 10 | `courriers`, `users` |
| 124 | `mails` | Courrier (ancien modèle) | 14 | `users` |
| 125 | `mail_tracking` | Suivi de l'ancien courrier | 6 | `mails`, `users` |
| 126 | `chat_messages` | Discussions entre utilisateurs / membres | 12 | `churches` |
| 127 | `private_chats` | Discussions privées | 8 | — |
| 128 | `private_groups` | Groupes privés | 7 | — |
| 129 | `private_group_messages` | Messages de groupes privés | 7 | `private_groups` |
| 130 | `church_groups` | Groupes de discussion d'église | 7 | `churches` |
| 131 | `church_group_messages` | Messages des groupes d'église | 8 | `church_groups`, `churches` |
| 132 | `call_logs` | Appels audio / vidéo | 12 | `churches` |
| 133 | `pastor_messages` | Messages pastoraux | 8 | `churches` |
| 134 | `member_peers` | Contacts entre membres | 7 | `members` |
| 135 | `federation_accounts` | Responsables de fédération (comptes) | 22 | `federations`, `users` |
| 136 | `federation_chat` | Discussions des fédérations | 12 | `federation_accounts` |
| 137 | `federation_groups` | Groupes inter-fédérations | 6 | — |
| 138 | `federation_group_messages` | Messages des groupes inter-fédérations | 8 | `federation_groups` |
| 139 | `federation_announcements` | Annonces de fédération | 11 | — |
| 140 | `federation_plans` | Plans de fédération | 8 | `federations` |
| 141 | `federation_audits` | Audits de fédération | 13 | `churches`, `federations` |
| 142 | `church_offline_requests` | Églises hors ligne | 7 | `churches` |
| 143 | `sabbath_classes` | École du sabbat — classes | 13 | `churches` |
| 144 | `sabbath_contributions` | École du sabbat — contributions | 10 | `churches`, `members` |
| 145 | `sabbath_visitors` | École du sabbat — visiteurs | 8 | `churches` |
| 146 | `sabbath_class_reports` | École du sabbat — rapports de classes | 8 | `churches`, `sabbath_classes` |
| 147 | `sabbath_transfers` | École du sabbat — transferts | 9 | `churches`, `members`, `sabbath_classes` |
| 148 | `choirs` | Chorales | 7 | `churches` |
| 149 | `choir_members` | Chorale — choristes | 11 | `choirs`, `members` |
| 150 | `choir_attendance` | Chorale — présences | 8 | `choir_members`, `choirs` |
| 151 | `choir_contributions` | Chorale — contributions | 10 | `choir_members`, `choirs` |
| 152 | `choir_assets` | Chorale — patrimoine | 9 | `choirs` |
| 153 | `choir_minutes` | Chorale — procès-verbaux | 8 | `choirs` |
| 154 | `choir_letters` | Chorale — courrier | 9 | `choirs` |
| 155 | `choir_discipline` | Chorale — discipline | 9 | `choir_members`, `choirs` |
| 156 | `choir_plans` | Chorale — planification | 7 | `churches` |
| 157 | `camp_registrations` | Camp / adhésions | 20 | `churches`, `members` |
| 158 | `development_activities` | Développement — activités | 11 | `churches` |
| 159 | `development_transfers` | Développement — transferts | 10 | `churches` |
| 160 | `gcv_records` | Gestion communautaire — fiches | 7 | `churches` |
| 161 | `gcv_reports` | Gestion communautaire — rapports | 7 | `churches` |
| 162 | `education_records` | Éducation — fiches | 7 | `churches` |
| 163 | `progress_tracking` | Parcours / suivi spirituel | 10 | `churches`, `members` |
| 164 | `community_visits` | Visites communautaires | 9 | `churches`, `members` |
| 165 | `handover_records` | Passations | 9 | `churches` |
| 166 | `committee_diffusions` | Diffusions du comité | 8 | `churches` |
| 167 | `about_content` | Page « À propos » | 5 | — |
| 168 | `app_logs` | Journal d'activité applicatif | 6 | — |
| 169 | `schema_migrations` | Versions du schéma | 4 | — |
