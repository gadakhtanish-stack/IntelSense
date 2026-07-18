#!/bin/bash
# Database Migration Runner Script
# This script applies all SQL migrations to the IntelSense database

set -e

# Configuration
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-3306}
DB_NAME=${DB_NAME:-intelsense_db}
DB_USER=${DB_USER:-root}
DB_PASSWORD=${DB_PASSWORD:-root}
MIGRATIONS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "========================================="
echo "IntelSense Database Migration Runner"
echo "========================================="
echo "Database: $DB_NAME"
echo "Host: $DB_HOST:$DB_PORT"
echo "Migrations Directory: $MIGRATIONS_DIR"
echo "========================================="

# Color codes
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Function to run SQL file
run_migration() {
    local file=$1
    local version=$(basename "$file" | sed 's/V\([0-9]*\)__.*/V\1/')
    
    echo ""
    echo -e "${YELLOW}Running migration: $(basename "$file")${NC}"
    
    mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" -p"$DB_PASSWORD" < "$file"
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✓ Migration completed successfully${NC}"
    else
        echo -e "${RED}✗ Migration failed${NC}"
        exit 1
    fi
}

# Check if migrations directory exists
if [ ! -d "$MIGRATIONS_DIR" ]; then
    echo -e "${RED}Error: Migrations directory not found: $MIGRATIONS_DIR${NC}"
    exit 1
fi

# Find and run all migration files
shopt -s nullglob
migrations=("$MIGRATIONS_DIR"/V*.sql)

if [ ${#migrations[@]} -eq 0 ]; then
    echo -e "${YELLOW}No migrations found${NC}"
    exit 0
fi

# Sort migrations by version number
IFS=$'\n' sorted_migrations=($(sort -V <<<"${migrations[*]}"))
unset IFS

echo ""
echo "Found ${#sorted_migrations[@]} migration(s):"
for migration in "${sorted_migrations[@]}"; do
    echo "  - $(basename "$migration")"
done

echo ""
echo "Apply migrations? (yes/no)"
read -r response

if [ "$response" != "yes" ]; then
    echo "Migration cancelled"
    exit 0
fi

# Run all migrations
for migration in "${sorted_migrations[@]}"; do
    run_migration "$migration"
done

echo ""
echo -e "${GREEN}=========================================${NC}"
echo -e "${GREEN}All migrations completed successfully!${NC}"
echo -e "${GREEN}=========================================${NC}"
