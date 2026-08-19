import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const staged = process.argv.includes('--staged');
const fixtureMarker = 'DAIRYPULSE_SYNTHETIC_FIXTURE';
const fixtureDirectory = 'fixtures/';
const maxFixtureBytes = 64 * 1024;
const fixtureMarkerBytes = 2 * 1024;
const textFile =
  /\.(cjs|cts|css|html|ini|js|jsx|json|md|mdx|mjs|mts|scss|svg|toml|ts|tsx|txt|ya?ml)$/i;
const fixtureExtension = /\.(csv|tsv)$/i;
const forbiddenExtension =
  /\.(7z|accdb|avro|bak|bz2|csv|db|dmp|dump|gz|har|jks|jsonl|kdbx|key|ldf|mdb|mdf|ndjson|orc|ovpn|p12|parquet|pcap|pcapng|pem|pfx|ppk|rar|sqlite|sqlite3|tar|tsv|xls|xlsx|xz|zip)$/i;
const riskyName = /(^|\/)(id_rsa|known_hosts|real-data|customer-data|farm-export)(?:$|\/)/i;
const claimRules = [
  {
    label: 'vendor-affiliation',
    pattern:
      /\b(official|certified|authorized|approved)\s+(partner|integration|connector|vendor)\b/i,
  },
  {
    label: 'live-data',
    pattern:
      /\b(live|real[- ]time)\s+(farm|telemetry|operational|production)\s+(data|monitoring|feed|metrics?)\b/i,
  },
  {
    label: 'guaranteed-financial-outcome',
    pattern: /\b(guaranteed|proven)\s+(savings|outcome|margin|return)\b/i,
  },
  {
    label: 'health-or-clinical-advice',
    pattern: /\b(diagnosis|treatment|clinical advice|health recommendation)\b/i,
  },
  {
    label: 'financial-or-accounting-advice',
    pattern: /\b(financial|investment|accounting)\s+advice\b/i,
  },
];
const policyContext =
  /\b(avoid|do not|does not|must not|never|forbid|prohibit|disallow|reject|no)\b/i;
const policyFile =
  /^(CONTRIBUTING\.md|README\.md|SECURITY\.md|docs\/|\.github\/PULL_REQUEST_TEMPLATE\.md)/;
const adapterEnvironment =
  /\b(DATABASE_URL|DIRECT_URL|SUPABASE_URL|FIREBASE_CONFIG|TWILIO_[A-Z_]*|SENDGRID_[A-Z_]*|SMTP_[A-Z_]*|VENDOR_API[A-Z_]*|LIVE_API[A-Z_]*)\b/;
const violations = [];

function git(args, encoding = 'utf8') {
  return execFileSync('git', args, { encoding });
}

function nullSeparated(value) {
  return value.toString('utf8').split('\0').filter(Boolean);
}

function trackedFiles() {
  return nullSeparated(git(['ls-files', '-z'], null));
}

function readCurrentFile(file) {
  if (staged) return git(['show', `:${file}`], null);
  if (!existsSync(file)) return null;
  return readFileSync(file);
}

function isForbiddenName(file) {
  if (file.endsWith('.env.example')) return false;
  return /(^|\/)\.env(?:\.|$)/i.test(file) || riskyName.test(file);
}

function validateFixture(file, bytes, reference) {
  if (!file.startsWith(fixtureDirectory)) {
    violations.push(`CSV/TSV is allowed only under ${fixtureDirectory}: ${reference}`);
    return;
  }

  if (bytes === null) {
    violations.push(`Cannot verify synthetic marker for fixture: ${reference}`);
    return;
  }

  if (bytes.byteLength > maxFixtureBytes) {
    violations.push(`Fixture exceeds ${maxFixtureBytes} bytes: ${reference}`);
    return;
  }

  const opening = bytes.subarray(0, fixtureMarkerBytes).toString('utf8');
  if (!opening.includes(fixtureMarker)) {
    violations.push(`Fixture lacks ${fixtureMarker}: ${reference}`);
  }
}

