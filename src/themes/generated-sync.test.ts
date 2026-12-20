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
  it('matches committed themes.css, app-bridge.css, manifest.json, and public/themes assets', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cc-gen-sync-'));
    try {
      execFileSync('node', [path.join(ROOT, 'scripts/generate.mjs'), '--out', tempDir], {
        cwd: ROOT,
        stdio: 'pipe',
      });

      for (const rel of [
        'public/theme-init.js',
        'src/themes/generated/themes.css',
        'src/themes/generated/app-bridge.css',
        'src/themes/generated/manifest.json',
      ]) {
        const expected = await fs.readFile(path.join(tempDir, rel), 'utf8');
        const actual = await fs.readFile(path.join(ROOT, rel), 'utf8');
        expect(actual, `${rel} source से मेल नहीं खाती — npm run generate चलाओ`).toBe(expected);
      }

      const bridgeCss = await fs.readFile(
        path.join(ROOT, 'src/themes/generated/app-bridge.css'),
        'utf8',
      );
      expect(bridgeCss).not.toMatch(/--ink\b|--paper\b|\.on-paper\b|--destructive\b|--success\b/);
      expect(bridgeCss).not.toMatch(/hsl\s*\(/i);
      for (const token of [
        '--background',
        '--card',
        '--popover',
        '--accent',
        '--foreground',
        '--muted-foreground',
        '--border',
        '--primary',
        '--ring',
      ]) {
        const re = new RegExp(`^\\s*${token}:\\s*\\d{1,3}\\s+\\d{1,3}%\\s+\\d{1,3}%;$`, 'gm');
        expect((bridgeCss.match(re) ?? []).length).toBe(11);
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

  it('fails when an SVG contains <script>, inline event handler, or external href', async () => {
    const payloads = [
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://evil.example/x.png"/></svg>',
    ];

    for (const svg of payloads) {
      const tempDir = await setupTempRepo();
      try {
        await fs.writeFile(
          path.join(tempDir, 'theme-collection/themes/midnight-rose/frame.svg'),
          svg,
        );
        expect(() =>
          execFileSync('node', [path.join(tempDir, 'scripts/validate.mjs')], {
            cwd: tempDir,
            stdio: 'pipe',
          }),
        ).toThrow();
      } finally {
        await fs.rm(tempDir, { recursive: true, force: true });
      }
    }
  });

  it('fails when theme.assets attempts path traversal or a CSS token contains injection', async () => {
    const tempDir = await setupTempRepo();
    try {
      const themeJsonPath = path.join(tempDir, 'theme-collection/themes/midnight-rose/theme.json');
      const theme = JSON.parse(await fs.readFile(themeJsonPath, 'utf8'));
      theme.assets.frame = '../../manifest.json';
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

    const tempDir2 = await setupTempRepo();
    try {
      const themeJsonPath = path.join(tempDir2, 'theme-collection/themes/midnight-rose/theme.json');
      const theme = JSON.parse(await fs.readFile(themeJsonPath, 'utf8'));
      theme.tokens['--cc-bg'] = '#000; } body { background: url(https://evil.example/x)';
      await fs.writeFile(themeJsonPath, JSON.stringify(theme, null, 2));

      expect(() =>
        execFileSync('node', [path.join(tempDir2, 'scripts/validate.mjs')], {
          cwd: tempDir2,
          stdio: 'pipe',
        }),
      ).toThrow();
    } finally {
      await fs.rm(tempDir2, { recursive: true, force: true });
    }
  });
});

describe('security check script', () => {
  it('passes on the current repository', () => {
    const output = execFileSync('node', [path.join(ROOT, 'scripts/check-security.mjs')], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    expect(output).toContain('Security check passed');
  });

  it('fails when unsafe DOM sink or secret-like pattern is present', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cc-sec-test-'));
    try {
      await fs.mkdir(path.join(tempDir, 'src'), { recursive: true });
      await fs.mkdir(path.join(tempDir, 'scripts'), { recursive: true });
      await fs.writeFile(path.join(tempDir, 'index.html'), '<!doctype html><html></html>');
      await fs.writeFile(
        path.join(tempDir, 'src/bad.ts'),
        'export const bad = (el: HTMLElement) => { el.innerHTML = "<b>x</b>"; };',
      );
      expect(() =>
        execFileSync('node', [path.join(ROOT, 'scripts/check-security.mjs')], {
          cwd: tempDir,
          stdio: 'pipe',
        }),
      ).toThrow();
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });

  it("fails when index.html contains an inline <script> violating script-src 'self'", async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cc-sec-inline-'));
    try {
      await fs.mkdir(path.join(tempDir, 'src'), { recursive: true });
      await fs.mkdir(path.join(tempDir, 'scripts'), { recursive: true });
      await fs.writeFile(
        path.join(tempDir, 'index.html'),
        '<!doctype html><html><head><script>var x = 1;</script></head><body></body></html>',
      );
      expect(() =>
        execFileSync('node', [path.join(ROOT, 'scripts/check-security.mjs')], {
          cwd: tempDir,
          stdio: 'pipe',
        }),
      ).toThrow();
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });
});

describe('pack import isolation script', () => {
  it('passes on the current repository', () => {
    const output = execFileSync('node', [path.join(ROOT, 'scripts/check-pack-imports.mjs')], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    expect(output).toContain('0 lab imports');
  });

  it('catches static, side-effect, dynamic, and CSS imports from src/lab', async () => {
    const seg = 'l' + 'ab';
    const samples: Array<[string, string]> = [
      ['src/themes/bad-static.ts', `import { App } from '@/${seg}/App';\nexport const x = App;`],
      ['src/themes/bad-side-effect.ts', `import '../${seg}/gallery.css';`],
      ['src/themes/bad-dynamic.ts', `export const load = () => import('../${seg}/PhoneCard');`],
      ['src/themes/bad-css.css', `@import '../${seg}/gallery.css';`],
      ['src/themes/bad-temp.ts', `export const img = '/${seg}-temp/midnight-rose-hero.webp';`],
    ];

    for (const [relFile, code] of samples) {
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cc-pack-iso-'));
      try {
        const target = path.join(tempDir, relFile);
        await fs.mkdir(path.dirname(target), { recursive: true });
        await fs.writeFile(target, code);
        expect(() =>
          execFileSync('node', [path.join(ROOT, 'scripts/check-pack-imports.mjs')], {
            cwd: tempDir,
            stdio: 'pipe',
          }),
        ).toThrow();
      } finally {
        await fs.rm(tempDir, { recursive: true, force: true });
      }
    }
  });
});


