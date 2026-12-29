import assert from 'node:assert/strict';
import test from 'node:test';

import {
  BRANCH_PROTECTION,
  LABELS,
  REPOSITORY_SETTINGS,
  bootstrapGitHub,
  parseRepository,
} from '../scripts/bootstrap-github.mjs';

test('parseRepository accepts owner/repo, URL and .git suffix', () => {
  assert.equal(parseRepository('999Zhangxh999/team-collaboration-workflow'), '999Zhangxh999/team-collaboration-workflow');
  assert.equal(
    parseRepository('https://github.com/999Zhangxh999/team-collaboration-workflow.git'),
    '999Zhangxh999/team-collaboration-workflow',
  );
  assert.throws(() => parseRepository('not-a-repository'));
  assert.throws(() => parseRepository('owner/repo/extra'));
});

test('branch protection keeps the core team rules enabled', () => {
  assert.equal(BRANCH_PROTECTION.enforce_admins, true);
  assert.equal(BRANCH_PROTECTION.required_pull_request_reviews.required_approving_review_count, 1);
  assert.equal(BRANCH_PROTECTION.required_pull_request_reviews.require_code_owner_reviews, true);
  assert.equal(BRANCH_PROTECTION.required_pull_request_reviews.require_last_push_approval, true);
  assert.equal(BRANCH_PROTECTION.required_linear_history, true);
  assert.equal(BRANCH_PROTECTION.allow_force_pushes, false);
  assert.equal(BRANCH_PROTECTION.allow_deletions, false);
  assert.equal(BRANCH_PROTECTION.required_conversation_resolution, true);
  assert.deepEqual(BRANCH_PROTECTION.required_status_checks.contexts, ['quality', 'pr-policy']);
});

test('repository settings describe a squash-only template repository', () => {
  assert.equal(REPOSITORY_SETTINGS.allow_squash_merge, true);
  assert.equal(REPOSITORY_SETTINGS.allow_merge_commit, false);
  assert.equal(REPOSITORY_SETTINGS.allow_rebase_merge, false);
  assert.equal(REPOSITORY_SETTINGS.delete_branch_on_merge, true);
  assert.equal(REPOSITORY_SETTINGS.is_template, true);
  assert.equal(REPOSITORY_SETTINGS.has_discussions, true);
  assert.equal(REPOSITORY_SETTINGS.has_wiki, false);
});

test('required labels do not contain duplicates', () => {
  const names = LABELS.map((label) => label.name);
  assert.equal(new Set(names).size, names.length);
  for (const required of ['bug', 'enhancement', 'documentation', 'task', 'dependencies', 'skip-issue-link']) {
    assert.ok(names.includes(required), `缺少标签 ${required}`);
  }
});

test('bootstrap updates existing labels, creates absent labels and applies protection', async () => {
  const calls = [];
  const existingLabels = new Set(['bug', 'enhancement', 'documentation']);
  const json = (status, data) =>
    new Response(data === null ? null : JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });

  const fetchImpl = async (url, init = {}) => {
    const endpoint = new URL(url).pathname;
    const method = init.method;
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ method, endpoint, body, authorization: init.headers?.Authorization });

    if (method === 'GET' && endpoint === '/repos/acme/demo') {
      return json(200, { default_branch: 'main', full_name: 'acme/demo' });
    }
    if (method === 'PATCH' && endpoint.startsWith('/repos/acme/demo/labels/')) {
      const name = decodeURIComponent(endpoint.slice('/repos/acme/demo/labels/'.length));
      return existingLabels.has(name) ? json(200, { name }) : json(404, { message: 'Not Found' });
    }
    if (method === 'POST' && endpoint === '/repos/acme/demo/labels') {
      return json(201, { name: body.name });
    }
    if (
      ['private-vulnerability-reporting', 'vulnerability-alerts', 'automated-security-fixes'].some(
        (segment) => endpoint.endsWith(`/${segment}`),
      )
    ) {
      return new Response(null, { status: 204 });
    }
    return json(200, {});
  };

  const result = await bootstrapGitHub({
    token: 'test-token',
    repository: 'acme/demo',
    apiRoot: 'https://api.test',
    fetchImpl,
    logger: { log() {}, warn() {} },
  });

  assert.equal(result.branch, 'main');
  assert.deepEqual(result.warnings, []);
  assert.ok(calls.every((call) => call.authorization === 'Bearer test-token'));

  const labelPosts = calls.filter(
    (call) => call.method === 'POST' && call.endpoint === '/repos/acme/demo/labels',
  );
  const labelPatches = calls.filter(
    (call) => call.method === 'PATCH' && call.endpoint.includes('/labels/'),
  );
  assert.equal(labelPosts.length, LABELS.length - existingLabels.size);
  // Every label is tried with PATCH first; a missing label falls back to POST.
  assert.equal(labelPatches.length, LABELS.length);

  const protection = calls.find((call) => call.endpoint === '/repos/acme/demo/branches/main/protection');
  assert.equal(protection.method, 'PUT');
  assert.deepEqual(protection.body, BRANCH_PROTECTION);
});
