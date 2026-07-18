-- Migration V2: Add Real-time Support
-- Adds audit logs and session tracking for real-time features

USE intelsense_db;

-- Create audit log table for tracking all changes
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    entity_type VARCHAR(50) NOT NULL,
    entity_id BIGINT NOT NULL,
    user_id BIGINT,
    action VARCHAR(20) NOT NULL,
    old_values JSON,
    new_values JSON,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_user FOREIGN KEY(user_id) REFERENCES users(id),
    INDEX idx_entity (entity_type, entity_id),
    INDEX idx_user_id (user_id),
    INDEX idx_timestamp (timestamp),
    INDEX idx_action (action)
);

-- Create active sessions table for real-time collaboration
CREATE TABLE IF NOT EXISTS active_sessions (
    id VARCHAR(36) PRIMARY KEY,
    user_id BIGINT NOT NULL,
    session_start TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    CONSTRAINT fk_session_user FOREIGN KEY(user_id) REFERENCES users(id),
    INDEX idx_user_id (user_id),
    INDEX idx_active (is_active),
    INDEX idx_last_activity (last_activity)
);

-- Create collaboration table for tracking live editing sessions
CREATE TABLE IF NOT EXISTS collaboration_sessions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    review_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    session_start TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    session_end TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    CONSTRAINT fk_collab_review FOREIGN KEY(review_id) REFERENCES reviews(id),
    CONSTRAINT fk_collab_user FOREIGN KEY(user_id) REFERENCES users(id),
    INDEX idx_review_id (review_id),
    INDEX idx_user_id (user_id),
    INDEX idx_active (is_active)
);

-- Add columns to reviews for better real-time tracking
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS is_being_edited BOOLEAN DEFAULT FALSE;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS last_modified_by BIGINT;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS version INT DEFAULT 1;

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_being_edited ON reviews(is_being_edited);

-- Record this migration
INSERT INTO migration_history (version, description)
VALUES ('V2', 'Add real-time support with audit logs and session tracking')
ON DUPLICATE KEY UPDATE executed_at = CURRENT_TIMESTAMP;
