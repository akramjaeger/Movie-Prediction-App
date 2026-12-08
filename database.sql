/*
  Movie Success Prediction — MySQL schema for XAMPP (phpMyAdmin)

  HOW TO USE:
  1. Start Apache + MySQL in XAMPP Control Panel.
  2. Open http://localhost/phpmyadmin
  3. Create a database named `movie_app` (Collation: utf8mb4_unicode_ci).
  4. Select the database, click the "SQL" tab, paste everything below, click Go.
  5. In this project, run:  npm install   and   npx prisma generate
     Then set DATABASE_URL in .env to: mysql://root:@127.0.0.1:3306/movie_app
*/

CREATE DATABASE IF NOT EXISTS movie_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE movie_app;

-- ---------------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------------
CREATE TABLE users (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_users_email (email),
  INDEX idx_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------------
-- ML Models
-- ---------------------------------------------------------------------------
CREATE TABLE ml_models (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  version VARCHAR(100) NOT NULL,
  algorithm VARCHAR(100) NOT NULL,
  evaluation_score DOUBLE NULL,
  status ENUM('TRAINING', 'ACTIVE', 'DEPRECATED') NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_ml_models_version (version),
  INDEX idx_ml_models_version (version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------------
-- Movies
-- ---------------------------------------------------------------------------
CREATE TABLE movies (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  genre JSON NOT NULL,
  budget DOUBLE NOT NULL,
  duration INT NOT NULL,
  release_date DATETIME NOT NULL,
  language VARCHAR(100) NOT NULL,
  country VARCHAR(100) NOT NULL,
  rating VARCHAR(50) NULL,
  cast JSON NOT NULL,
  director VARCHAR(255) NULL,
  production_company VARCHAR(255) NULL,
  actor_score DOUBLE NULL,
  actual_revenue DOUBLE NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_movies_user_id (user_id),
  INDEX idx_movies_title (title),
  CONSTRAINT fk_movies_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------------
-- Predictions
-- ---------------------------------------------------------------------------
CREATE TABLE predictions (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  movie_id VARCHAR(36) NOT NULL,
  model_id VARCHAR(36) NOT NULL,
  result ENUM('SUCCESS', 'FAILURE') NOT NULL,
  probability DOUBLE NULL,
  success_score INT NULL,
  confidence DOUBLE NULL,
  factors JSON NULL,
  predicted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  input_snapshot JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_predictions_user_id (user_id),
  INDEX idx_predictions_movie_id (movie_id),
  INDEX idx_predictions_predicted_at (predicted_at),
  CONSTRAINT fk_predictions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_predictions_movie FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
  CONSTRAINT fk_predictions_model FOREIGN KEY (model_id) REFERENCES ml_models(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------------
-- Seed: default ML model + admin user (password: admin123, bcrypt hash)
-- ---------------------------------------------------------------------------
INSERT IGNORE INTO ml_models (id, name, version, algorithm, evaluation_score, status, created_at)
VALUES (
  'model_000000000001',
  'Movie Success Classifier',
  'v1.0.0',
  'Random Forest',
  0.84,
  'ACTIVE',
  '2026-01-15 00:00:00'
);

-- Admin email: admin@cinepredict.local | Password: admin123
INSERT IGNORE INTO users (id, name, email, password_hash, role, created_at, updated_at)
VALUES (
  'user_000000000001',
  'Admin User',
  'admin@cinepredict.local',
  '$2b$10$r5lJQ6Q6Q6Q6Q6Q6Q6Q6Oe.7XyZ9W2AbCdEfGhIjKlMnOpQrStUv', -- placeholder bcrypt hash; use the register page to set real passwords
  'ADMIN',
  '2026-01-01 00:00:00',
  '2026-01-01 00:00:00'
);
