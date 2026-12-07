# fanqie-novel-publish

番茄小说作家后台（fanqienovel.com / muye）自动化发布技能。Playwright 驱动，支持：
建书、章节批量上传、逐章发布、分卷增量管理、发布验证与字数对账。

## 安装

```bash
npm install playwright && npx playwright install chromium
```

## 快速开始

1. 启动带 CDP 的 Chrome（SKILL.md §前置条件）
2. 准备章节 md（`第N章_标题.md` + `# 第N章 标题` 头）
3. 设置 `FQ_BOOK_ID` / `FQ_BOOK_NAME` / `FQ_STATE_FILE` 后运行 `scripts/publish_fanqie.js`
4. 按 SKILL.md §验收标准核对

## 来源与适配

实测适配番茄 Web 后台 2026-12 版本（Arco Design + ProseMirror）。平台改版后优先检查
SKILL.md 坑清单 §5-§7 的选择器与交互流。
