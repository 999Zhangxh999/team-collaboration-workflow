# 团队协作流程

本文定义团队从想法到发布的完整路径。目标读者是 2–8 人的产品、开发与测试团队，也可以按需裁剪。

## 1. 原则

1. **小批量交付**：把问题拆小、把 PR 做小、把反馈周期缩短。
2. **一切可追溯**：每个 PR 能追到一个 Issue，每个发布能追到一组 PR。
3. **自动化守护底线**：格式、链接、测试交给 CI；审查把时间留给设计、边界和风险。
4. **同行审查**：至少一名非作者审查；作者不能批准自己的变更。
5. **默认安全，例外留痕**：不绕过保护规则；紧急情况按约定升级并复盘。

## 2. 角色与职责

| 角色 | 职责 |
| --- | --- |
| Issue 发起人 | 描述问题、补充复现或验收标准，回答澄清问题 |
| PR 作者 | 拆分变更、写测试与验证证据、回应每一轮审查、执行合并 |
| Reviewer / CODEOWNER | 在 1 个工作日内首次响应；关注正确性、可维护性、测试与风险；明确 Approve 或 Request changes |
| 维护者（Maintainer） | 分类 Issue、分配负责人、维护标签和规则、发布、处理例外与复盘 |
| 发布负责人（Release Manager） | 确认 `main` 绿色、生成版本号和 Release Notes、完成发布与回滚预案 |

小团队中一个人可以承担多个角色，但 **同一 PR 的批准人不能是作者**。团队应至少指定一名备份 CODEOWNER。

## 3. 流程总览

```mermaid
 flowchart LR
    I["1. Issue<br/>问题 / 验收标准"] --> T["2. Triage<br/>标签 / 负责人 / 优先级"]
    T --> B["3. Branch<br/>type/issue-slug"]
    B --> C["4. Commit<br/>原子提交"]
    C --> P["5. Pull Request<br/>模板 / 关联 Issue"]
    P --> CI{"6. 自动检查<br/>quality / pr-policy"}
    CI -- 失败 --> C
    CI -- 通过 --> R["7. Code Review<br/>1 名 CODEOWNER 批准"]
    R -- 需要修改 --> C
    R -- 通过 --> M["8. Squash merge<br/>删除分支"]
    M --> D["9. 发布<br/>SemVer + Release"]
```

## 4. 从 Issue 开始

### 4.1 创建与分类

- 必须使用 [Issue 表单](../.github/ISSUE_TEMPLATE/) 创建 `bug`、`enhancement` 或 `task`。
- 维护者在 1 个工作日内完成 Triage：确认类型、优先级（`priority: high/medium/low`）、负责人和迭代/里程碑。
- 信息不足的 Issue 标记为 `status: needs review` 或留言提问；阻塞时添加 `status: blocked` 并写明阻塞原因与解除条件。

### 4.2 进入开发的准备度（Definition of Ready）

- [ ] 问题或用户价值清楚
- [ ] 验收标准可验证
- [ ] 已说明范围外事项或依赖
- [ ] 有负责人和优先级
- [ ] 预计变更能在 2 个工作日内完成；否则拆成子 Issue

## 5. 分支与提交

### 5.1 分支

从最新 `main` 创建短生命周期分支：

```bash
git switch main
git pull --ff-only
git switch -c feat/42-review-dashboard
```

命名规则：`<type>/<issue-number>-<short-slug>`，其中 type 为 `feat`、`fix`、`docs`、`test`、`refactor`、`chore` 或 `hotfix`。分支尽量在 2 个工作日内合并，长时间运行的变更应拆分并逐步合入 `main`。

### 5.2 提交

- 遵循 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/v1.0.0/)：`<type>(<scope>)?: <summary>`。
- 一个提交只做一件事；提交信息解释“为什么”，而不只是“改了什么”。
- 破坏性变更使用 `!` 或 `BREAKING CHANGE:` 页脚。
- 不在提交中放密钥、访问令牌或个人信息。

详细的 type 表、示例与本地检查命令见 [CONTRIBUTING.md](../CONTRIBUTING.md)。

## 6. Pull Request 与自动门禁

### 6.1 PR 的作者责任

1. 标题符合 Conventional Commits（因为它是最终的 Squash 提交标题）。
2. 填写 [PR 模板](../.github/PULL_REQUEST_TEMPLATE.md)，用 `Closes #42` 关联 Issue。
3. 提供验证证据：命令、结果、截图或录屏。
4. 保持 PR 小：目标 ≤ 400 行变更、一个逻辑目标。半成品先开 Draft。
5. 自己先读一遍 diff，删除调试代码和无用文件。

### 6.2 必过检查

| 检查 | 触发 | 内容 |
| --- | --- | --- |
| `quality` | PR、推送到 `main`、手动触发 | `npm ci --ignore-scripts`、`npm run check`、`npm test` |
| `pr-policy` | PR 打开、编辑、重开、同步提交、改标签 | PR 标题格式、Issue 关联；`skip-issue-link` 标签和 Dependabot 是显式例外 |

分支保护要求分支基于最新 `main` 且检查通过。PR 有新提交后，旧批准作废，需要重新审查最新版本。

