/**
 * scripts/seed.js
 * Run once to create the hashed admin password.
 *
 *   cd backend
 *   node scripts/seed.js
 *
 * Copy the printed hash into your .env as ADMIN_PASSWORD_HASH.
 */
const bcrypt = require('bcryptjs');

const password = process.argv[2] || 'admin123';
const hash     = bcrypt.hashSync(password, 12);

console.log('\n✅  Password hash generated');
console.log('──────────────────────────────────────────');
console.log(`Plain text:  ${password}`);
console.log(`Hash:        ${hash}`);
console.log('──────────────────────────────────────────');
console.log('\nAdd this to your .env file:');
console.log(`ADMIN_PASSWORD_HASH=${hash}\n`);
