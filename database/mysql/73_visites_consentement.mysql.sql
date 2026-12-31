-- GEGISS 73 — Statistiques de visites agrégées (sans IP, sans cookie, après consentement). MySQL. ROLLBACK : DROP TABLE IF EXISTS site_visits;
CREATE TABLE IF NOT EXISTS `site_visits` (
  `day` DATE NOT NULL,
  `page` VARCHAR(80) NOT NULL,
  `hits` BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`day`,`page`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
