import pgPromise from 'pg-promise';
import { logger } from '@utils/logger';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not defined');
}

const pgp = pgPromise();

export const db = pgp(process.env.DATABASE_URL);

// Test connection
db.query('SELECT NOW()')
  .then(() => logger.info('Database connection established'))
  .catch((error) => {
    logger.error('Failed to connect to database', error);
    process.exit(1);
  });

export default db;
