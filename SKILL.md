---
name: fanqie-novel-publish
description: |
  番茄小说作家后台自动化发布：新建书、批量上传章节、发布/定时发布、分卷管理、发布验证。
  触发场景："番茄发书 / 番茄上传章节 / 新书建书 / 批量发布章节 / 完本签约上传 / 番茄后台自动化 /
  发布验证字数对账"。适用于长篇小说完本或连载稿件向 fanqienovel.com 作家后台（muye）的
  端到端发布。不代替作者发起签约（签约按钮留给作者本人）。
---

# fanqie-novel-publish：番茄小说后台自动化发布

Playwright 驱动的番茄作家后台发布管线。实测适配 2026-12 番茄 Web 后台（Vue/Arco + ProseMirror 编辑器）。

## 前置条件

```bash
npm install playwright && npx playwright install chromium
```

**Chrome CDP（关键）**：Chrome 136+ 禁止默认用户目录开 CDP，必须独立目录启动：

```bash
pkill -f "Google Chrome"; sleep 4
open -na "Google Chrome" --args --remote-debugging-port=9222 --user-data-dir=/tmp/fq-chrome-profile
curl -s http://127.0.0.1:9222/json/version   # 返回 JSON 即就绪
```

登录态：`state/fanqie-storage-state.json`（首次真人扫码后用 `context.storageState()` 保存；
过期用 `node scripts/inject-state.js` 注入并验证，页面出现工作台元素即有效）。

## 运行参数（必填，无默认值）

| 环境变量 | 含义 |
|---|---|
| `FQ_BOOK_ID` | 书号（书籍信息页 URL 里取） |
| `FQ_BOOK_NAME` | 书名（章节管理 URL 用） |
| `FQ_STATE_FILE` | 发布状态文件路径（断点续传/防重） |
| `FQ_STORAGE_STATE` | 登录态 cookies 文件路径（inject-state.js） |

## 章节素材格式

`prepare_chapters.py` 只解析 `.md`：文件名 `第12章_标题.md`，正文首行 `# 第12章 标题`（一级标题会被剥掉）。
其他格式（txt 等）先转成该结构再喂管线。

## 基本命令

```bash
FQ_BOOK_ID=<书号> FQ_BOOK_NAME='<书名>' FQ_STATE_FILE=$PWD/state/publish-state.json \
node scripts/publish_fanqie.js --dir <章节目录> [--start-from 第N章] [--volume <卷名>] \
  [--daily-limit-chars 200000] --confirm     # 去掉 --confirm 则干跑
```

## 十一条实测坑（必读，全踩过）

1. **Chrome CDP**：默认 profile 起的 Chrome 9222 永远连不上（136+ 安全限制），必须 `--user-data-dir`。
2. **React 受控输入**：`el.value=xx` 会被值跟踪器吞掉；必须
   `Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input, v)` + `input` 事件。
3. **分卷弹窗**：新建分卷是行内编辑态，要点**绿色✓**提交；**Enter 会关弹窗丢弃**；最后点「确定」落库。
4. **空卷限制**：平台 toast「暂不支持创建多个无章节的分卷」→ 卷只能随章节增量建（灌满一卷再建下一卷）。
5. **verify 假阳性**：草稿箱行与已发布列表同构，脚本可能在草稿箱误报成功。
   **唯一真值 = 章节管理「章节管理」标签（非草稿箱）出现该章且状态为已发布/审核中**；
   workbench 卡片有缓存延迟，不可信。
6. **发布确认弹窗**：标题「发布设置」，含「是否使用AI」——按需选择；确认按钮为「确认提交」
   （正则要含它，旧版只匹配 确认发布/确认提交/确认修改/确认/确定/保存 会漏）。
7. **点击竞态**：管理页每页首行被吸顶表头遮挡，Playwright 可点击性检查永不过
   → `locator.evaluate(el => el.click())` JS 派发兜底；冷加载元素 15s 内可能不进 DOM，
   一律先 `waitForSelector` 再 `count()`。
8. **建书 API**：`POST /api/author/book/create/v0/` 返回 `-2006 该书名已存在` = 重名（含自己刚建的）。
   挂 `page.on('response')` 抓 API 错误码是定位这类静默失败的最快手段。
9. **建书表单引导层**：「签约模式说明」要点「知道了」关掉，否则所有输入框 fill 超时。
   签约模式（连载/半连载/完本）创建后锁定不可改。
10. **字数口径**：平台列表字数 ≈ 去空白字符数，与编辑器「正文字数」同口径，对账容差 ±30。
11. **日发限额**：50k 字/日为社区推断的安全阈值非实测红线；放宽观察，报错即停次日续跑
    （状态文件断点续传 + `--skip-published` 防重）。

## 验收标准（DoD）

1. 章节管理页（非草稿箱）N 章全部「已发布」，字数与稿件对账 ±30；
2. 账号下**其他书籍零变动**（每次批量前后各复核一次）；
3. 草稿箱无残留垃圾草稿；
4. 关键步骤截图存档；
5. **签约发起留给作者本人**（签约机会按书计算，agent 不代点）。

## 详细操作手册

逐页面交互细节（建书表单字段、分卷弹窗 DOM、草稿→发布最后一公里调试路径）见 `references/playbook.md`。
