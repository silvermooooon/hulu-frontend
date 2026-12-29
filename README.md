# Hulu 企业个人 Agent 前端

第一阶段使用 React 19 和 TypeScript，Vite 仅用于本地开发和前端构建。项目不需要后端、数据库或 API 密钥。两个本地示例只在当前标签页的内存中保存会话。退出再登录会重置示例数据和草稿，保留主题和明暗模式。刷新恢复默认外观和示例。接入外部服务后，刷新或退出不会撤销已持久化的操作。

接入时先读 [前端交接指南](HANDOFF.md)。在自己的入口挂载 [HuluRoot](src/root.tsx)，传入会话工厂、功能配置和替换组件即可。默认入口保留全部演示能力。两个入口均使用英文界面，用户输入原样保留。旧录屏和部分对照图记录了更早的版本。

[性能实测与验证范围](PERFORMANCE.md) 记录默认演示、长对话、千人通讯录、搜索和长文档的前后对照，以及首次搜索和失焦保存的成本。

[交互动效设计与实测](MOTION.md) 记录调研依据、两套外观的节奏、长会话的绘制策略与性能对照。下载 [独立演示页](Motion-Review/Hulu-Motion.html) 后可直接在桌面浏览器中打开。

两段浏览器实录分别展示[聊天、分栏与团队协作](Motion-Review/Glass/After.mp4)和[审批、询问与浏览器接管](Motion-Review/Glass/Details.mp4)。[独立设计验收记录](Motion-Review/Glass/README.md)列出了录屏里的问题、修改依据和对应提交。

使用源码交接包时，请按锁文件恢复依赖。包内保留源码和文字说明，文中链接的对照截图、原始图片及第三方调研样例单独存放在完整项目中，运行时无需这些材料。

## 运行

在项目根目录执行。已有依赖时跳过第一行。

```sh
npm ci --cache .npm-cache
npm run dev
```

按终端显示的实际端口访问。`npm run build` 会先做 TypeScript 检查，再单独生成两个 HTML 入口及共享资源。运行 `npm run preview` 可预览 `dist/`，Ctrl+C 停止服务。

