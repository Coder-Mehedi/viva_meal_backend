/**
 * Environment configuration validation
 * Ensures all required environment variables are set
 */
export const validateEnv = () => {
  const requiredEnvVars = [
    'DB_HOST',
    'DB_PORT',
    'DB_USERNAME',
    'DB_PASSWORD',
    'DB_DATABASE',
    'JWT_SECRET',
    'JWT_EXPIRATION',
  ];

  const missingVars: string[] = [];

  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      missingVars.push(envVar);
    }
  }

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVars.join(', ')}`,
    );
  }

  // Validate JWT_SECRET is not the default placeholder
  if (
    process.env.JWT_SECRET === 'your-secret-key-change-this-in-production' ||
    process.env.JWT_SECRET === 'default-secret-key'
  ) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'JWT_SECRET must be changed from the default value in production',
      );
    } else {
      console.warn(
        '⚠️  WARNING: Using default JWT secret. Change JWT_SECRET in production!',
      );
    }
  }

  // Validate numeric values
  const dbPort = parseInt(process.env.DB_PORT || '5432');
  if (isNaN(dbPort) || dbPort < 1 || dbPort > 65535) {
    throw new Error('DB_PORT must be a valid port number (1-65535)');
  }

  const port = parseInt(process.env.PORT || '3000');
  if (isNaN(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid port number (1-65535)');
  }
};
