#!/usr/bin/env node
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const API_ROOT = (process.env.GITHUB_API_URL || 'https://api.github.com').replace(/\/+$/, '');

export const REPOSITORY_SETTINGS = {
  description:
    '可复用的 GitHub 团队协作开发流程：Issue → PR → CODEOWNER 审查 → CI → Squash → Release',
  has_issues: true,
  has_projects: true,
  has_wiki: false,
  has_discussions: true,
  is_template: true,
  allow_squash_merge: true,
  allow_merge_commit: false,
  allow_rebase_merge: false,
  allow_auto_merge: true,
  allow_update_branch: true,
  delete_branch_on_merge: true,
  squash_merge_commit_title: 'PR_TITLE',
  squash_merge_commit_message: 'COMMIT_MESSAGES',
};

export const BRANCH_PROTECTION = {
  required_status_checks: {
    strict: true,
    contexts: ['quality', 'pr-policy'],
  },
  enforce_admins: true,
  required_pull_request_reviews: {
    dismiss_stale_reviews: true,
    require_code_owner_reviews: true,
    required_approving_review_count: 1,
    require_last_push_approval: true,
  },
  restrictions: null,
  required_linear_history: true,
  allow_force_pushes: false,
  allow_deletions: false,
  required_conversation_resolution: true,
  lock_branch: false,
  allow_fork_syncing: true,
};

export const TOPICS = [
  'team-collaboration',
  'github-workflow',
  'code-review',
  'branch-protection',
  'github-actions',
  'developer-experience',
  'template',
];

export const LABELS = [
  { name: 'bug', color: 'd73a4a', description: '可复现的缺陷或回归' },
  { name: 'enhancement', color: 'a2eeef', description: '新功能或有价值的改进' },
  { name: 'documentation', color: '0075ca', description: '文档补充或修正' },
  { name: 'task', color: 'fbca04', description: '工程任务、测试或仓库维护' },
  { name: 'dependencies', color: '0366d6', description: '依赖或 GitHub Actions 更新' },
  { name: 'priority: high', color: 'b60205', description: '高优先级：应优先处理' },
  { name: 'priority: medium', color: 'd4c5f9', description: '中优先级' },
  { name: 'priority: low', color: '0e8a16', description: '低优先级' },
  { name: 'status: blocked', color: 'e99695', description: '被外部条件阻塞，需注明原因' },
  { name: 'status: needs review', color: '5319e7', description: '需要补充信息或再次审查' },
  {
    name: 'skip-issue-link',
    color: 'ededed',
    description: '维护者认可的不关联 Issue 的 PR 例外',
  },
  { name: 'skip-changelog', color: 'ffffff', description: '不写入 Release Notes' },
  { name: 'good first issue', color: '7057ff', description: '适合首次贡献者' },
  { name: 'help wanted', color: '008672', description: '欢迎社区协助' },
];

export function parseRepository(value) {
  const repository = String(value || '')
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) {
    throw new Error('仓库参数必须是 owner/repo，例如 999Zhangxh999/team-collaboration-workflow');
  }
  return repository;
}

export async function bootstrapGitHub({
  token,
  repository: repositoryInput,
  apiRoot = API_ROOT,
  fetchImpl = fetch,
  logger = console,
}) {
  if (!token) {
    throw new Error('缺少 GITHUB_TOKEN（或 GH_TOKEN）环境变量');
  }

  const repository = parseRepository(repositoryInput);
  const base = apiRoot.replace(/\/+$/, '');

  async function request(method, endpoint, body, { accept = 'application/vnd.github+json' } = {}) {
    const response = await fetchImpl(`${base}${endpoint}`, {
      method,
      headers: {
        Accept: accept,
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'team-collaboration-workflow-bootstrap',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const raw = await response.text();
    let data = null;
    if (raw) {
      try {
        data = JSON.parse(raw);
      } catch {
        data = raw;
      }
    }

    if (!response.ok) {
      const detail =
        data && typeof data === 'object' && data.message
          ? data.message
          : typeof data === 'string'
            ? data.slice(0, 300)
            : '';
      const error = new Error(`${method} ${endpoint} → HTTP ${response.status} ${detail}`.trim());
      error.status = response.status;
      error.details = data;
      throw error;
    }

    logger.log(`✓ ${method} ${endpoint}`);
    return data;
  }

  const repositoryInfo = await request('GET', `/repos/${repository}`);
  const branch = repositoryInfo.default_branch;
  if (!branch) {
    throw new Error('仓库没有默认分支。请先把初始提交推送到 main，再运行本脚本。');
  }
  logger.log(`目标：${repositoryInfo.full_name}（默认分支 ${branch}）`);

  await request('PATCH', `/repos/${repository}`, REPOSITORY_SETTINGS);
  await request('PUT', `/repos/${repository}/actions/permissions/workflow`, {
    default_workflow_permissions: 'read',
    can_approve_pull_request_reviews: false,
  });
  await request('PUT', `/repos/${repository}/actions/permissions`, {
    enabled: true,
    allowed_actions: 'selected',
    github_owned_allowed: true,
    verified_allowed: false,
    patterns_allowed: [],
    sha_pinning_required: true,
  });
  await request('PUT', `/repos/${repository}/topics`, { names: TOPICS });

  for (const label of LABELS) {
    try {
      await request(
        'PATCH',
        `/repos/${repository}/labels/${encodeURIComponent(label.name)}`,
        { color: label.color, description: label.description },
      );
    } catch (error) {
      if (error.status !== 404) throw error;
      await request('POST', `/repos/${repository}/labels`, label);
    }
  }

  const warnings = [];
  async function optional(label, method, endpoint, body, options) {
    try {
      await request(method, endpoint, body, options);
    } catch (error) {
      warnings.push(`${label}：${error.message}`);
      logger.warn(`⚠ ${label} 未启用：${error.message}`);
    }
  }

  await optional(
    '私密漏洞报告',
    'PUT',
    `/repos/${repository}/private-vulnerability-reporting`,
  );
  await optional(
    'Dependabot 漏洞告警',
    'PUT',
    `/repos/${repository}/vulnerability-alerts`,
    undefined,
    { accept: 'application/vnd.github+json' },
  );
  await optional(
    'Dependabot 自动安全修复',
    'PUT',
    `/repos/${repository}/automated-security-fixes`,
  );

  await request(
    'PUT',
    `/repos/${repository}/branches/${encodeURIComponent(branch)}/protection`,
    BRANCH_PROTECTION,
  );

  logger.log('');
  logger.log('✅ 仓库规则配置完成。');
  logger.log('   - 合并：Squash only、自动删除分支、auto-merge 已启用');
  logger.log('   - 分支保护：必需 quality/pr-policy、1 名 CODEOWNER、最新推送需批准、管理员也受约束');
  logger.log('   - Actions：默认令牌只读、仅 GitHub 官方动作、要求 SHA pinning');
  if (warnings.length > 0) {
    logger.log(`   - 有 ${warnings.length} 项可选安全功能未启用（见上方提示）`);
  }

  return { branch, warnings };
}

async function main() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const repository = process.argv[2] || process.env.GITHUB_REPOSITORY;
  if (!repository) {
    console.error('用法：node scripts/bootstrap-github.mjs owner/repo');
    process.exitCode = 1;
    return;
  }

  try {
    await bootstrapGitHub({ token, repository });
  } catch (error) {
    console.error(`配置失败：${error.message}`);
    if (error.details) {
      console.error(JSON.stringify(error.details, null, 2));
    }
    process.exitCode = 1;
  }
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
