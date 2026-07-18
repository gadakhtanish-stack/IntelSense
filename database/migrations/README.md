# Database Migrations Guide

This directory contains SQL migrations for the IntelSense database. Each migration is versioned and should be applied in order.

## Migration Files

### V1__Initial_Schema.sql
- Creates core tables: `roles`, `users`, `reviews`, `predictions`
- Sets up foreign key relationships
- Creates indexes for optimal performance
- Initializes migration history table

### V2__Add_Realtime_Support.sql
- Adds `audit_logs` table for tracking changes
- Creates `active_sessions` table for user session management
- Creates `collaboration_sessions` table for live editing support
- Adds real-time tracking columns to reviews table

### V3__Add_Notifications_and_Events.sql
- Adds `notifications` table for real-time alerts
- Creates `event_stream` table for audit trail
- Creates `change_tracker` table for optimistic locking
- Adds notification preferences to users

## Running Migrations

### Option 1: Using the Bash Script (Linux/Mac)

```bash
cd /workspaces/IntelSense/database/migrations
chmod +x run-migrations.sh
./run-migrations.sh
```

The script will:
- Detect all migration files automatically
- Display them in order
- Ask for confirmation before running
- Execute each migration in sequence
- Report success or failure

### Option 2: Manual MySQL Execution

```bash
# Connect to your MySQL database
mysql -h localhost -u root -p

# Then run the SQL files in order
source V1__Initial_Schema.sql;
source V2__Add_Realtime_Support.sql;
source V3__Add_Notifications_and_Events.sql;
```

### Option 3: From the Top-Level Database Directory

```bash
cd /workspaces/IntelSense/database
mysql -h localhost -u root -p intelsense_db < schema.sql
mysql -h localhost -u root -p intelsense_db < migrations/V1__Initial_Schema.sql
mysql -h localhost -u root -p intelsense_db < migrations/V2__Add_Realtime_Support.sql
mysql -h localhost -u root -p intelsense_db < migrations/V3__Add_Notifications_and_Events.sql
```

## Seed Data

After migrations are complete, apply seed data:

```bash
mysql -h localhost -u root -p intelsense_db < seed.sql
```

## Database Schema Overview

### Core Tables
- **users**: User accounts with authentication
- **roles**: User roles (ADMIN, USER)
- **reviews**: Product reviews submitted by users
- **predictions**: AI predictions for review sentiment analysis

### Real-time Support Tables
- **audit_logs**: Complete audit trail of all changes
- **active_sessions**: Tracks active user sessions
- **collaboration_sessions**: Manages concurrent editing sessions
- **notifications**: Real-time notifications for users
- **event_stream**: Event log for real-time synchronization
- **change_tracker**: Tracks changes for optimistic locking

### Additional Tables
- **migration_history**: Tracks applied migrations

## Connection Details

Update your application configuration with:

```yaml
spring:
  datasource:
    url: jdbc:mysql://localhost:3306/intelsense_db
    username: root
    password: root
  jpa:
    hibernate:
      ddl-auto: validate  # Use 'validate' after migrations are applied
```

## Troubleshooting

### Migration Fails Due to Foreign Keys
- Ensure tables are created in the correct order
- Check that all referenced tables exist
- Disable foreign key checks if needed: `SET FOREIGN_KEY_CHECKS=0;`

### Duplicate Key Errors
- Migrations use `INSERT IGNORE` and `ON DUPLICATE KEY UPDATE` to prevent duplicates
- Safe to re-run migrations

### Permission Denied
- Ensure MySQL user has appropriate permissions
- For migration runner script, use: `chmod +x run-migrations.sh`

## Next Steps

1. Apply migrations to your database
2. Verify all tables are created: `SHOW TABLES;`
3. Check migration history: `SELECT * FROM migration_history;`
4. Load seed data if needed
5. Configure Spring Boot to validate schema instead of auto-creating
