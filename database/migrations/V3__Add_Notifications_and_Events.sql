-- Migration V3: Add Notification and Event Tracking
-- Supports real-time notifications and event streaming

USE intelsense_db;

-- Create notifications table for real-time alerts
CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    recipient_user_id BIGINT NOT NULL,
    sender_user_id BIGINT,
    notification_type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    related_entity_type VARCHAR(50),
    related_entity_id BIGINT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP NULL,
    CONSTRAINT fk_notif_recipient FOREIGN KEY(recipient_user_id) REFERENCES users(id),
    CONSTRAINT fk_notif_sender FOREIGN KEY(sender_user_id) REFERENCES users(id),
    INDEX idx_recipient (recipient_user_id),
    INDEX idx_is_read (is_read),
    INDEX idx_created_at (created_at),
    INDEX idx_type (notification_type)
);

-- Create event stream table for audit trail and real-time sync
CREATE TABLE IF NOT EXISTS event_stream (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    event_type VARCHAR(50) NOT NULL,
    aggregate_id BIGINT NOT NULL,
    aggregate_type VARCHAR(50) NOT NULL,
    payload JSON NOT NULL,
    user_id BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_event_user FOREIGN KEY(user_id) REFERENCES users(id),
    INDEX idx_aggregate (aggregate_type, aggregate_id),
    INDEX idx_event_type (event_type),
    INDEX idx_created_at (created_at),
    INDEX idx_user_id (user_id)
);

-- Create change tracking table for optimistic locking
CREATE TABLE IF NOT EXISTS change_tracker (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    entity_type VARCHAR(50) NOT NULL,
    entity_id BIGINT NOT NULL,
    change_version INT NOT NULL,
    user_id BIGINT NOT NULL,
    change_description VARCHAR(255),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_change_user FOREIGN KEY(user_id) REFERENCES users(id),
    UNIQUE KEY unique_version (entity_type, entity_id, change_version),
    INDEX idx_entity (entity_type, entity_id),
    INDEX idx_timestamp (timestamp)
);

-- Add notification settings to users
ALTER TABLE users ADD COLUMN IF NOT EXISTS notifications_enabled BOOLEAN DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen_notification TIMESTAMP;

-- Record this migration
INSERT INTO migration_history (version, description)
VALUES ('V3', 'Add notification and event tracking for real-time features')
ON DUPLICATE KEY UPDATE executed_at = CURRENT_TIMESTAMP;
