import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import {
  ROOT,
  checkRepository,
  extractRelativeLinks,
  removeNonContent,
} from '../scripts/check-repository.mjs';

test('extractRelativeLinks skips external links, anchors, inline code and fenced code', () => {
  const markdown = [
    '[本地文档](docs/guide.md)',
    '![截图](assets/screen.png "标题")',
    '[英文页面](https://example.com/guide)',
    '[本页锚点](#section)',
    '`[行内代码](missing-inline.md)`',
    '```md',
    '[围栏代码](missing-fenced.md)',
    '```',
    '[带查询参数](docs/guide.md?view=raw#intro)',
    '[带空格的路径](<docs/my guide.md>)',
  ].join('\n');

  assert.deepEqual(extractRelativeLinks(markdown), [
    'docs/guide.md',
    'assets/screen.png',
    'docs/guide.md',
    'docs/my guide.md',
  ]);
});

test('removeNonContent removes HTML comments without touching visible links', () => {
  const markdown = [
    '<!-- [隐藏链接](hidden.md) -->',
    '[可见链接](visible.md)',
  ].join('\n');
  assert.match(removeNonContent(markdown), /\[可见链接\]\(visible\.md\)/);
  assert.doesNotMatch(removeNonContent(markdown), /hidden\.md/);
});

test('checkRepository reports a broken relative link', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'team-workflow-'));
  try {
    await writeFile(
      path.join(directory, 'README.md'),
      '# Test\n\n[坏链接](missing.md)\n',
      'utf8',
    );
    const result = await checkRepository(directory);
    assert.ok(
      result.errors.some((error) => error.includes('README.md -> missing.md')),
      '应当报告损坏的本地链接',
    );
    assert.ok(
      result.errors.some((error) => error.includes('缺少必需文件')),
      '应当报告缺少的仓库必需文件',
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('the repository passes its own structure and link checks', async () => {
  const result = await checkRepository(ROOT);
  assert.deepEqual(result.errors, []);
  assert.ok(result.markdownFiles.length >= 8);
  assert.ok(result.linkCount >= 20);
});
