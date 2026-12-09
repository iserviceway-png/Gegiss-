-- GEGISS — journal d'audit par déclencheurs (MySQL / MariaDB). Optionnel mais recommandé.
-- Nécessite le privilège TRIGGER. L'API peut renseigner l'auteur par :  SET @app_user_id = 42, @app_ip = '1.2.3.4';
-- À importer avec le client mysql en ligne de commande (les blocs DELIMITER ne passent pas dans tous les outils web).

DROP TRIGGER IF EXISTS `trg_users_audit_insert`;
DELIMITER $$
CREATE TRIGGER `trg_users_audit_insert` AFTER INSERT ON `users` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'insert', 'users', NEW.`id`, JSON_OBJECT('old', NULL, 'new', JSON_OBJECT('id', NEW.`id`, 'login', NEW.`login`, 'full_name', NEW.`full_name`, 'role_id', NEW.`role_id`, 'union_id', NEW.`union_id`, 'federation_id', NEW.`federation_id`, 'district_id', NEW.`district_id`, 'church_id', NEW.`church_id`, 'department', NEW.`department`, 'is_active', NEW.`is_active`, 'is_super', NEW.`is_super`, 'must_change_pw', NEW.`must_change_pw`, 'failed_attempts', NEW.`failed_attempts`, 'locked_until', NEW.`locked_until`, 'last_login_at', NEW.`last_login_at`, 'last_login_ip', NEW.`last_login_ip`, 'password_changed_at', NEW.`password_changed_at`, 'face_enrolled', NEW.`face_enrolled`, 'created_by', NEW.`created_by`, 'legacy_id', NEW.`legacy_id`, 'created_at', NEW.`created_at`, 'updated_at', NEW.`updated_at`)), @app_ip);
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_users_audit_update`;
DELIMITER $$
CREATE TRIGGER `trg_users_audit_update` AFTER UPDATE ON `users` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'update', 'users', NEW.`id`, JSON_OBJECT('old', JSON_OBJECT('id', OLD.`id`, 'login', OLD.`login`, 'full_name', OLD.`full_name`, 'role_id', OLD.`role_id`, 'union_id', OLD.`union_id`, 'federation_id', OLD.`federation_id`, 'district_id', OLD.`district_id`, 'church_id', OLD.`church_id`, 'department', OLD.`department`, 'is_active', OLD.`is_active`, 'is_super', OLD.`is_super`, 'must_change_pw', OLD.`must_change_pw`, 'failed_attempts', OLD.`failed_attempts`, 'locked_until', OLD.`locked_until`, 'last_login_at', OLD.`last_login_at`, 'last_login_ip', OLD.`last_login_ip`, 'password_changed_at', OLD.`password_changed_at`, 'face_enrolled', OLD.`face_enrolled`, 'created_by', OLD.`created_by`, 'legacy_id', OLD.`legacy_id`, 'created_at', OLD.`created_at`, 'updated_at', OLD.`updated_at`), 'new', JSON_OBJECT('id', NEW.`id`, 'login', NEW.`login`, 'full_name', NEW.`full_name`, 'role_id', NEW.`role_id`, 'union_id', NEW.`union_id`, 'federation_id', NEW.`federation_id`, 'district_id', NEW.`district_id`, 'church_id', NEW.`church_id`, 'department', NEW.`department`, 'is_active', NEW.`is_active`, 'is_super', NEW.`is_super`, 'must_change_pw', NEW.`must_change_pw`, 'failed_attempts', NEW.`failed_attempts`, 'locked_until', NEW.`locked_until`, 'last_login_at', NEW.`last_login_at`, 'last_login_ip', NEW.`last_login_ip`, 'password_changed_at', NEW.`password_changed_at`, 'face_enrolled', NEW.`face_enrolled`, 'created_by', NEW.`created_by`, 'legacy_id', NEW.`legacy_id`, 'created_at', NEW.`created_at`, 'updated_at', NEW.`updated_at`)), @app_ip);
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_users_audit_delete`;
DELIMITER $$
CREATE TRIGGER `trg_users_audit_delete` AFTER DELETE ON `users` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'delete', 'users', OLD.`id`, JSON_OBJECT('old', JSON_OBJECT('id', OLD.`id`, 'login', OLD.`login`, 'full_name', OLD.`full_name`, 'role_id', OLD.`role_id`, 'union_id', OLD.`union_id`, 'federation_id', OLD.`federation_id`, 'district_id', OLD.`district_id`, 'church_id', OLD.`church_id`, 'department', OLD.`department`, 'is_active', OLD.`is_active`, 'is_super', OLD.`is_super`, 'must_change_pw', OLD.`must_change_pw`, 'failed_attempts', OLD.`failed_attempts`, 'locked_until', OLD.`locked_until`, 'last_login_at', OLD.`last_login_at`, 'last_login_ip', OLD.`last_login_ip`, 'password_changed_at', OLD.`password_changed_at`, 'face_enrolled', OLD.`face_enrolled`, 'created_by', OLD.`created_by`, 'legacy_id', OLD.`legacy_id`, 'created_at', OLD.`created_at`, 'updated_at', OLD.`updated_at`), 'new', NULL), @app_ip);
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_user_module_rights_audit_insert`;
DELIMITER $$
CREATE TRIGGER `trg_user_module_rights_audit_insert` AFTER INSERT ON `user_module_rights` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'insert', 'user_module_rights', NEW.`id`, JSON_OBJECT('old', NULL, 'new', JSON_OBJECT('id', NEW.`id`, 'user_id', NEW.`user_id`, 'module', NEW.`module`, 'can_view', NEW.`can_view`, 'can_add', NEW.`can_add`, 'can_edit', NEW.`can_edit`, 'can_delete', NEW.`can_delete`, 'created_at', NEW.`created_at`, 'updated_at', NEW.`updated_at`)), @app_ip);
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_user_module_rights_audit_update`;
DELIMITER $$
CREATE TRIGGER `trg_user_module_rights_audit_update` AFTER UPDATE ON `user_module_rights` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'update', 'user_module_rights', NEW.`id`, JSON_OBJECT('old', JSON_OBJECT('id', OLD.`id`, 'user_id', OLD.`user_id`, 'module', OLD.`module`, 'can_view', OLD.`can_view`, 'can_add', OLD.`can_add`, 'can_edit', OLD.`can_edit`, 'can_delete', OLD.`can_delete`, 'created_at', OLD.`created_at`, 'updated_at', OLD.`updated_at`), 'new', JSON_OBJECT('id', NEW.`id`, 'user_id', NEW.`user_id`, 'module', NEW.`module`, 'can_view', NEW.`can_view`, 'can_add', NEW.`can_add`, 'can_edit', NEW.`can_edit`, 'can_delete', NEW.`can_delete`, 'created_at', NEW.`created_at`, 'updated_at', NEW.`updated_at`)), @app_ip);
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_user_module_rights_audit_delete`;
DELIMITER $$
CREATE TRIGGER `trg_user_module_rights_audit_delete` AFTER DELETE ON `user_module_rights` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'delete', 'user_module_rights', OLD.`id`, JSON_OBJECT('old', JSON_OBJECT('id', OLD.`id`, 'user_id', OLD.`user_id`, 'module', OLD.`module`, 'can_view', OLD.`can_view`, 'can_add', OLD.`can_add`, 'can_edit', OLD.`can_edit`, 'can_delete', OLD.`can_delete`, 'created_at', OLD.`created_at`, 'updated_at', OLD.`updated_at`), 'new', NULL), @app_ip);
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_members_audit_insert`;
DELIMITER $$
CREATE TRIGGER `trg_members_audit_insert` AFTER INSERT ON `members` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'insert', 'members', NEW.`id`, JSON_OBJECT('old', NULL, 'new', JSON_OBJECT('id', NEW.`id`, 'church_id', NEW.`church_id`, 'full_name', NEW.`full_name`, 'gender', NEW.`gender`, 'status', NEW.`status`, 'category', NEW.`category`, 'member_no', NEW.`member_no`, 'birth_date', NEW.`birth_date`, 'age', NEW.`age`, 'phone', NEW.`phone`, 'address', NEW.`address`, 'department_id', NEW.`department_id`, 'is_baptised', NEW.`is_baptised`, 'baptised_at', NEW.`baptised_at`, 'joined_at', NEW.`joined_at`, 'from_baptism', NEW.`from_baptism`, 'created_by', NEW.`created_by`, 'legacy_id', NEW.`legacy_id`, 'created_at', NEW.`created_at`, 'updated_at', NEW.`updated_at`)), @app_ip);
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_members_audit_update`;
DELIMITER $$
CREATE TRIGGER `trg_members_audit_update` AFTER UPDATE ON `members` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'update', 'members', NEW.`id`, JSON_OBJECT('old', JSON_OBJECT('id', OLD.`id`, 'church_id', OLD.`church_id`, 'full_name', OLD.`full_name`, 'gender', OLD.`gender`, 'status', OLD.`status`, 'category', OLD.`category`, 'member_no', OLD.`member_no`, 'birth_date', OLD.`birth_date`, 'age', OLD.`age`, 'phone', OLD.`phone`, 'address', OLD.`address`, 'department_id', OLD.`department_id`, 'is_baptised', OLD.`is_baptised`, 'baptised_at', OLD.`baptised_at`, 'joined_at', OLD.`joined_at`, 'from_baptism', OLD.`from_baptism`, 'created_by', OLD.`created_by`, 'legacy_id', OLD.`legacy_id`, 'created_at', OLD.`created_at`, 'updated_at', OLD.`updated_at`), 'new', JSON_OBJECT('id', NEW.`id`, 'church_id', NEW.`church_id`, 'full_name', NEW.`full_name`, 'gender', NEW.`gender`, 'status', NEW.`status`, 'category', NEW.`category`, 'member_no', NEW.`member_no`, 'birth_date', NEW.`birth_date`, 'age', NEW.`age`, 'phone', NEW.`phone`, 'address', NEW.`address`, 'department_id', NEW.`department_id`, 'is_baptised', NEW.`is_baptised`, 'baptised_at', NEW.`baptised_at`, 'joined_at', NEW.`joined_at`, 'from_baptism', NEW.`from_baptism`, 'created_by', NEW.`created_by`, 'legacy_id', NEW.`legacy_id`, 'created_at', NEW.`created_at`, 'updated_at', NEW.`updated_at`)), @app_ip);
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_members_audit_delete`;
DELIMITER $$
CREATE TRIGGER `trg_members_audit_delete` AFTER DELETE ON `members` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'delete', 'members', OLD.`id`, JSON_OBJECT('old', JSON_OBJECT('id', OLD.`id`, 'church_id', OLD.`church_id`, 'full_name', OLD.`full_name`, 'gender', OLD.`gender`, 'status', OLD.`status`, 'category', OLD.`category`, 'member_no', OLD.`member_no`, 'birth_date', OLD.`birth_date`, 'age', OLD.`age`, 'phone', OLD.`phone`, 'address', OLD.`address`, 'department_id', OLD.`department_id`, 'is_baptised', OLD.`is_baptised`, 'baptised_at', OLD.`baptised_at`, 'joined_at', OLD.`joined_at`, 'from_baptism', OLD.`from_baptism`, 'created_by', OLD.`created_by`, 'legacy_id', OLD.`legacy_id`, 'created_at', OLD.`created_at`, 'updated_at', OLD.`updated_at`), 'new', NULL), @app_ip);
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_finance_entries_audit_insert`;
DELIMITER $$
CREATE TRIGGER `trg_finance_entries_audit_insert` AFTER INSERT ON `finance_entries` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'insert', 'finance_entries', NEW.`id`, JSON_OBJECT('old', NULL, 'new', JSON_OBJECT('id', NEW.`id`, 'church_id', NEW.`church_id`, 'entry_type', NEW.`entry_type`, 'category', NEW.`category`, 'amount', NEW.`amount`, 'currency', NEW.`currency`, 'entry_date', NEW.`entry_date`, 'donor_id', NEW.`donor_id`, 'created_by', NEW.`created_by`, 'label', NEW.`label`, 'source', NEW.`source`, 'status', NEW.`status`, 'reference', NEW.`reference`, 'department_id', NEW.`department_id`, 'validated_by', NEW.`validated_by`, 'validated_at', NEW.`validated_at`, 'legacy_id', NEW.`legacy_id`, 'created_at', NEW.`created_at`, 'updated_at', NEW.`updated_at`)), @app_ip);
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_finance_entries_audit_update`;
DELIMITER $$
CREATE TRIGGER `trg_finance_entries_audit_update` AFTER UPDATE ON `finance_entries` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'update', 'finance_entries', NEW.`id`, JSON_OBJECT('old', JSON_OBJECT('id', OLD.`id`, 'church_id', OLD.`church_id`, 'entry_type', OLD.`entry_type`, 'category', OLD.`category`, 'amount', OLD.`amount`, 'currency', OLD.`currency`, 'entry_date', OLD.`entry_date`, 'donor_id', OLD.`donor_id`, 'created_by', OLD.`created_by`, 'label', OLD.`label`, 'source', OLD.`source`, 'status', OLD.`status`, 'reference', OLD.`reference`, 'department_id', OLD.`department_id`, 'validated_by', OLD.`validated_by`, 'validated_at', OLD.`validated_at`, 'legacy_id', OLD.`legacy_id`, 'created_at', OLD.`created_at`, 'updated_at', OLD.`updated_at`), 'new', JSON_OBJECT('id', NEW.`id`, 'church_id', NEW.`church_id`, 'entry_type', NEW.`entry_type`, 'category', NEW.`category`, 'amount', NEW.`amount`, 'currency', NEW.`currency`, 'entry_date', NEW.`entry_date`, 'donor_id', NEW.`donor_id`, 'created_by', NEW.`created_by`, 'label', NEW.`label`, 'source', NEW.`source`, 'status', NEW.`status`, 'reference', NEW.`reference`, 'department_id', NEW.`department_id`, 'validated_by', NEW.`validated_by`, 'validated_at', NEW.`validated_at`, 'legacy_id', NEW.`legacy_id`, 'created_at', NEW.`created_at`, 'updated_at', NEW.`updated_at`)), @app_ip);
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_finance_entries_audit_delete`;
DELIMITER $$
CREATE TRIGGER `trg_finance_entries_audit_delete` AFTER DELETE ON `finance_entries` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'delete', 'finance_entries', OLD.`id`, JSON_OBJECT('old', JSON_OBJECT('id', OLD.`id`, 'church_id', OLD.`church_id`, 'entry_type', OLD.`entry_type`, 'category', OLD.`category`, 'amount', OLD.`amount`, 'currency', OLD.`currency`, 'entry_date', OLD.`entry_date`, 'donor_id', OLD.`donor_id`, 'created_by', OLD.`created_by`, 'label', OLD.`label`, 'source', OLD.`source`, 'status', OLD.`status`, 'reference', OLD.`reference`, 'department_id', OLD.`department_id`, 'validated_by', OLD.`validated_by`, 'validated_at', OLD.`validated_at`, 'legacy_id', OLD.`legacy_id`, 'created_at', OLD.`created_at`, 'updated_at', OLD.`updated_at`), 'new', NULL), @app_ip);
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_finance_transfers_audit_insert`;
DELIMITER $$
CREATE TRIGGER `trg_finance_transfers_audit_insert` AFTER INSERT ON `finance_transfers` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'insert', 'finance_transfers', NEW.`id`, JSON_OBJECT('old', NULL, 'new', JSON_OBJECT('id', NEW.`id`, 'church_id', NEW.`church_id`, 'member_id', NEW.`member_id`, 'direction', NEW.`direction`, 'amount', NEW.`amount`, 'currency', NEW.`currency`, 'label', NEW.`label`, 'ref', NEW.`ref`, 'status', NEW.`status`, 'is_final', NEW.`is_final`, 'legacy_id', NEW.`legacy_id`, 'created_at', NEW.`created_at`, 'updated_at', NEW.`updated_at`)), @app_ip);
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_finance_transfers_audit_update`;
DELIMITER $$
CREATE TRIGGER `trg_finance_transfers_audit_update` AFTER UPDATE ON `finance_transfers` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'update', 'finance_transfers', NEW.`id`, JSON_OBJECT('old', JSON_OBJECT('id', OLD.`id`, 'church_id', OLD.`church_id`, 'member_id', OLD.`member_id`, 'direction', OLD.`direction`, 'amount', OLD.`amount`, 'currency', OLD.`currency`, 'label', OLD.`label`, 'ref', OLD.`ref`, 'status', OLD.`status`, 'is_final', OLD.`is_final`, 'legacy_id', OLD.`legacy_id`, 'created_at', OLD.`created_at`, 'updated_at', OLD.`updated_at`), 'new', JSON_OBJECT('id', NEW.`id`, 'church_id', NEW.`church_id`, 'member_id', NEW.`member_id`, 'direction', NEW.`direction`, 'amount', NEW.`amount`, 'currency', NEW.`currency`, 'label', NEW.`label`, 'ref', NEW.`ref`, 'status', NEW.`status`, 'is_final', NEW.`is_final`, 'legacy_id', NEW.`legacy_id`, 'created_at', NEW.`created_at`, 'updated_at', NEW.`updated_at`)), @app_ip);
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_finance_transfers_audit_delete`;
DELIMITER $$
CREATE TRIGGER `trg_finance_transfers_audit_delete` AFTER DELETE ON `finance_transfers` FOR EACH ROW
BEGIN
  INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `detail`, `ip`)
  VALUES (@app_user_id, 'delete', 'finance_transfers', OLD.`id`, JSON_OBJECT('old', JSON_OBJECT('id', OLD.`id`, 'church_id', OLD.`church_id`, 'member_id', OLD.`member_id`, 'direction', OLD.`direction`, 'amount', OLD.`amount`, 'currency', OLD.`currency`, 'label', OLD.`label`, 'ref', OLD.`ref`, 'status', OLD.`status`, 'is_final', OLD.`is_final`, 'legacy_id', OLD.`legacy_id`, 'created_at', OLD.`created_at`, 'updated_at', OLD.`updated_at`), 'new', NULL), @app_ip);
END$$
DELIMITER ;

-- audit_logs : insertion seule
DROP TRIGGER IF EXISTS `trg_audit_logs_no_update`;
DROP TRIGGER IF EXISTS `trg_audit_logs_no_delete`;
DELIMITER $$
CREATE TRIGGER `trg_audit_logs_no_update` BEFORE UPDATE ON `audit_logs` FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs est en insertion seule';
END$$
CREATE TRIGGER `trg_audit_logs_no_delete` BEFORE DELETE ON `audit_logs` FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs est en insertion seule';
END$$
DELIMITER ;
