# Team Collaboration Workflow

[![CI](https://github.com/999Zhangxh999/team-collaboration-workflow/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/999Zhangxh999/team-collaboration-workflow/actions/workflows/ci.yml)
[![PR policy](https://github.com/999Zhangxh999/team-collaboration-workflow/actions/workflows/pr-policy.yml/badge.svg?branch=main)](https://github.com/999Zhangxh999/team-collaboration-workflow/actions/workflows/pr-policy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

一个拿来即用的 GitHub 团队协作开发流程模板。它把 **Issue 立项 → 短分支开发 → Pull Request → CODEOWNER 审查 → 自动检查 → Squash 合并 → 发布** 固化为仓库规则、模板和自动化，而不是停留在口头约定。

> 本仓库同时是模板仓库：`Use this template` 会复制文件，但不会复制分支保护、标签和 Actions 设置。新仓库请按 [部署与配置](docs/BOOTSTRAP.md) 重新应用规则。

## 流程总览

```mermaid
flowchart LR
    A["Issue<br/>目标与验收标准"] --> B["短分支<br/>feat/42-short-title"]
    B --> C["Commit<br/>Conventional Commits"]
    C --> D["Pull Request<br/>关联 Issue + 验证证据"]
    D --> E{"quality / pr-policy"}
    E -- 未通过 --> C
    E -- 通过 --> F["1 名 CODEOWNER 批准<br/>所有讨论已解决"]
    F --> G["Squash merge<br/>自动删除分支"]
    G --> H["main 可发布<br/>SemVer 标签与 Release"]
```

## 已落地规则

| 环节 | 仓库设置 | 目的 |
| --- | --- | --- |
| 主干 | 保护 `main`，禁止直接推送、强推和删除 | 保持主线始终可发布 |
| 协作 | 所有变更必须走 Pull Request | 让变更可讨论、可追溯 |
| 审查 | 至少 1 名 CODEOWNER 批准；新提交使旧批准失效，最新提交必须被批准 | 保证最后合并的代码确实被审查 |
| 讨论 | 合并前必须解决所有 review conversation | 不遗留未决问题 |
| 自动门禁 | 必须通过 `quality` 和 `pr-policy` 两个检查，且分支必须是最新的 | 用自动化守住质量与规范 |
| 合并 | 仅允许 Squash merge，自动删除已合并分支 | 保持线性历史，一个 PR 一个提交 |
| 流程 | Issue 表单、PR 模板、贡献指南、审查指南、安全策略 | 降低沟通成本，统一交付标准 |
| 发布 | 用 `.github/release.yml` 生成分类发布说明 | 让每次发布都可读、可追溯 |

分支保护对仓库管理员同样生效（`enforce_admins: true`）。

## 5 分钟开始协作

```bash
git clone https://github.com/999Zhangxh999/team-collaboration-workflow.git
cd team-collaboration-workflow

git switch main
git pull --ff-only
git switch -c docs/update-readme

# 编辑文件并提交
git add README.md
git commit -m "docs: update onboarding steps"
git push -u origin docs/update-readme
```

然后在 GitHub 创建 Pull Request，填写模板并在描述中写 `Closes #<Issue 编号>`。首次贡献前请阅读 [贡献指南](CONTRIBUTING.md)。

本地质量检查（需要 Node.js 20+）：

```bash
npm ci
npm run check
npm test
```

## 文档地图

| 你想做什么 | 先读哪份文档 |
| --- | --- |
| 第一次提交贡献 | [CONTRIBUTING.md](CONTRIBUTING.md) |
| 了解完整流程、角色与发布步骤 | [docs/WORKFLOW.md](docs/WORKFLOW.md) |
| 学会高质量地审查 PR | [docs/REVIEW_GUIDE.md](docs/REVIEW_GUIDE.md) |
| 用模板创建新仓库并自动配置 | [docs/BOOTSTRAP.md](docs/BOOTSTRAP.md) |
| 私下报告安全漏洞 | [SECURITY.md](SECURITY.md) |
| 了解社区行为规范 | [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) |
| 查看版本变更 | [CHANGELOG.md](CHANGELOG.md) |

## 仓库结构

```text
.
├── .github/
│   ├── CODEOWNERS              # 审查责任归属
│   ├── ISSUE_TEMPLATE/         # Bug / 功能 / 任务 Issue 表单
│   ├── PULL_REQUEST_TEMPLATE.md
│   ├── dependabot.yml          # 自动更新 Actions 与 npm 依赖
│   ├── release.yml             # Release Notes 分类
│   └── workflows/
│       ├── ci.yml              # quality 必过检查
│       └── pr-policy.yml       # PR 标题与 Issue 关联检查
├── docs/                       # 流程、审查、部署文档
├── scripts/
│   ├── bootstrap-github.mjs    # 可重复执行的仓库规则配置脚本
│   └── check-repository.mjs    # 文档链接与仓库结构检查
├── tests/                      # Node.js 内置测试
├── CONTRIBUTING.md
├── SECURITY.md
└── package.json
```

## 团队开始前

1. 在仓库 **Settings → Collaborators** 邀请成员。
2. 把 [.github/CODEOWNERS](.github/CODEOWNERS) 中的默认负责人改为实际成员或团队；需要自动请求审查的目录可以按路径拆分。
3. 至少指定一名备份审查者，避免单点阻塞。
4. 用 [docs/BOOTSTRAP.md](docs/BOOTSTRAP.md) 核对或重新应用分支保护与标签设置。

当前仓库默认由 `@999Zhangxh999` 担任 CODEOWNER。由于规则要求至少 1 名他人批准，**单独一个账号无法合并自己的 PR**；这是有意的协作约束，不是故障。

## License

[MIT](LICENSE) © 2026 999Zhangxh999
