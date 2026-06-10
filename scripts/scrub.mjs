import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join } from 'path';

const patterns = [
  { prefix: 'sk-or-v1-', label: 'OpenRouter' },
  { prefix: 'AIzaSy',   label: 'Google/YouTube' },
  { prefix: 're_YMSL',  label: 'Resend' },
  { prefix: 'ghp_',     label: 'GitHub PAT' },
  { prefix: 'gho_',     label: 'GitHub OAuth' },
  { prefix: 'ghu_',     label: 'GitHub user token' },
  { prefix: 'ghr_',     label: 'GitHub refresh' },
  { prefix: 'ghs_',     label: 'GitHub SSH' },
];

const exactPatterns = [
  { value: 'gimmegimme', replacement: 'REDACTED' },
];

const dirs = [
  '.pi/sessions/--Users-davidchu-projects-storywithoutend-daily-youtube-summary--',
  '.pi/verifications',
];

let modified = 0;

for (const dir of dirs) {
  let files;
  try {
    files = readdirSync(dir).filter(f => f.endsWith('.jsonl') || f.endsWith('.md'));
  } catch {
    console.log(`  Skipping ${dir} (not found)`);
    continue;
  }

  for (const file of files) {
    let content = readFileSync(join(dir, file), 'utf8');
    let changed = false;

    // Prefix-based pattern matching
    for (const { prefix, label } of patterns) {
      const re = new RegExp(prefix + '[A-Za-z0-9_-]{10,}', 'g');
      const matches = content.match(re);
      if (matches) {
        for (const m of matches) {
          content = content.split(m).join(prefix + 'REDACTED');
          changed = true;
        }
        console.log(`  ✓ ${label} → REDACTED in ${dir}/${file}`);
      }
    }

    // Exact value matching
    for (const { value, replacement } of exactPatterns) {
      if (content.includes(value)) {
        content = content.split(value).join(replacement);
        changed = true;
        console.log(`  ✓ Exact "${value}" → REDACTED in ${dir}/${file}`);
      }
    }

    if (changed) {
      writeFileSync(join(dir, file), content);
      modified++;
    }
  }
}

console.log(`\nDone. ${modified} files scrubbed.`);