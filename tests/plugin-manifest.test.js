import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// The sync script is CommonJS (like the other scripts/*.cjs); pull it in via require.
const require = createRequire(import.meta.url);
const { transform, MANIFEST, VERSION } = require('../scripts/sync-plugin-version.cjs');
const { OUT_DIR } = require('../scripts/generate-agent-docs.cjs');

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// The plugin has no plugin.json, so its marketplace entry is its manifest.
const committed = fs.readFileSync(MANIFEST, 'utf8');
const marketplace = JSON.parse(committed);
const entry = marketplace.plugins[0];

// The identifier Claude Code lists the plugin under, derived from the manifest
// rather than hardcoded, so a rename only has to happen in one place.
const identifier = `${entry.name}@${marketplace.name}`;

describe('Claude Code plugin manifest', () => {
  it('carries package.json version (not stale)', () => {
    // This is the release gate: build-and-publish.yaml runs `npm run test` before
    // `npm run build:prod`, so a stale manifest stops the job before npm publish.
    expect(committed, '.claude-plugin/marketplace.json is stale - run `npm run plugin-version:sync`').toBe(transform(committed, VERSION));
  });

  it('holds only the skill', () => {
    // Claude Code copies the entry's source folder, and nothing outside it, into
    // the installed plugin. With the repository root as the source, the plugin
    // carried the docs and the tests, and the contributor notes in agents/
    // loaded as subagents.
    const source = path.resolve(ROOT, entry.source);
    expect(source).toBe(OUT_DIR);
    // A SKILL.md at the plugin root loads as the plugin's one skill, named by its
    // frontmatter.
    expect(fs.readFileSync(path.join(source, 'SKILL.md'), 'utf8')).toMatch(new RegExp(`^---\\nname: ${entry.name}\\n`));
    // A plugin.json there would take over the version the sync script keeps in
    // the entry, and the other folders would load as components.
    for (const dir of ['.claude-plugin', 'agents', 'commands', 'hooks']) {
      expect(fs.existsSync(path.join(source, dir)), `${entry.source}/${dir} would ship in the plugin`).toBe(false);
    }
  });

  it('documents the identifier it actually installs as', () => {
    for (const rel of ['README.md', 'docs/agent-skill.md']) {
      expect(read(rel), `${rel} does not document \`/plugin install ${identifier}\``).toContain(`/plugin install ${identifier}`);
    }
  });

  it('is enabled under that identifier in this repo', () => {
    // .claude/settings.json is Harmonia's own dogfooding config; a renamed
    // marketplace leaves the old key behind and silently disables the plugin.
    const settings = JSON.parse(read('.claude/settings.json'));
    expect(Object.keys(settings.enabledPlugins)).toEqual([identifier]);
  });
});
