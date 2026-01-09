# Use official PostgreSQL image
FROM postgres:16-alpine

# Set environment variables
ENV POSTGRES_USER=viva_meal
ENV POSTGRES_PASSWORD=viva_meal_password
ENV POSTGRES_DB=viva_meal

# Expose PostgreSQL port
EXPOSE 5432

# Add a health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=5 \
  CMD pg_isready -U viva_meal -d viva_meal

# This image has the entrypoint already configured
# No need to override it
