/**
 * `pnpm handoff:rules` — compiles every `RULE` JSDoc in src/mock-backend/services into
 * docs/handoff/BUSINESS_RULES.md so the PHP port has one checklist tied to source locations.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const ROOT = resolve(process.cwd(), 'src/mock-backend/services');
const OUT = resolve(process.cwd(), 'docs/handoff/BUSINESS_RULES.md');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory()
      ? files(p)
      : p.endsWith('.ts') && !p.endsWith('.spec.ts')
        ? [p]
        : [];
  });
}

interface Rule {
  readonly text: string;
  readonly symbol: string;
  readonly file: string;
}

function extract(path: string): Rule[] {
  const src = readFileSync(path, 'utf8');
  const rules: Rule[] = [];
  for (const m of src.matchAll(
    /\/\*\*([\s\S]*?)\*\/\s*\n\s*(?:export\s+)?(?:async\s+)?(?:function|const)\s+(\w+)/g,
  )) {
    const body = (m[1] ?? '')
      .split('\n')
      .map((l) => l.replace(/^\s*\*\s?/, '').trim())
      .join(' ')
      .trim();
    const idx = body.indexOf('RULE');
    if (idx >= 0)
      rules.push({
        text: body.slice(idx).replace(/^RULE(\s*\([^)]*\))?:\s*/, ''),
        symbol: m[2] ?? '',
        file: relative(process.cwd(), path),
      });
  }
  return rules;
}

const grouped = new Map<string, Rule[]>();
for (const f of files(ROOT)) {
  const rules = extract(f);
  if (rules.length) grouped.set(relative(ROOT, f), rules);
}

const lines = [
  '# BUSINESS RULES (generated)',
  '',
  'Compiled by `pnpm handoff:rules` from the `RULE:` comments of the mock services. Each rule is executable in the mock — port the function, keep the behaviour.',
  'State machines: see `docs/01_PRODUCT_SPEC.md §3`. Scope resolution order and derived values: `docs/03_DATA_MODEL.md §0, §2`.',
  '',
];
for (const [file, rules] of [...grouped].sort()) {
  lines.push(`## ${file.replace(/\.ts$/, '')}`, '');
  for (const r of rules) lines.push(`- **${r.symbol}** — ${r.text} _(\`${r.file}\`)_`);
  lines.push('');
}
writeFileSync(OUT, lines.join('\n'));
console.warn(`BUSINESS_RULES.md: ${[...grouped.values()].flat().length} rules`);