| 入口 | 用途 |
| --- | --- |
| [默认 Demo](http://127.0.0.1:5173/) | 主聊天、旁聊、Room、审批、目标、资源库和本地浏览器。会话一次加载，所选文件直接在浏览器内读取。 |
| [集成示例](http://127.0.0.1:5173/integration.html) | 独立登录、个人工作区、多任务追踪、历史分页和文件服务。查看[示例入口](src/example/main.tsx)和[本地服务](src/example/session.ts)。 |
| [失败与重试](http://127.0.0.1:5173/integration.html?retry=1) | 集成示例增加一条失败消息，每次登录后还会分别模拟一次历史加载、文件预览和上传失败。 |

## 体验集成示例

本地开发和构建预览使用 `/integration.html`。支持省略 HTML 后缀的公网部署可用 `/integration`，重试示例对应 `/integration?retry=1`。点击 `Open sample workspace` 进入个人工作区。这里已关闭旁聊和团队入口，以下操作都在浏览器内模拟。

1. **同一聊天追踪多项工作**。在 `Main chat` 输入 `Keep my draft`，先不发送。从 `Recent work` 打开 `Friday onboarding review`。对第一项点 `Pause`，等 `Request accepted.` 变成 `Change applied.` 后点 `Resume`。对第二项点 `Answer`，输入 `Use a 390 px viewport.` 并提交。第三项依次用 `Check again` 和 `Confirm result`。展开 `Activity` 检查结果。
   点 `Follow up in chat`，在 `Update your draft?` 中选 `Link draft`。输入框显示 `Linked to Friday onboarding review`，原正文保持 `Keep my draft`，等待自行发送。点标签旁的关闭按钮只移除关联。空草稿可直接关联，标签本身不能发送。
2. **从引用定位到页外原文**。主聊天先展示最新 10 条。点击 `Should we mark a pause as a failure?` 上方的引用，或在刚才的工作详情点 `View original message`。看到高亮原文后向上滚动加载更早的消息，阅读位置应保持稳定。向下滚动加载较新的消息，或用 `Jump to latest message` 回到末尾。也可在 `Search` 搜索 `Start with a baseline`，定位到没有时间标记的消息。
3. **同一条消息的两份附件**。在末尾附近打开 `Friday retest plan`，从 `More → Download` 下载只读原件。再打开 `Observer notes`，菜单中可用 `Save a copy` 将副本保存到 `Library`，原件禁止下载。
4. **带正文发送附件**。点 `Attach file` 选择两份本地 Markdown 文件，将正文改为 `Compare these notes.`。上传完成后发送，逐一打开附件。对其中一个用 `More → Delete` 并确认，检查另一个文件和正文仍在。
5. **撤回排队消息**。先复制 `Check the timing.`。等上一轮结束后发送 `Show an approval card`，立即粘贴并发送刚才复制的内容。审批卡约 3 秒后出现，先不处理，第二条会停在 `Queued`。在第二条的 `More options → Withdraw` 撤回，原文保留并显示 `Withdrawn`。处理审批后这条消息不会继续执行。
6. **主动退出**。点 `Settings → Sign out`，按钮短暂显示 `Signing out…`，随后回到登录页。重新进入时草稿和本地示例已重置。

用 `/integration.html?retry=1` 登录，可分别检查以下重试操作。

- 最后一条消息显示 `Document request failed`。点该条的 `More options → Retry`，原消息会显示 `Processing…`，完成后可在 `More options` 查看 `Reply complete`。若想检查禁用状态，先触发审批，再打开失败消息菜单，审批完成前 `Retry` 暂时禁用。
- 首次点击页外引用会显示 `Retry` 和 `Cancel`，重试可回到原文。用 `Jump to latest message` 回到末尾。
- 打开 `Friday retest plan` 后用 `Retry preview` 再加载。附加两份文件，其中一份会提示 `Upload failed`，点该文件的 `Retry` 或移除它，另一份与正文保留。

## 审批和询问卡片

下列操作使用默认 Demo。

1. 在 `Side chats` 打开 `Weekly report approval`。`Technical details` 可展开模拟操作的详情。等待审批时可以继续写草稿，发送和添加附件会暂停。点 `Decline` 或 `Approve` 查看回执，草稿保留。两种操作都不会发送邮件。
2. 打开 `Weekly report format`，选择格式。选项锁定后，答案以用户消息出现在聊天中，Agent 返回对应格式的报告。
3. 在 `My work → Pending` 的 `Approvals` 和 `Decisions` 分组也可处理审批和决策，结果同步到原聊天。点击顶部头像，再点盾牌图标 `Approvals` 查看个人 Agent 的审批记录。
4. 发送 `Show an approval card` 或 `Show a question card` 可重复演示。

[查看 Muse 桌面实测、Hulu 截图及交互差异](Card-Review/对照记录.md)

## 从聊天进入任务、文档和讨论

- 点击顶部头像，在 `Tasks and activity` 打开 `Practice browser takeover for onboarding review`。选择步骤查看执行细节，点 `View original message` 返回聊天。
- 在 `Tasks and activity` 的预定任务区点 `View all`，从 `Scheduled tasks` 选择任务。用 `Run on schedule` 暂停或启用，查看 `Run history`，或从 `Permissions` 进入设置。`Edit in chat` 只准备草稿。
- 在 `Library → Spaces` 的四张空间卡片中点 `Product engineering`，打开 `Interview guide`。点 `Use in side chat` 将 Markdown 副本放入新旁聊。编辑副本不改变原文。
- 在 `Feed` 点 `Quinn Lin` 的动态正文读全文。点 `View related discussion` 回到相关群聊，或点 `Discuss in a side chat` 准备旁聊草稿。
- 在 `Ideas → New idea` 填写标题，点 `Save` 保存。点列表中的星标可加入 `Saved`。打开点子后选 `Discuss in a side chat`，会先保存修改，再打开旁聊草稿。
- 在 `My work → Goals` 的 `Follow-ups` 分组打开 `Complete the first round of collaboration interviews`。勾选子目标或点 `Add subgoal`，再点 `Discuss`。草稿会带上目标说明和未完成的步骤。
- `Feed`、`Ideas` 和 `My work` 支持并排聊天。拖动分隔线调整比例，双击复位。`Search` 支持方向键和回车，可定位会话、消息和附件。

页面使用本地数据。预定任务不会定时执行，权限设置不会调用系统接口或连接真实账户。详见 [Muse 实测、复刻范围和截图](Deep-Review/对照记录.md)。

## 浏览器接管演示

1. 在 `Side chats → Browser handoff` 点击缩略图或 `Open preview`。窄屏先点左上角 `Chats`。桌面可拖动分隔线，双击复位。
2. 点 `Control browser`。出现 `You are in control` 后，可在本地页点击 `Learn more`，试用前进、后退和重新加载。
3. 用标签旁的加号打开 `Qimu Office · Find a meeting room`，尝试搜索 `Wireless display`、切换时段或选择会议室。地址栏也支持 `rooms.qimu.example`。
4. 点 `Done` 归还控制权，画面恢复只读。关闭再打开仍可看到已选标签和房间。通过关闭按钮或 Esc 退出手动接管也会归还控制权。
5. 发送 `Find a meeting room tomorrow`，打开 `Open browser` 查看模拟指针移动。可以提前接管，或用 `Stop task` 保留最后的只读画面。无人操作时任务约 15 秒后完成。

仅在本地模拟浏览器、标签和网页，没有读取个人 Chrome、安装插件、连接远程桌面或执行预订。见[本机 Muse 实测与交互对照](Browser-Review/对照记录.md)。

## 个人工作与团队协作

将鼠标移到聊天区顶部居中的 Agent 头像上，昵称下方会浮出横向菜单。左侧是 `Personal`，右侧是 `Team`。勾号标明当前模式，红点表示有未读 Room 消息。直接点击头像打开 Agent 侧栏。详见[工作模式设计记录](WORK-MODE.md)。

- 键盘聚焦头像后，按左右方向键展开并选择模式，用 Enter 确认。按 Esc 只关菜单。触屏设备点头像旁的下拉箭头展开菜单，点头像本身仍打开侧栏。
- 两种模式使用同一位 Personal Agent。协作中修改昵称后，切回个人工作也能看到新昵称。
- 个人模式显示主聊天和旁聊。协作模式显示 Room、成员与 Agent 数量。切换不会分享个人聊天，也不会替自己或他人添加 Agent。
- 点击另一个模式时，水波从点击位置扩散。波纹经过哪里，哪里的会话列表、消息、草稿、控件和背景就切换到新模式。个人模式沿用原来的蓝色玻璃与经典暖色气泡，协作模式用青绿色。两边均支持经典、Liquid Glass、明暗模式和减少动态效果。在 `Settings → General` 里可以分别调整两个模式的强调色。
- 鼠标点击模式后，菜单保持展开，移出后收起。右侧栏保持切换前的开关状态，打开时显示同一位 Agent。两边分别记住最近的会话，侧栏关闭时恢复该模式的分栏。草稿、引用及待发附件按会话保留。离开手动接管的浏览器时会释放控制权。切回后只恢复预览。
- 搜索、动态、点子、我的事项和资源库共用。打开定位结果时直接进入对应会话并更新模式，不额外播放整页水波。模式属于界面导航，实际权限仍由成员和房主身份决定。

## 协作演示

1. 悬停头像后点 `Team` 进入 `Product review`。头像、昵称和菜单保持原位。点聊天区右上角的房间名打开 `Room details`。聊天区较窄时，输入框上方显示 `To · Product review`，最窄时点右上角的成员头像打开详情。
2. 在 `Rooms` 旁点加号，输入房间名，目标可选。在 `Members` 勾选同事后，可在同一行的 `Agents` 列勾选其助手。自己的 Agent 加入时有短暂提示。普通发言和 @ 同事不会唤起助手。
3. 在 `Product review` 用 @ 菜单选两位 Agent，或发送 `@Quinn Lin's Hulu @Zoe Chen's Hulu What should we retest?`。可继续发言、单独停止一位的回复，或切换会话后看未读圆点。
4. 在 `Overview`、`Members` 和 `Files` 查看房间信息。房主可编辑、管理成员或归档，从 `Chat options → Archived` 恢复。切到 `Model evaluation` 可查看成员视角。
5. `My work` 初始有两项待办、两项审批和两项决策。从事项详情可回到原消息。消息的 `More options → Add to My work` 可创建待办。
6. 完成任务、审批或决策后，待处理数量相应变化。`Completed` 可恢复普通待办、查阅结论和备注。个人 Agent 的 `Approvals` 和 `Inbox` 各自独立。

房间、成员、回复和事项均使用本地样例。归档、审批和决策只改变本次演示，不发送通知，不变更真实文件权限。刷新恢复样例。参见[方案、调研与验收](Room-Review/设计决策.md)。

## 外观切换

默认展示浅色 Liquid Glass。左侧栏下方的月亮或太阳图标切换深浅色，半圆填充的圆形图标切换 `Classic` 与 `Liquid Glass`。窄屏下这两个按钮在底栏右端。也可在 `Settings → General` 分别选择 `Appearance` 和 `Color mode`。两个选项互相独立，共四种组合。切换保留当前会话、草稿、文件和 Agent 面板，刷新后恢复默认外观和样例。

按下按钮时，指尖附近会出现一处小凹痕。松开后，水波从点击位置扩散，先弯折经过的文字和边缘，随后带入新配色，余波在约 1.2 秒内平息。键盘触发时从按钮中心开始。再次点击另一项可以打断切换。在 `Settings → General` 再次点击已选中的 `Dark`、`Light`、`Classic` 或 `Liquid Glass`，可以保持外观不变，单独观察水波。普通聊天操作只触发局部反馈。

`Settings → General → Reduce motion` 可关闭日常过渡、心情弹动和换肤水波。选择在当前页面内有效，刷新后重置。系统要求减少动态效果或启用强制颜色时，开关自动开启并锁定。

[外观状态](src/glass/appearance.tsx)和[按钮](src/glass/controls.tsx)可独立于水波运行。[公共根组件](src/root.tsx)挂载可选的 `RippleLayer`。调整水波强度、波距和换色延迟，见[水面参数](src/glass/water.ts)及[交接指南](HANDOFF.md#外观和动效)。

推荐用新版 Chromium 浏览器查看完整折射。部分浏览器只能呈现反光和换色。系统开启 `Reduce motion`、强制颜色模式或浏览器不支持 View Transitions 时，直接切换外观。

在主聊天里向上滚动，让蓝色气泡经过输入栏。观察控件透出的颜色、边缘变化和前景文字的清晰度。打开 `Onboarding review notes` 后可同时查看编辑工具组和窄聊天。建议对比两种外观下的悬停操作、搜索框、Agent 分页和设置面板。

玻璃版参考了本机 macOS 27 浅色外观。桌面背景使用项目自绘的蓝色曲线，深色时切换为深蓝底色。Chromium 在输入栏、顶部 Agent 入口、侧栏搜索和文件工具组上启用实时背景位移，其他浏览器使用 CSS 模糊、透色、细边和投影。气泡分组与文字排版保持一致，玻璃版用蓝色突出用户消息。提供减少动态效果、降低透明度和增强对比度的媒体查询。系统级光照和任意背景亮度自适应仍有差距。

项目内 [Apple Liquid Glass Skill](.agents/skills/apple-liquid-glass/SKILL.md) 包含[官方设计来源](.agents/skills/apple-liquid-glass/references/apple.md)及[本机对照、开源项目和运行方法](.agents/skills/apple-liquid-glass/references/research.md)。获批的三个开源项目保存在本机 `.glass-lab/`，不参与 Hulu 构建。没有为主题新增 npm 依赖。

## 聊天与附件

1. 主聊天上滚可查看标题、列表、引用和代码块。悬停助手气泡在右侧选反应，点击徽标可撤销。用户气泡的操作在左侧。
2. 点 `Reply`，输入 `Like this message` 并发送。点击引用可回到原消息。新旁聊可以用 `Send a test file` 或 `Show Markdown` 触发示例。
3. 在回复结束前再次输入消息，`Send` 和 `Stop generating` 可以同时出现。继续发送两条，看 `Queued` 依次进入 `Processing…`。停止当前回复后，排队的下一条继续执行。`More options` 可查看该条消息的状态。
4. 输入框左侧加号可选择多个本地文件，和正文一起发送。在 `Main chat` 中打开 `Onboarding review notes` 试用编辑工具、分栏和源码切换。点标有 `RTF` 的 `Review excerpts` 卡片查看 `Raw text`，也可用 `Download original file` 下载原文件。
5. 点击顶部头像打开 Agent 侧栏。点击侧栏头像或铅笔切换演示状态。下方四个图标从左到右为 `Tasks and activity`、`Approvals`、`Identity`、`Inbox`。
6. 用 ⌘/Ctrl + K 打开 `Search`。在 `Settings → General` 按 `Send` 和 `New line` 两列选择一组快捷键。点设置分类下方的 `Sign out` 退出。

## 模块

| 目录 | 职责 |
| --- | --- |
| [src/root.tsx](src/root.tsx) 和 [src/example](src/example) | 可复用入口、能力配置、组件扩展与独立集成示例。 |
| [src/data](src/data) | 会话接口、数据订阅、登录生命周期、首次加载和操作失败提示。 |
| [src/demo](src/demo) | 七个服务的内存实现、模拟数据与定时回复。可从 [会话工厂](src/demo/index.ts)、[聊天示例](src/demo/messages.ts) 和 [卡片模板](src/demo/requests.ts) 开始。 |
| [src/chat](src/chat) | 会话模型、消息操作、历史分页、跨页定位、输入草稿与上传。 |
| [src/requests](src/requests) | 个人聊天审批卡、单选询问卡和回答类型。 |
| [src/browser](src/browser) | 浏览器会话与控制动作。缩略图和分栏共用本地画布，标签历史和表单只保存在画布内。 |
| [src/rooms](src/rooms) | 群成员和助手身份、建房、提及匹配、房间详情与成员管理。 |
| [src/work](src/work) | 个人待办、审批、决策、原消息关联、处理记录、目标、子目标和可选的多任务追踪组件。 |
| [src/library](src/library) | 资源库、空间与文档、聊天附件索引、筛选排序和多选管理。 |
| [src/files](src/files) | 文件模型、可选的文件服务、权限、预览、分栏编辑和 Markdown 解析。 |
| [src/agent](src/agent) | 机器人 SVG 与动效、Agent 侧栏、活动步骤和预定任务。选型见 [头像调研](Agent%20头像调研.md)。 |
| [src/workspace](src/workspace) | 导航和旁聊列表、搜索、动态、点子、工作区页面、设置与登录。 |
| [src/motion](src/motion) | 动效参数、选中指示器、动态效果偏好。气泡和心情反馈在 [聊天模块](src/chat/motion.ts) 中独立管理。 |
| [src/glass](src/glass) | 外观状态和切换入口、几何位移图、玻璃材质和按模块隔离的样式。原有模块的样式文件保留为经典版。 |
| [src/app.tsx](src/app.tsx) 和 [src/ui.tsx](src/ui.tsx) | 顶层布局和模块连接，通用图标、浮层和对话框。 |

## 与 Muse 的对照和边界

对照了项目中的[体验记录](前端原始参考/Muse%20体验观察.md)、[主聊天](前端原始参考/01-主对话.png)、[Agent 面板](前端原始参考/02-对话与Agent面板.png)、[文件展开](前端原始参考/03-文件展开.png)及本机 Muse 窗口。参考图为 2 倍像素截图，部分边缘经过裁剪。桌面版按完整窗口布局，图标栏宽 78px、旁聊列表宽 240px、输入框最大宽度 768px、Agent 栏宽 360px。分栏默认将可用区域的约 30% 留给聊天。小屏收起列表或使用单独的文件视图。

- 通过实际点击检查了主旁聊切换、心情、引用和点赞、停止生成、附件增删与发送、文件编辑和源码、四分页、搜索及演示登录。没有执行真实分享、联网任务或外发操作。
- 头像使用原创机器人，省略了邀请、通话、互联及创建空间快捷入口。系统窗口按钮和参考截图中悬浮的外部状态控件也未加入。
- 浏览器字体、表情、抗锯齿和缩放会影响字宽、折行和阴影。没有截图覆盖或逐像素保证。次级页面的内容和布局按观察记录设计。
- 用户文件只在浏览器内读取。Markdown 支持常用语法及基础富文本编辑，复杂嵌套、特殊语法和格式往返可能丢失细节。RTF 仅查看原文，图片可预览，其他未支持的二进制文件只显示文件信息和下载入口。PDF 通过浏览器打印面板另存。
- 搜索覆盖当前可见会话的已加载消息及服务提供的历史摘要。集成示例每条页外摘要最多保留正文开头的 90 个字符。共享页面只提供预览和复制。语音演示不调用麦克风。Agent 状态、回复、登录和任务均为模拟，收件箱仅为空态。
