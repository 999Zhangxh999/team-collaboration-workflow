# 部署与配置

文件可以复制，但 GitHub 的仓库设置、标签、Actions 权限和分支保护不会随 “Use this template” 一起复制。本文说明如何用一条命令让新仓库获得与本仓库一致的规则。

## 1. 从模板创建新仓库

1. 在本仓库页面点击 **Use this template → Create a new repository**。
2. 选择所有者、仓库名和可见性。若要使用 GitHub Free 个人的经典分支保护，公开仓库最稳妥；私有仓库请先确认当前套餐支持情况。
3. 创建后，把 [.github/CODEOWNERS](../.github/CODEOWNERS) 的 `* @999Zhangxh999` 改成真实的个人账号或组织团队。
4. 推送一次到 `main`，确认默认分支是 `main`。

## 2. 用脚本应用线上规则

环境要求：Node.js 20+，以及一个有仓库管理员权限的 GitHub 令牌。经典令牌需要 `repo` 和 `workflow` scope；细粒度令牌需要该仓库的 Administration、Contents、Issues、Pull requests 与 Actions 等读写权限（以 GitHub 当前要求为准）。

在 PowerShell 中：

```powershell
$env:GITHUB_TOKEN = "<your-token>"
node scripts/bootstrap-github.mjs owner/repo
Remove-Item Env:GITHUB_TOKEN
```

在 macOS / Linux 中：

```bash
export GITHUB_TOKEN="<your-token>"
node scripts/bootstrap-github.mjs owner/repo
unset GITHUB_TOKEN
```

脚本是幂等的，可以重复执行。它会：

- 设置仓库合并策略：只允许 Squash、删除分支后自动清理、允许 auto-merge 和更新分支；
- 开启 Issues、Projects 和 Discussions，关闭 Wiki，并标记为模板仓库；
- 设置 Actions 权限：默认令牌只读、只允许 GitHub 官方 Actions，并要求动作固定到完整 SHA；
- 创建/更新团队标签；
- 配置 `main` 分支保护；
- 尝试启用私密漏洞报告、Dependabot 漏洞告警与自动安全修复（若当前套餐或仓库可见性不支持会跳过并提示）。

脚本不会邀请协作者、不会修改 CODEOWNERS，也不会修改工作流里的 job 名称。**先改好 CODEOWNERS，再执行脚本。**

## 3. 分支保护的实际规则

脚本对默认分支应用以下设置（等价于在 **Settings → Rules / Branches** 中逐项勾选）：

| 设置 | 值 |
| --- | --- |
| Require a pull request before merging | 开启 |
| Required approvals | 1 |
| Dismiss stale pull request approvals when new commits are pushed | 开启 |
| Require review from Code Owners | 开启 |
| Require approval of the most recent reviewable push | 开启 |
| Require conversation resolution before merging | 开启 |
| Require status checks to pass | `quality`、`pr-policy` |
| Require branches to be up to date before merging | 开启 |
| Require linear history | 开启 |
| Do not allow bypassing the above settings | 开启（管理员也受约束） |
| Allow force pushes / deletions | 关闭 |

对应的 API 载荷：

```json
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["quality", "pr-policy"]
  },
  "enforce_admins": true,
  "required_pull_request_reviews": {
    "dismiss_stale_reviews": true,
    "require_code_owner_reviews": true,
    "required_approving_review_count": 1,
    "require_last_push_approval": true
  },
  "restrictions": null,
  "required_linear_history": true,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "required_conversation_resolution": true,
  "lock_branch": false,
  "allow_fork_syncing": true
}
```

### 检查名称必须一致

分支保护按检查的 **job 名称**匹配：

- `.github/workflows/ci.yml` → job `quality`
- `.github/workflows/pr-policy.yml` → job `pr-policy`

如果修改这两个名称，请同步修改 `scripts/bootstrap-github.mjs` 中的 `required_status_checks.contexts`，再重新执行脚本，否则新检查不会自动成为必过项，或被旧名称卡住。

## 4. 手动配置对照（不用脚本时）

1. **Settings → General**：默认分支设为 `main`；关闭 Allow merge commits 与 Allow rebase merging；开启 Allow squash merging、Automatically delete head branches、Allow auto-merge、Always suggest updating pull request branches。
2. **Settings → Features**：开启 Issues、Projects、Discussions；关闭 Wikis。
3. **Settings → Actions → General**：Workflow permissions 选 Read repository contents；取消 Allow GitHub Actions to create and approve pull requests；在 Actions permissions 中允许 GitHub 官方动作并要求完整 SHA。
4. **Settings → Labels**：按 [README 的说明](../README.md) 或运行脚本创建标签。
5. **Settings → Branches → Add branch protection rule**：分支模式 `main`，逐项应用上一节的规则。
6. **Settings → Code security**：开启 Dependabot alerts、Dependabot security updates 和 Private vulnerability reporting（若可用）。

## 5. 本仓库线上配置记录

| 项目 | 状态 |
| --- | --- |
| 可见性 | Public |
| 默认分支 | `main` |
| 合并方式 | Squash only，自动删除分支 |
| 必需检查 | `quality`、`pr-policy` |
| 必需批准 | 1 名 CODEOWNER，最新推送也需批准 |
| 管理员豁免 | 关闭 |
| 安全默认值 | Actions 默认令牌只读、SHA pinning、GitHub 官方动作白名单 |
| Discussions / Issues / Projects | 开启 |
| Wiki | 关闭 |
| 模板仓库 | 开启 |

> 注：仓库创建时的引导若与上图不一致，以 `scripts/bootstrap-github.mjs` 成功运行后的实际设置为准，可在 Settings 中逐项核对。

## 6. 常见问题

### 为什么只有我一个账号却无法合并 PR？

规则要求至少 1 名其他 CODEOWNER 批准，作者不能批准自己的 PR。请邀请协作者并更新 CODEOWNERS。不要为了绕过而长期关闭 `enforce_admins` 或删除检查。

### 分支保护脚本返回 404 / 403

- 先确认仓库中已经有 `main` 分支（空仓库没有分支无法保护）。
- 确认令牌有 Administration 写权限，并且登录账号是仓库管理员。
- 个人私有仓库的经典分支保护可能受 GitHub 套餐限制；将仓库改为公开或使用支持该功能的套餐/组织。

### Actions 没有运行

- 检查仓库 **Actions** 标签页是否已启用工作流。
- 来自 fork 的首次贡献可能需要维护者在 PR 中点击批准运行。
- 若限制为 GitHub 官方 Actions，`uses:` 只能使用 GitHub 官方仓库或已加入允许列表的动作；当前两个工作流只使用官方 Actions，并固定到完整 SHA。
