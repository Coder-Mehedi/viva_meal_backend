#!/bin/sh
set -e

echo "Running database migrations..."

# Run migrations
if [ -n "$DB_HOST" ]; then
  # Wait for database to be ready
  echo "Waiting for database..."
  while ! nc -z "$DB_HOST" 5432; do
    sleep 1
  done
  echo "Database is ready!"

  # Run migrations
  node dist/data-source.js migration:run || {
    echo "Migration failed, exiting..."
    exit 1
  }
  echo "Migrations completed successfully!"
else
  echo "No DB_HOST set, skipping migrations..."
fi

# Execute the main command
exec "$@"
