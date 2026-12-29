# 贡献指南

感谢你愿意改进这个项目。所有参与者都应遵守 [行为准则](CODE_OF_CONDUCT.md)。开始之前，请先阅读 [团队协作流程](docs/WORKFLOW.md)；安全漏洞请不要走公开流程，而是按 [安全策略](SECURITY.md) 私下报告。

## 本地准备

- Git
- Node.js 20 或更高版本（CI 使用 Node.js 22）
- npm 10 或更高版本

```bash
git clone https://github.com/999Zhangxh999/team-collaboration-workflow.git
cd team-collaboration-workflow
npm ci
npm run check
npm test
```

仓库没有运行时依赖，`node_modules` 不会进入版本控制。

## 必须遵守的规则

- 不直接向 `main` 推送、强制推送或删除 `main`。
- 每个 PR 聚焦一个逻辑变更，并关联一个 Issue。
- PR 标题必须符合 Conventional Commits，且会作为 Squash 提交的标题。
- `quality` 和 `pr-policy` 两个检查必须通过。
- 至少获得 1 名 CODEOWNER 的批准；作者不能批准自己的 PR。
- 最后一次推送后仍需有有效批准，且所有 review 讨论都已解决。
- 合并方式只允许 **Squash and merge**；合并后分支自动删除。

## 1. 先有 Issue

从仓库的 **Issues → New issue** 选择表单：

| 表单 | 适用场景 | 默认标签 |
| --- | --- | --- |
| 缺陷报告 | 可复现的缺陷、回归 | `bug` |
| 功能请求 | 新能力或有价值的改进 | `enhancement` |
| 任务 | 文档、测试、工程维护 | `task` |

一个可进入开发的 Issue 至少有：

- 明确的背景或问题；
- 可验证的验收标准；
- 范围边界、依赖和风险；
- 由维护者确认的优先级与负责人。

如果只是小的文档或 CI 修改，可以创建简短的 `task` Issue。确实不适合新建 Issue 的例外情况，由维护者在 PR 上添加 `skip-issue-link` 标签并在描述中说明理由。

## 2. 创建短分支

分支从最新 `main` 创建，生命周期尽量不超过 2 个工作日，名称使用小写 kebab-case：

```bash
git switch main
git pull --ff-only
git switch -c feat/42-review-dashboard
```

| 前缀 | 用途 | 示例 |
| --- | --- | --- |
| `feat/` | 新功能 | `feat/42-review-dashboard` |
| `fix/` | 缺陷修复 | `fix/57-broken-link` |
| `docs/` | 文档 | `docs/63-onboarding` |
| `test/` | 测试 | `test/71-policy-tests` |
| `refactor/` | 不改变行为的重构 | `refactor/80-check-script` |
| `chore/` | 构建、依赖、维护 | `chore/15-dependencies` |
| `hotfix/` | 紧急修复 | `hotfix/90-release-blocker` |

推荐带上 Issue 编号，便于追溯。外部贡献者没有写权限时，请先 fork，再从 fork 创建分支。

## 3. 提交清晰的 Commit

格式：

```text
<type>(<可选 scope>): <简短说明>
```

常用 `type`：

| type | 含义 |
| --- | --- |
| `feat` | 新功能 |
| `fix` | 缺陷修复 |
| `docs` | 文档 |
| `test` | 测试 |
| `refactor` | 不改变行为的重构 |
| `perf` | 性能优化 |
| `build` | 构建系统或依赖 |
| `ci` | CI 配置或脚本 |
| `chore` | 其他维护 |
| `revert` | 回滚已有提交 |

示例：

```text
feat(ci): add pull request policy check
fix(policy): accept linked issue URLs
docs: clarify release steps
feat(api)!: remove legacy endpoint
```

破坏性变更在 type 后加 `!`，并在正文解释迁移方法。每个提交做到单一职责、可回滚，不提交 `WIP` 或无意义消息。最终合并到 `main` 的提交标题由 PR 标题决定。

## 4. 发起 Pull Request

```bash
git push -u origin docs/update-readme
```

在 GitHub 创建 PR 到 `main`，填写 [PR 模板](.github/PULL_REQUEST_TEMPLATE.md)：

1. **标题**使用 Conventional Commits。例：`docs: clarify release steps`。允许的 type 与上表一致，总长度 2–100 个字符。
2. **描述**说明改了什么、为什么改，并在 `Closes #12` 中关联 Issue。也可以使用 `Fixes`、`Resolves` 或 `Refs #12`。
3. **验证证据**写明你运行的命令与结果；涉及界面时附截图或录屏。
4. **风险与回滚**说明可能出现的问题以及回滚办法。
5. 未完成的 PR 请先转 Draft，获得早期反馈后再标记 Ready for review。

PR 规模建议：目标在 400 行变更以内。超过时优先拆分；确实无法拆分的重构或生成文件请在描述中解释。

`pr-policy` 允许两类例外：

- 维护者添加 `skip-issue-link` 标签，并在正文说明不关联 Issue 的理由；
- 依赖更新机器人（`dependabot[bot]`）发起的 PR。

## 5. 本地检查与 CI

提交前运行：

```bash
npm run check
npm test
```

PR 上的两个必过检查：

| 检查名 | 作用 |
| --- | --- |
| `quality` | 必需的仓库结构、文档链接检查和 Node.js 测试；同时覆盖 `main` 的推送 |
| `pr-policy` | 检查 PR 标题格式和 Issue 关联；编辑标题、正文或标签后会自动重跑 |

检查失败时请修复根因，不要把重跑当成解决方案。只有确认是基础设施抖动导致时，才请求维护者重跑。首次贡献者可能需要维护者批准后工作流才会开始运行。

## 6. 回应审查并合并

- 审查者应在 1 个工作日内给出首次反馈（建议目标，不是强制 SLA）。
- 使用 `blocker:`、`suggestion:`、`question:`、`nit:`、`praise:` 等前缀标注评论类型，详见 [代码审查指南](docs/REVIEW_GUIDE.md)。
- 作者应逐条回复并推送更新；解决讨论前先确认审查者没有未回答的阻塞问题。
- 新提交会令旧批准失效，需要重新批准。获得批准后不要未经审查再推送提交。
- 满足全部门禁后，由作者合并，使用 **Squash and merge**，确认提交标题是 Conventional Commits，删除源分支。

如果 `pr-policy` 因缺少 Issue 关联而失败，先检查 PR 描述是否有正确的 `Closes #编号`，再让维护者判断是否属于可豁免的例外。

## 7. 文档、测试与发布

- 行为或流程变化时同步更新文档与测试。
- 面向用户的变更需要能体现在 Release Notes 中，由 PR 标签分类。
- 发布由维护者执行，步骤见 [WORKFLOW.md 的发布章节](docs/WORKFLOW.md#7-发布)。
- 使用 `skip-changelog` 标签可让维护性变更不进入发布说明。

## 提交前检查清单

- [ ] 已有关联的 Issue，或已说明例外原因
- [ ] 分支命名正确、基于最新 `main`
- [ ] PR 标题符合 Conventional Commits
- [ ] `npm run check` 和 `npm test` 通过
- [ ] 已写验证证据；界面变更附截图或录屏
- [ ] 文档与测试已按需更新
- [ ] 没有提交密钥、令牌或个人信息
- [ ] 已获得所需审查，所有讨论已解决

再次感谢你的贡献。流程是为了让协作更顺畅；如果规则本身阻碍了交付，请开 Issue 提议改进，而不是绕过它。