找不到检查时，先确认 PR 已经触发对应工作流；首次贡献者可能需要维护者批准运行。修改工作流名称或 job 名称时，必须同步更新 [配置脚本](../scripts/bootstrap-github.mjs) 中的 `required_status_checks.contexts`，否则会阻塞合并。

### 6.3 审查

- 至少 1 名 CODEOWNER 通过；CODEOWNER 由 [.github/CODEOWNERS](../.github/CODEOWNERS) 定义。
- 审查者使用 [代码审查指南](REVIEW_GUIDE.md)，用 `blocker:` 明确阻塞项。
- 所有 review conversation 必须解决。
- 审查通过后仍要推送改动时，应重新请求审查并等待最新提交被批准。
- 维护者不得用管理员身份绕过检查；紧急例外走第 9 节。

### 6.4 合并条件与动作

合并前逐项确认：

- [ ] 已关联 Issue，或存在被认可的例外
- [ ] 最新提交的 `quality` 和 `pr-policy` 均通过
- [ ] 至少 1 名 CODEOWNER 已批准最新提交
- [ ] 所有讨论已解决
- [ ] 分支已更新到最新 `main`
- [ ] PR 标题符合 Conventional Commits，且已填写标签

满足条件后使用 **Squash and merge**。合并提交标题使用 PR 标题，正文包含提交说明。合并后源分支自动删除；关联 Issue 随合并关闭。不得使用普通 Merge commit 或 Rebase merge。

## 7. 发布

### 7.1 版本号

使用 [Semantic Versioning](https://semver.org/lang/zh-CN/)：`MAJOR.MINOR.PATCH`。

| 变更 | 版本 |
| --- | --- |
| 不兼容的 API/流程变更 | `MAJOR` |
| 向后兼容的新功能 | `MINOR` |
| 向后兼容的缺陷修复 | `PATCH` |

### 7.2 发布步骤

1. 确认 `main` 上最新 `quality` 检查通过，相关 PR 已合并。
2. 确认 PR 标签能正确分类到 [.github/release.yml](../.github/release.yml) 的发布说明分组。
3. 发布负责人创建 GitHub Release，标签格式 `vX.Y.Z`，目标为 `main`。
4. 点击 **Generate release notes**（或使用 `gh release create vX.Y.Z --generate-notes`），检查自动生成的说明：
   - 破坏性变更有迁移说明；
   - 新功能、修复和依赖更新归类正确；
   - 不包含内部噪音或敏感信息。
5. 发布 Release；记录回滚版本与回滚负责人。
6. Release Notes 是发布事实来源；`CHANGELOG.md` 可补充面向团队的摘要。

### 7.3 发布后

观察错误率、流水线和反馈。发现严重问题优先执行回滚或前向修复，并按第 9 节记录事件。

## 8. 标签约定

| 标签 | 用途 |
| --- | --- |
| `bug` | 缺陷 |
| `enhancement` | 新功能或改进 |
| `documentation` | 文档 |
| `task` | 工程任务 |
| `dependencies` | 依赖更新 |
| `priority: high/medium/low` | 优先级 |
| `status: blocked` | 有外部阻塞，需写清阻塞原因 |
| `status: needs review` | 需要补充信息或再次审查 |
| `skip-issue-link` | 维护者认可的“不关联 Issue”例外 |
| `skip-changelog` | 不进入发布说明 |
| `good first issue` / `help wanted` | 欢迎新贡献者或寻求帮助 |

标签由维护者管理；Issue 表单会自动添加默认类型标签。贡献者不要自行创建重复标签。

## 9. 例外、紧急修复与复盘

### 9.1 紧急修复

- 使用 `hotfix/<issue>-<slug>` 分支，仍然提交 PR 并运行两个必过检查，目标是最小改动。
- 先通知值班/备份审查者加速审查；不得因为“紧急”跳过测试或事后补文档。
- 若规则本身导致无法响应事故（例如没有在线审查者），只能由仓库管理员临时调整保护规则，并在事后 Issue 中记录：时间、原因、批准人、实际变更加固、恢复规则时间。
- 破窗操作应在 24 小时内恢复原规则并复盘；不得把临时例外变成日常流程。

### 9.2 事故与回滚

- 首选 `git revert` 生成一个普通 PR 并注明事故 Issue；不要在保护的主干上强推回退。
- 若必须重新部署旧 Release，记录回滚到的标签和验证结果。
- 对 `priority: high` 的缺陷或无审查发布的例外进行无责复盘，输出改进行动并指定负责人。

## 10. 度量与持续改进

每个迭代或每月查看：

- **前置时间**：Issue 进入开发到合并的时长；
- **审查响应时间**：PR 创建到首次有意义反馈的时长；
- **PR 大小**：变更行数分布，是否经常超过 400 行；
- **CI 通过率**：失败原因是代码问题、基础设施还是流程不清；
- **逃逸缺陷**：合并后发现的问题，以及哪道门禁可以更早发现。

指标用于改进流程，不用于个人排名。若规则拖慢交付，用 Issue 提出变更提案，经讨论后更新模板与保护配置。
