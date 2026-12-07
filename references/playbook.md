# 番茄后台发布 · 详细作战手册（逐页面交互细节）

> SKILL.md 的展开版。实测适配 2026-12 番茄 Web 后台。`BOOK` 泛指你自己的书号，`书名` 泛指自己的书名。

## 一、关键 URL

| 页面 | URL 模式 |
|---|---|
| 发布编辑器（新章） | `https://fanqienovel.com/main/writer/{BOOK}/publish/?enter_from=newchapter_0` |
| 草稿编辑器 | `https://fanqienovel.com/main/writer/{BOOK}/publish/{draftId}/?enter_from=modifydraft` |
| 章节管理 | `https://fanqienovel.com/main/writer/chapter-manage/{BOOK}&{encodeURIComponent(书名)}?type=1` |
| 草稿预览 | `https://fanqienovel.com/main/writer/preview/{BOOK}&{draftId}` |
| 书籍信息 | `https://fanqienovel.com/main/writer/book-info/{BOOK}?type=1` |
| 创建新书 | `https://fanqienovel.com/main/writer/create` |

## 二、建书表单（实测字段与流程）

1. 字段：书本名称（15字上限，重名报 `-2006`）、签约模式（连载/半连载/完本，**锁定不可改**）、
   目标读者（男频/女频）、阅读标签（主分类必选1 + 主题/角色/情节各≤2）、
   内容标签（情节≤4/情感≤2/人设≤4/世界观≤1）、主角名×2（各5字）、作品简介（500字内）。
2. 流程坑：先点「知道了」关掉签约模式说明引导层，否则输入框全部 fill 超时；
   「创建新书」按钮是 JS 点击的 div（无 href），点完查新标签页与弹窗；
   提交后靠 `page.on('response')` 抓 `/api/author/book/create/v0/` 的返回码确认成败
   （界面可能静默停留表单页）。
3. 表单提交成功后书即存在；书籍信息页标注「书籍信息待审核，发布章节后统一送审」。

## 三、发布管线（单章）

1. 进入 DRAFT_URL，等编辑器（`.publish-maintain-volume` / `.publish-header-volume-name`）渲染（≥15s 容忍）。
2. 分卷弹窗可能驻留：有点「确定」就点确定关闭，否则 Esc。
3. 填 章节号（`input[inputmode=numeric]`）→ 标题（`placeholder=请输入标题`）→ 正文（ProseMirror
   用 keyboard.insertText 或专用灌稿器，回读断言 Unicode 一致性）。
4. 「下一步」→ 弹窗链：内容检测方式 → 错别字确认 → 发布设置弹窗（分卷/章节预览 + 是否使用AI + 确认提交）。
5. 提交后到章节管理验证：**目标章出现在「章节管理」标签（非草稿箱）且状态=已发布/审核中**。

### 草稿→发布最后一公里（调试路径）

草稿箱行的标题是**预览链接**（新标签 `preview/{BOOK}&{draftId}`）；行首第一个图标 = 编辑
（新标签 `publish/{draftId}/?enter_from=modifydraft`）。在草稿编辑器里走与单章发布相同的「下一步→弹窗链」。
已知问题：确认提交后章节可能仍留草稿箱——排查顺序：
1. 真人式点击（`click({delay:60})`）而非 JS dispatch，观察提交后 2s 内新弹窗；
2. 挂 response 监听抓提交 API 的 code/message；
3. 检查是否还有二段确认（错别字确认/定时发布选择）未处理。

## 四、分卷管理

- 弹窗内「新建分卷」→ 行内编辑态（`第N卷：[input] ✓ ✗`）→ 灌名（React 原生 setter）→
  点**绿色✓**（`i[class*=confirm]`）→ 列表出现 → 点「确定」落库。
- **Enter 会关闭弹窗并丢弃**；「取消」同样丢弃。
- 平台限制：「暂不支持创建多个无章节的分卷」→ 卷必须随章节增量建（灌满一卷，再建下一卷）。
- 新书默认卷名「第一卷：默认」。

## 五、验证与对账

- 章节管理列表字数 ≈ 去空白字符数；编辑器「正文字数」同口径；容差 ±30。
- workbench 卡片有缓存延迟（发布后长时间显示旧章节数），不可作为验证依据。
- 每次批量前后复核账号下其他书籍零变动（防错书写入）。

## 六、登录态

- 首次：真人扫码登录后 `context.storageState({path})` 保存。
- 续期：CDP 连上后 `ctx.addCookies(state.cookies)` + localStorage 注入；校验页面出现工作台元素。
