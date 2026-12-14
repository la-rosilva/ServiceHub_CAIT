-- =====================================================================
-- ServiceHub — Service Request Management
-- MySQL Schema (DDL)
-- =====================================================================
-- Run:  mysql -u root -p < schema.sql
-- or let the seed script create it automatically.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS servicehub
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE servicehub;

-- Drop in dependency order (useful for re-running during development) --
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS attachments;
DROP TABLE IF EXISTS request_comments;
DROP TABLE IF EXISTS assignment_history;
DROP TABLE IF EXISTS status_history;
DROP TABLE IF EXISTS service_requests;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;

-- ---------------------------------------------------------------------
-- roles : lookup table for RBAC
-- ---------------------------------------------------------------------
CREATE TABLE roles (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(30) NOT NULL UNIQUE,      -- ADMIN, AGENT, USER
  description VARCHAR(150)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- users
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,          -- BCrypt hash
  role_id       INT NOT NULL,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id),
  INDEX idx_users_role (role_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- categories : service catalog categories
-- ---------------------------------------------------------------------
CREATE TABLE categories (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  name             VARCHAR(60) NOT NULL UNIQUE,  -- IT, HR, Facilities...
  description      VARCHAR(200),
  default_sla_hours INT NOT NULL DEFAULT 48,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- service_requests : the core entity
-- ---------------------------------------------------------------------
CREATE TABLE service_requests (
  id                BIGINT AUTO_INCREMENT PRIMARY KEY,
  reference_no      VARCHAR(20) NOT NULL UNIQUE,  -- e.g. SR-2026-000123
  title             VARCHAR(150) NOT NULL,
  description       TEXT NOT NULL,
  category_id       INT NOT NULL,
  priority          ENUM('LOW','MEDIUM','HIGH','URGENT') NOT NULL DEFAULT 'MEDIUM',
  status            ENUM('OPEN','ASSIGNED','IN_PROGRESS','ON_HOLD','RESOLVED','CLOSED','REOPENED','CANCELLED')
                      NOT NULL DEFAULT 'OPEN',
  requester_id      BIGINT NOT NULL,
  assigned_agent_id BIGINT NULL,
  due_at            DATETIME NULL,               -- SLA due date
  resolved_at       DATETIME NULL,
  closed_at         DATETIME NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_req_category  FOREIGN KEY (category_id)       REFERENCES categories(id),
  CONSTRAINT fk_req_requester FOREIGN KEY (requester_id)      REFERENCES users(id),
  CONSTRAINT fk_req_agent     FOREIGN KEY (assigned_agent_id) REFERENCES users(id),
  INDEX idx_req_status    (status),
  INDEX idx_req_priority  (priority),
  INDEX idx_req_requester (requester_id),
  INDEX idx_req_agent     (assigned_agent_id),
  INDEX idx_req_category  (category_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- status_history : audit trail of status changes
-- ---------------------------------------------------------------------
CREATE TABLE status_history (
  id           BIGINT AUTO_INCREMENT PRIMARY KEY,
  request_id   BIGINT NOT NULL,
  old_status   VARCHAR(20),
  new_status   VARCHAR(20) NOT NULL,
  changed_by   BIGINT NOT NULL,
  note         VARCHAR(255),
  changed_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_sh_request FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE,
  CONSTRAINT fk_sh_user    FOREIGN KEY (changed_by) REFERENCES users(id),
  INDEX idx_sh_request (request_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- assignment_history : audit trail of agent assignments
-- ---------------------------------------------------------------------
CREATE TABLE assignment_history (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  request_id    BIGINT NOT NULL,
  from_agent_id BIGINT NULL,
  to_agent_id   BIGINT NOT NULL,
  assigned_by   BIGINT NOT NULL,
  assigned_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ah_request FOREIGN KEY (request_id)    REFERENCES service_requests(id) ON DELETE CASCADE,
  CONSTRAINT fk_ah_to      FOREIGN KEY (to_agent_id)   REFERENCES users(id),
  CONSTRAINT fk_ah_by      FOREIGN KEY (assigned_by)   REFERENCES users(id),
  INDEX idx_ah_request (request_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- request_comments : threaded updates / notes
-- ---------------------------------------------------------------------
CREATE TABLE request_comments (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  request_id  BIGINT NOT NULL,
  author_id   BIGINT NOT NULL,
  body        TEXT NOT NULL,
  is_internal BOOLEAN NOT NULL DEFAULT FALSE,    -- internal agent note vs public reply
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cmt_request FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE,
  CONSTRAINT fk_cmt_author  FOREIGN KEY (author_id)  REFERENCES users(id),
  INDEX idx_cmt_request (request_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- attachments : files on requests / comments
-- ---------------------------------------------------------------------
CREATE TABLE attachments (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  request_id  BIGINT NOT NULL,
  comment_id  BIGINT NULL,
  file_name   VARCHAR(255) NOT NULL,
  file_path   VARCHAR(500) NOT NULL,
  file_size   BIGINT,
  content_type VARCHAR(100),
  uploaded_by BIGINT NOT NULL,
  uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_att_request FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE,
  CONSTRAINT fk_att_comment FOREIGN KEY (comment_id) REFERENCES request_comments(id) ON DELETE CASCADE,
  CONSTRAINT fk_att_user    FOREIGN KEY (uploaded_by) REFERENCES users(id),
  INDEX idx_att_request (request_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- notifications : in-app notifications
-- ---------------------------------------------------------------------
CREATE TABLE notifications (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id     BIGINT NOT NULL,
  request_id  BIGINT NULL,
  message     VARCHAR(255) NOT NULL,
  is_read     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user    FOREIGN KEY (user_id)    REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_notif_request FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE CASCADE,
  INDEX idx_notif_user (user_id, is_read)
) ENGINE=InnoDB;
