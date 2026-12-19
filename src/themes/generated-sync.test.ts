/// <reference types="node" />
import { describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const ROOT = process.cwd();

async function listFilesWithHashes(dir: string, base = dir): Promise<Record<string, string>> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const result: Record<string, string> = {};
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      Object.assign(result, await listFilesWithHashes(full, base));
    } else {
      const bytes = await fs.readFile(full);
      const rel = path.relative(base, full).replace(/\\/g, '/');
      result[rel] = createHash('sha256').update(bytes).digest('hex');
    }
  }
  return result;
}

describe('generated theme files sync', () => {
  it('matches committed themes.css, manifest.json, and public/themes assets', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cc-gen-sync-'));
    try {
      execFileSync('node', [path.join(ROOT, 'scripts/generate.mjs'), '--out', tempDir], {
        cwd: ROOT,
        stdio: 'pipe',
      });

      for (const rel of ['src/themes/generated/themes.css', 'src/themes/generated/manifest.json']) {
        const expected = await fs.readFile(path.join(tempDir, rel), 'utf8');
        const actual = await fs.readFile(path.join(ROOT, rel), 'utf8');
        expect(actual, `${rel} source से मेल नहीं खाती — npm run generate चलाओ`).toBe(expected);
      }

      const expectedAssets = await listFilesWithHashes(path.join(tempDir, 'public/themes'));
      const actualAssets = await listFilesWithHashes(path.join(ROOT, 'public/themes'));
      expect(
        actualAssets,
        'public/themes/ के असेट या hashes source से मेल नहीं खाते — npm run generate चलाओ',
      ).toEqual(expectedAssets);
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });
});

describe('validate script negative cases', () => {
  async function setupTempRepo(): Promise<string> {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cc-val-test-'));
    await fs.cp(path.join(ROOT, 'theme-collection'), path.join(tempDir, 'theme-collection'), {
      recursive: true,
    });
    await fs.cp(path.join(ROOT, 'scripts'), path.join(tempDir, 'scripts'), {
      recursive: true,
    });
    return tempDir;
  }

  it('fails when a required token is removed from theme.json', async () => {
    const tempDir = await setupTempRepo();
    try {
      const themeJsonPath = path.join(tempDir, 'theme-collection/themes/midnight-rose/theme.json');
      const theme = JSON.parse(await fs.readFile(themeJsonPath, 'utf8'));
      delete theme.tokens['--cc-bg'];
      await fs.writeFile(themeJsonPath, JSON.stringify(theme, null, 2));

      expect(() =>
        execFileSync('node', [path.join(tempDir, 'scripts/validate.mjs')], {
          cwd: tempDir,
          stdio: 'pipe',
        }),
      ).toThrow();
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });

  it('fails when a theme id contains invalid characters like ../ or space', async () => {
    const tempDir = await setupTempRepo();
    try {
      const manifestPath = path.join(tempDir, 'theme-collection/manifest.json');
      const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
      manifest[0].id = '../bad id';
      await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));

      expect(() =>
        execFileSync('node', [path.join(tempDir, 'scripts/validate.mjs')], {
          cwd: tempDir,
          stdio: 'pipe',
        }),
      ).toThrow();
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });
});
