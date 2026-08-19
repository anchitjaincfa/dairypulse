import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);

const disallowedExtensions = /\.(csv|tsv|xls|xlsx|sqlite|sqlite3|db|pem|key|p12)$/i;
const disallowedNames =
  /(^|\/)(\.env|id_rsa|known_hosts|real-data|customer-data|farm-export)(\/|$)/i;
const sourceExtension = /\.(cjs|cts|js|jsx|mjs|mts|ts|tsx)$/i;
const affiliationClaim =
  /\b(official|certified|authorized|approved)\s+(partner|integration|connector|vendor)\b/i;

const violations = [];

for (const file of tracked) {
  if (disallowedExtensions.test(file) || disallowedNames.test(file)) {
    violations.push(`Prohibited real-data or secret-risk path: ${file}`);
    continue;
  }

  if (sourceExtension.test(file) && existsSync(file)) {
    const text = readFileSync(file, 'utf8');
    if (affiliationClaim.test(text)) {
      violations.push(`Potential vendor-affiliation claim in source: ${file}`);
    }
  }
}

if (violations.length > 0) {
  console.error('DairyPulse guardrails failed:\n');
  for (const violation of violations) console.error(`- ${violation}`);
  process.exit(1);
}

console.log(`DairyPulse guardrails passed for ${tracked.length} tracked files.`);
