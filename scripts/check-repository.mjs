#!/usr/bin/env node
import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const REQUIRED_FILES = [
  '.editorconfig',
  '.gitignore',
  '.github/CODEOWNERS',
  '.github/PULL_REQUEST_TEMPLATE.md',
  '.github/dependabot.yml',
  '.github/release.yml',
  '.github/ISSUE_TEMPLATE/bug_report.yml',
  '.github/ISSUE_TEMPLATE/feature_request.yml',
  '.github/ISSUE_TEMPLATE/task.yml',
  '.github/ISSUE_TEMPLATE/config.yml',
  '.github/workflows/ci.yml',
  '.github/workflows/pr-policy.yml',
  'CODE_OF_CONDUCT.md',
  'CONTRIBUTING.md',
  'LICENSE',
  'README.md',
  'SECURITY.md',
  'docs/BOOTSTRAP.md',
  'docs/REVIEW_GUIDE.md',
  'docs/WORKFLOW.md',
  'scripts/bootstrap-github.mjs',
  'scripts/check-repository.mjs',
];

const IGNORED_DIRECTORIES = new Set(['.git', 'node_modules']);

/**
 * Remove HTML comments, fenced code blocks and inline code so examples in
 * documentation are not mistaken for real links.
 */
export function removeNonContent(markdown) {
  const withoutComments = markdown.replace(/<!--[\s\S]*?-->/g, '');
  const output = [];
  let openFence = null;

  for (const line of withoutComments.split(/\r?\n/)) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (openFence === null) {
        openFence = marker;
        continue;
      }
      if (openFence === marker) {
        openFence = null;
        continue;
      }
    }

    if (openFence === null) {
      output.push(line.replace(/`[^`\n]*`/g, ''));
    }
  }

  return output.join('\n');
}

/**
 * Return local Markdown link targets (without fragments or query strings).
 * External URLs and pure anchors are intentionally skipped.
 */
export function extractRelativeLinks(markdown) {
  const text = removeNonContent(markdown);
  const links = [];
  const linkPattern = /!?\[[^\]\n]*\]\(([^)\n]+)\)/g;

  for (const match of text.matchAll(linkPattern)) {
    let target = match[1].trim();
    if (target.startsWith('<')) {
      const closing = target.indexOf('>');
      if (closing === -1) continue;
      target = target.slice(1, closing);
    } else {
      target = target.split(/\s+/)[0];
    }

    if (!target || target.startsWith('#') || /^[a-z][a-z\d+.-]*:/i.test(target)) {
      continue;
    }

    const pathPart = target.split('#', 1)[0].split('?', 1)[0];
    if (!pathPart) continue;

    try {
      links.push(decodeURIComponent(pathPart));
    } catch {
      links.push(pathPart);
    }
  }

  return links;
}

async function findFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRECTORIES.has(entry.name)) {
        files.push(...(await findFiles(path.join(directory, entry.name))));
      }
    } else if (entry.isFile()) {
      files.push(path.join(directory, entry.name));
    }
  }

  return files;
}

async function pathExists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

export async function checkRepository(root = ROOT) {
  const absoluteRoot = path.resolve(root);
  const errors = [];

  for (const relativeFile of REQUIRED_FILES) {
    if (!(await pathExists(path.join(absoluteRoot, relativeFile)))) {
      errors.push(`缺少必需文件: ${relativeFile}`);
    }
  }

  const codeownersPath = path.join(absoluteRoot, '.github/CODEOWNERS');
  if (await pathExists(codeownersPath)) {
    const codeowners = await readFile(codeownersPath, 'utf8');
    const hasOwner = codeowners
      .split(/\r?\n/)
      .map((line) => line.trim())
      .some((line) => line && !line.startsWith('#') && line.includes('@'));
    if (!hasOwner) {
      errors.push('.github/CODEOWNERS 至少需要一个有效的 @owner 规则');
    }
  }

  const markdownFiles = (await findFiles(absoluteRoot))
    .filter((file) => file.toLowerCase().endsWith('.md'))
    .map((file) => path.relative(absoluteRoot, file).split(path.sep).join('/'));

  let linkCount = 0;
  for (const relativeFile of markdownFiles) {
    const absoluteFile = path.join(absoluteRoot, relativeFile);
    const content = await readFile(absoluteFile, 'utf8');

    for (const link of extractRelativeLinks(content)) {
      linkCount += 1;
      const resolvedTarget = path.resolve(path.dirname(absoluteFile), link);
      const relativeToRoot = path.relative(absoluteRoot, resolvedTarget);

      if (relativeToRoot.startsWith('..') || path.isAbsolute(relativeToRoot)) {
        errors.push(`${relativeFile} -> ${link}: 链接超出了仓库根目录`);
      } else if (!(await pathExists(resolvedTarget))) {
        errors.push(`${relativeFile} -> ${link}: 本地链接目标不存在`);
      }
    }
  }

  return { errors, linkCount, markdownFiles };
}

async function main() {
  const result = await checkRepository(ROOT);
  if (result.errors.length > 0) {
    console.error(`仓库检查失败（${result.errors.length} 项）：`);
    for (const error of result.errors) console.error(`- ${error}`);
    process.exitCode = 1;
    return;
  }

  console.log(
    `仓库检查通过：${result.markdownFiles.length} 个 Markdown 文件，` +
      `${result.linkCount} 个本地链接全部有效，所有必需文件存在。`,
  );
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
const modulePath = fileURLToPath(import.meta.url);
const isMain =
  invokedPath &&
  (process.platform === 'win32'
    ? invokedPath.toLowerCase() === modulePath.toLowerCase()
    : invokedPath === modulePath);

if (isMain) {
  await main();
}
