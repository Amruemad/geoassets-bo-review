import { resetTestDatabase } from '../db-reset';

try {
  const applied = await resetTestDatabase(process.env);
  console.log(`geoassets_test reset. Applied: ${applied.join(', ')}`);
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}
