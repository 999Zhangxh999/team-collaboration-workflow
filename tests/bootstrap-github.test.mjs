import assert from 'node:assert/strict';
import test from 'node:test';

import {
  BRANCH_PROTECTION,
  LABELS,
  REPOSITORY_SETTINGS,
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