function validatePath(file, bytes, reference) {
  if (isForbiddenName(file)) {
    violations.push(`Prohibited real-data or secret-risk path: ${reference}`);
    return;
  }

  if (fixtureExtension.test(file)) {
    validateFixture(file, bytes, reference);
    return;
  }

  if (forbiddenExtension.test(file)) {
    violations.push(`Prohibited real-data or secret-risk extension: ${reference}`);
  }
}

function scanClaims(file, bytes) {
  if (file === 'scripts/guardrails.mjs') return;
  if (!textFile.test(file) && file !== '.env.example' && file !== 'package.json') return;
  const lines = bytes.toString('utf8').split(/\r?\n/);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const context = lines.slice(Math.max(0, index - 5), index + 1).join(' ');
    const allowPolicyReference = policyFile.test(file) && policyContext.test(context);

    if (!allowPolicyReference) {
      for (const rule of claimRules) {
        if (rule.pattern.test(line)) {
          violations.push(`Prohibited ${rule.label} claim in ${file}:${index + 1}`);
        }
      }
    }

    if (adapterEnvironment.test(line)) {
      violations.push(`Prohibited real-data adapter environment in ${file}:${index + 1}`);
    }
  }
}

function scanCurrentState(files) {
  for (const file of files) {
    const bytes = readCurrentFile(file);
    validatePath(file, bytes, staged ? `staged:${file}` : file);
    if (bytes !== null) scanClaims(file, bytes);
  }
}

function scanHistory() {
  const shallow = git(['rev-parse', '--is-shallow-repository']).trim();
  if (shallow === 'true') {
    violations.push(
      'Full-history scan requires a non-shallow clone. Fetch complete history before CI.',
    );
    return;
  }

  const commits = git(['log', '--all', '--format=%H']).trim().split('\n').filter(Boolean);

  for (const commit of commits) {
    const addedFiles = nullSeparated(
      git(
        [
          'diff-tree',
          '--root',
          '--no-commit-id',
          '--diff-filter=A',
          '-r',
          '--name-only',
          '-z',
          commit,
        ],
        null,
      ),
    );

    for (const file of addedFiles) {
      const bytes = fixtureExtension.test(file) ? git(['show', `${commit}:${file}`], null) : null;
      validatePath(file, bytes, `${commit}:${file}`);
    }
  }
}

function enforceDemoContract(files) {
  const env = readCurrentFile('.env.example');
  if (env === null || !env.toString('utf8').includes('NEXT_PUBLIC_DEMO_MODE=true')) {
    violations.push('The demo contract requires NEXT_PUBLIC_DEMO_MODE=true in .env.example.');
  }

  if (!files.includes('apps/web/package.json')) return;

  const nextConfig = readCurrentFile('apps/web/next.config.ts');
  if (
    nextConfig === null ||
    !nextConfig.toString('utf8').includes('productionBrowserSourceMaps: false')
  ) {
    violations.push('apps/web must disable productionBrowserSourceMaps in next.config.ts.');
  }

  const robots = readCurrentFile('apps/web/public/robots.txt');
  if (robots === null || !/Disallow:\s*\//.test(robots.toString('utf8'))) {
    violations.push('apps/web must publish a robots.txt that disallows crawling.');
  }

  const tests = files.filter((file) => /^apps\/web\/.*\.(test|spec)\.(ts|tsx)$/.test(file));
  const hasSyntheticBannerTest = tests.some((file) => {
    const bytes = readCurrentFile(file);
    return bytes !== null && /synthetic\s+data/i.test(bytes.toString('utf8'));
  });

  if (!hasSyntheticBannerTest) {
    violations.push(
      'apps/web requires a test that asserts the visible Synthetic data boundary banner.',
    );
  }
}

const files = trackedFiles();
scanCurrentState(files);
if (!staged) scanHistory();
enforceDemoContract(files);

if (violations.length > 0) {
  console.error('DairyPulse guardrails failed:\n');
  for (const violation of [...new Set(violations)]) console.error(`- ${violation}`);
  process.exit(1);
}

const scope = staged ? 'staged files' : 'tracked files and complete history';
console.log(`DairyPulse guardrails passed for ${scope}.`);
