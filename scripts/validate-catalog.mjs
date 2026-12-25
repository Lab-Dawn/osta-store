import { readFileSync } from 'node:fs';

const SHA256_RE = /^[a-f0-9]{64}$/;
const DOC_NAME_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const HTTPS_RE = /^https:\/\//;
const CATEGORIES = new Set(['개발', '운영', '문서', '협업', '기타']);

const raw = JSON.parse(readFileSync('catalog.json', 'utf8'));
const errors = [];

if (raw.schemaVersion !== 1) errors.push('schemaVersion must be 1');
if (typeof raw.updatedAt !== 'string' || !raw.updatedAt.trim()) errors.push('updatedAt is required');
if (!Array.isArray(raw.extensions)) errors.push('extensions must be an array');
if (!Array.isArray(raw.skills)) errors.push('skills must be an array');
if (!Array.isArray(raw.agents)) errors.push('agents must be an array');

const seenExt = new Set();
for (const [i, e] of (raw.extensions ?? []).entries()) {
  if (!e?.id || seenExt.has(e.id)) errors.push(`extensions[${i}].id missing or duplicated`);
  else seenExt.add(e.id);
  if (!e?.name) errors.push(`extensions[${i}].name required`);
  if (!e?.version) errors.push(`extensions[${i}].version required`);
  if (!CATEGORIES.has(e?.category)) errors.push(`extensions[${i}].category invalid`);
  if (typeof e?.bundleUrl !== 'string' || !HTTPS_RE.test(e.bundleUrl)) errors.push(`extensions[${i}].bundleUrl must be https://`);
  if (typeof e?.sha256 !== 'string' || !SHA256_RE.test(e.sha256)) errors.push(`extensions[${i}].sha256 must be 64-char hex`);
  if (typeof e?.host !== 'boolean') errors.push(`extensions[${i}].host must be boolean`);
}

for (const [field, kind] of [['skills', 'skill'], ['agents', 'agent']]) {
  const seen = new Set();
  for (const [i, d] of (raw[field] ?? []).entries()) {
    if (d?.kind !== kind) errors.push(`${field}[${i}].kind must be ${kind}`);
    if (typeof d?.name !== 'string' || !DOC_NAME_RE.test(d.name) || seen.has(d.name)) errors.push(`${field}[${i}].name invalid or duplicated`);
    else seen.add(d.name);
    if (!CATEGORIES.has(d?.category)) errors.push(`${field}[${i}].category invalid`);
    if (!d?.description) errors.push(`${field}[${i}].description required`);
    const hasFiles = Array.isArray(d?.files) && d.files.length > 0;
    const hasUrl = typeof d?.filesUrl === 'string' && HTTPS_RE.test(d.filesUrl);
    if (!hasFiles && !hasUrl) errors.push(`${field}[${i}] requires files or https filesUrl`);
    if (hasFiles) {
      if (kind === 'skill' && !d.files.some((f) => f.path === 'SKILL.md')) errors.push(`${field}[${i}] skill must include SKILL.md`);
      if (kind === 'agent' && (d.files.length !== 1 || d.files[0].path !== `${d.name}.md`)) errors.push(`${field}[${i}] agent must have single file ${d.name}.md`);
      for (const f of d.files) {
        if (typeof f.path !== 'string' || f.path.includes('..') || f.path.startsWith('/') || f.path.includes('\\')) {
          errors.push(`${field}[${i}] unsafe file path: ${f.path}`);
        }
      }
    }
  }
}

if (raw.revocations !== undefined) {
  if (!Array.isArray(raw.revocations)) errors.push('revocations must be an array');
  else {
    for (const [i, r] of raw.revocations.entries()) {
      if (!r?.pluginId) errors.push(`revocations[${i}].pluginId required`);
      if (!r?.version) errors.push(`revocations[${i}].version required`);
      if (!r?.reason) errors.push(`revocations[${i}].reason required`);
    }
  }
}

if (errors.length) {
  console.error('catalog.json validation failed:\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log(`catalog.json OK (extensions=${raw.extensions.length}, skills=${raw.skills.length}, agents=${raw.agents.length})`);
