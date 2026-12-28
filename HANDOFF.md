# Hulu · 前端耦合审阅与接口接入

**交接结论**　当前可以按模块逐步替换本地数据。目标、点子等独立功能可以先接。聊天、Room、审批和我的事项共享消息来源，应一起确认标识和事件语义。第一阶段只运行浏览器内存演示，尚未验证任何真实业务接口。

## 从哪里开始

1. [src/main.tsx](src/main.tsx) 在登录后把 `openDemo` 传给 `SessionProvider`。改这里可以切换整套实现。外观在登录生命周期外，草稿、会话、浏览器标签在生命周期内。
2. [src/data/client.ts](src/data/client.ts) 定义 `OpenSession` 和 `HuluClient`。每次登录创建一个实例。目录 `directory` 描述当前用户、人员和各自的 Agent，其余七个字段是可订阅服务。
3. [src/demo/index.ts](src/demo/index.ts) 示范如何组装这些服务。新适配器在入口一次性校验并转换外部响应，页面只读前端模型。接口中的中文分类、显示时间、颜色和图标均可在这里映射。
4. [src/data/source.ts](src/data/source.ts) 提供最小内存实现。`getSnapshot()` 在内容未变时返回同一引用，更新时换新引用并通知订阅者。`subscribe` 返回取消订阅的函数。[界面](src/data/session.ts) 通过 `useSyncExternalStore` 读取。已有状态库只要满足相同约定即可。
5. [src/data/provider.tsx](src/data/provider.tsx) 管理首次加载、重试与操作失败提示。`open(signal)` 在首批可用数据就绪后 resolve。登录结束、卸载和重试会中止旧实例的信号。适配器将信号传给请求，并用它关闭该实例的订阅和后台任务。

## 接口分工

| 字段与类型 | 负责的数据和操作 | 需要一起确认的关系 |
| --- | --- | --- |
| [chat](src/chat/model.ts) | 主聊天、旁聊和 Room。创建、选择、改名、成员管理、归档、发送、停止、反应、删除、卡片作答、文件编辑与浏览器控制 | [成员目录](src/rooms/model.ts)、[消息卡片](src/requests/model.ts)、[文件](src/files/model.ts) 和 [浏览器会话](src/browser/session.ts) |
| [work](src/work/model.ts) | 独立待办、审批和决策。`add` 与 `resolve` | [useWork](src/work/useWork.ts) 合并聊天卡片，按来源回写。已有聊天卡片无需重复放进 `work` |
| [goals](src/work/model.ts) | 目标和子目标的 `create / update / remove` | `parent` 引用父目标。讨论只新建旁聊草稿 |
| [agent](src/agent/model.ts) | 资料、历史活动、批准记录、预定任务。`change / schedule` | [历史分组](src/agent/history.ts) 将卡片按消息日期合并进活动与批准记录。服务只提供额外历史。任务权限与 `settings.taskRules` 共用任务 ID |
| [library](src/library/model.ts) | 空间和文档。`recent / pin / create / remove` | 资源使用原 ID，聊天附件使用 `{threadId, messageId}`。附件由已加载的会话派生，不参与资源删除 |
| [workspace](src/workspace/model.ts) | 动态、推荐文件、点子和 `saveIdea` | 动态回到聊天时用会话和消息标识。点子讨论准备草稿，用户决定是否发送 |
| [settings](src/workspace/model.ts) | 发送键、外观预览、权限偏好和 `change` | `taskRules` 按任务 ID 区分。设置页的权限切换仍是界面演示 |

## 先替换目标模块

下面是可放在 `src/openWithGoals.ts` 的最小接入示例。示例假设由接手团队提供一个已经完成字段转换的目标客户端。它在写入后返回最新列表。若实际接口只返回增量，在客户端合并该增量即可。示例没有指定任何 URL、服务端字段或通信协议。

```ts
import type { OpenSession } from './data/client'
import { createSource } from './data/source'
import { openDemo } from './demo'
import type { Goal, GoalService } from './work/model'

type GoalsApi = {
  list(): Promise<Goal[]>
  create(input: Omit<Goal, 'id'>): Promise<Goal[]>
  update(id: string, patch: Partial<Pick<Goal, 'title' | 'done'>>): Promise<Goal[]>
  remove(id: string): Promise<Goal[]>
}

export function withGoals(connect: (signal: AbortSignal) => GoalsApi): OpenSession {
  return async signal => {
    const api = connect(signal)
    const state = createSource(await api.list())
    const goals: GoalService = {
      getSnapshot: state.getSnapshot,
      subscribe: state.subscribe,
      async create(input) { state.set(await api.create(input)) },
      async update(id, patch) { state.set(await api.update(id, patch)) },
      async remove(id) { state.set(await api.remove(id)) },
    }
    return { ...await openDemo(signal), goals }
  }
}
```

在 `main.tsx` 模块作用域用 `const open = withGoals(connect)` 创建稳定入口，再将 `open={open}` 传入现有的 `SessionProvider`。`connect` 由适配团队实现。目标页和其他六个服务保持原样。全部接入后直接组装 `HuluClient`，可去掉 `openDemo` 的导入。

**涉及人员或聊天时要一起组装。** 模拟聊天创建时已接收成员目录和读取 Agent 名称的函数。只覆盖返回对象里的 `agent` 或 `directory`，原模拟聊天仍会使用原来的关联。应在会话工厂中把新目录、资料读取函数和聊天服务一起传入，并核对动态、活动和工作项的来源 ID。

## 联调要遵守的界面约定

### 会话和消息

- 适配器发布不可变快照。只改一条消息时，替换消息、所在会话和外层会话数组，其余对象保持原引用。原地修改可能导致消息行、事项卡片和搜索预览显示旧内容。每次都重建全部对象会降低复用收益。主聊天、Room 与旁聊使用同一规则。
- 成员目录按对象建立人员与 Agent 索引，换目录时请传新对象。当前用户的 Agent 名称单独取自资料，可以直接改名。分栏拖动由 [SplitHandle](src/ui.tsx) 处理，紧跟需要调整宽度的面板放置，松手时同步共享宽度。

- 首次快照里 `mainId` 和 `selected` 都指向现有会话，主聊天不可归档。`select` 同步修改当前选择。创建会话先发布包含新会话的快照，再返回 ID。切换聊天、搜索定位和从文档发起讨论都依赖这一顺序。
- 标识视为不透明字符串。目录里 `selfId` 对应人员 ID，`agentId` 独立。Room 成员以人员 ID 关联，`agent` 表示是否带上该人的助手。历史发送者离开 Room 后，目录仍需要提供可显示的身份。当前一个人对应一个 Agent。
- `send(threadId, draft)` 在消息被接受时完成。之后的思考、执行、内容增量和完成状态通过新快照推送。切到另一会话后原会话仍可更新。个人聊天用 `stop(threadId)`，Room 用 `stop(threadId, replyId)`。`pending.id` 是待生成回复的标识，`requestId` 指向发起消息。
- [草稿](src/chat/conversations.ts) 属于本次登录，按会话独立保存。发送失败保留草稿，成功只清除本次提交的版本。输入期间不向聊天服务写入。登录退出会清空草稿。
- 所有异步写入失败应 reject。`run` 只在成功后执行成功回调，失败时提示“操作未完成”。建房、发送和处理审批等表单保留输入。文件编辑在失焦时提交，手动接管关闭时发出归还指令。这两种关闭操作不会等待网络回执，正式接入要确定失败后的恢复和重试体验。

### 事项、审批和决策

- 消息卡片有独立的 `message.id` 和 `card.id`，卡片 ID 在卡片集合内唯一。`chat.answer` 分别接收会话 ID、消息 ID、卡片 ID、答案和可选备注。`work.resolve` 处理普通事项。工作项和卡片允许使用相同 ID，界面的 `work:`、`card:` 前缀只用于区分来源。
- 审批提交 `{kind:'allow'}` 或 `{kind:'deny'}`，单选提交 `{kind:'choice', choiceId}`。选项显示文字可以更换。完成待办用 `{kind:'complete'}`，恢复待办时结果为 `undefined`。这些是前端命令，适配器负责映射成服务端操作。
- 同一条消息在界面中关联一项事务。卡片内容、结果和备注更新在原消息上。输入框、我的事项、批准记录和活动列表共用它。`approval.provider`、`action`、`description` 和 `details` 按数据展示，邮件模板在 [模拟层](src/demo/requests.ts)。
- [审批模型](src/requests/model.ts) 的 `approval.simulated` 标明模拟操作。`details[].preview` 决定哪些字段直接出现在聊天卡上，其他字段放在可展开的详情里。事项详情仅在模拟审批且有预览字段时复用该预览，其他情况显示 `card.request`。可选的 `approval.receipts` 可提供 `allow`、`deny` 两种成功文案，未提供时事项页沿用通用结果。可用 `approval.detailsLabel` 命名展开区，例如「技术详情」。没有传入时显示「更多详情」。这些标记和配置都可省略。服务端仍须独立校验授权并执行操作。真实聊天回执由消息快照推送。
- [事项详情](src/work/work.tsx) 在提交期间保留当前表单，服务先推来结果也不会闪出另一个窗口。成功时仅关闭此次操作的详情，失败时恢复编辑并保留备注与勾选。列表勾选和聊天答复的回执不会关闭稍后打开的其他事项。适配器无需等待界面退场。
- [预定任务](src/agent/model.ts)的 `ScheduledTask.simulated` 和[独立事项](src/work/model.ts)的 `WorkEntry.simulated` 仅供本地示例使用。真实记录省略即可。前者决定是否展示模拟运行说明，列表清空后只允许恢复已移除的模拟任务。后者控制分享范围下的演示说明，不改变权限。
- 待处理数、全局搜索、聊天附件和卡片历史当前只覆盖已加载的数据。如果服务按页返回，需要确认全量计数、跨页定位、搜索和去重采用哪一个数据源，避免把一页内容当成全部。

### 浏览器与文件

- [浏览器快照](src/browser/session.ts) 需要 `id / title / url / phase`。可选的 `returned` 用于区分刚归还控制权和一般完成，只有 `phase === 'done'` 才显示交还状态。不提供时沿用原来的完成状态。原始任务标题和网址不随切换标签而被改写。
- 同一次登录内，每个独立浏览器会话的 `session.id` 必须唯一。它用于共享标签页和表单，与只在聊天内唯一的消息 ID 分开。`controlBrowser(threadId, sessionId, action)` 接收 `take / release / stop`。标签、页面历史和会议室表单只在[本地画布](src/browser/surface.tsx)内共享，退出重置。真实预览、输入转发、控制权确认和断开恢复需要单独提供画面与控制协议。当前不会访问演示网址或控制本机浏览器。
- 接入 `controlBrowser` 时，请先发布确认后的会话快照，再让 Promise 成功返回。失败时 reject 并保留最后确认的状态。[控制请求](src/browser/useBrowserControl.ts)按会话和动作复用。交还途中关闭、再打开面板，界面会等原请求结束后恢复操作。[面板](src/browser/panel.tsx)打开时的 340 毫秒和接管、交还前的 460 毫秒仅用于本地演示，接真实服务时可去掉。停止操作立即发出。
- 关闭面板只在已确认手动控制时发出交还。如果已向远端发送接管请求，在确认前关闭面板，仍可能稍后获得控制权。接真实浏览器时要约定取消接管或自动交还的方式。
- [文件模型](src/files/model.ts) 支持本地 `File`、文本和可选文件标识。资源库带入旁聊的是副本。下载和编辑使用浏览器本地内容。接入时需明确上传后返回的标识、预览与下载方式、保存版本和权限。日期排序使用数值，示例数据的排序值仅用于演示。
- 页面权限、成员身份限制和登录均为演示。生产接入还要确认真实认证、操作授权、错误类型以及重复提交的处理方式。启用真实写入前，请同步核对[聊天](src/app.tsx)、[资源库](src/library/library.tsx)和[目标](src/work/goals.tsx)里的删除提示，以及[设置](src/workspace/preferences.tsx)里的演示声明，确保提示与实际影响和可恢复范围相符。

### 外观和动效

外观和明暗在登录会话外管理，退出登录后保留，刷新后重置。个人强调色使用 `settings.color`，团队使用可选的 `settings.teamColor`，缺省时采用青绿色。接入用户偏好时，先确定这两类状态各自的保存周期。重按已选项只播放水波，持久化应由值的变化触发。切换回调同步提交界面选择，网络请求可在选择更新后单独处理。

| 要改什么 | 从哪里改 |
| --- | --- |
| 默认外观、明暗和颜色 | [appearance.tsx](src/glass/appearance.tsx) 管理 `theme` 和 `mode`，同步根节点属性与浏览器主题色。[colors.css](src/glass/colors.css) 管理明暗变量和强调色。 |
| 入口、图标、文案 | [controls.tsx](src/glass/controls.tsx) 定义侧栏开关和设置选项。两处共用 [TransitionButton](src/glass/transitionButton.tsx)，它处理触点、键盘中心和无动效时的直接提交。 |
| 工作模式 | [workMode.tsx](src/workspace/workMode.tsx) 记住各模式最近的会话、分栏与面板种类。当前会话有 `room` 就进入团队协作。搜索与事项共用完整数据。模式按钮复用换肤的 `TransitionButton`。[workPalette.css](src/glass/workPalette.css) 只覆盖团队配色。 |
| 头像与工作模式菜单 | [workHeader.tsx](src/workspace/workHeader.tsx) 负责居中的头像、二级菜单和独立的 Room 入口。它与消息视图并列，切换当前对话时不跟随消息列表重建。个人资料来自当前会话服务的 `agent.profile`，参与状态由 `directory.selfId` 对应的 `room.members[].agent` 决定。切换时不修改成员。Agent 面板与 Room 详情共用一处侧栏，选择由 App 管理。 |
| 日常交互 | [motion](src/motion) 集中控制面板、弹窗、选中标记和时长。[聊天动效](src/chat/motion.ts) 依据消息快照、生成状态和当前视图尺寸决定如何呈现，无需给服务端协议或模拟数据添加播放标记。参数和测量见 [MOTION.md](MOTION.md)。 |
| 回复高度 | 生成提示卸载时，UI 只在本次视图更新保留其占位高度。停止生成和消息分步到达都可正常处理。若同一次更新移除三点并追加一条 Agent 气泡（含询问卡），聊天贴底时会按高度差展开。独立的时间分隔行直接出现。无需合并服务事件来触发动效。 |
| 桌面分栏 | [SlidingPane](src/motion/pane.tsx) 只处理布局位置。文件、浏览器分栏以会话 ID 隔离组件状态。服务端的消息 ID 只需在该会话内唯一，预览和保存时同时携带会话 ID。 |
| 聊天留白与菜单 | [conversation.css](src/glass/conversation.css) 使用聊天区实测的 `--dock-height`。审批描述、草稿和引用只影响布局。[Popover](src/ui.tsx) 通过可选的 `bottomBoundary` 避让输入区。接口无需提供屏幕坐标或控件尺寸。 |
| 减少动态效果 | [preference.ts](src/motion/preference.ts) 提供系统偏好及原生动画判断。手动选择由外观层持有，系统偏好优先。保存偏好时只保存用户的手动选择。 |
| 调整或关闭水波 | [main.tsx](src/main.tsx) 单独挂载 `RippleLayer`。移除其包裹和导入，保留 `Appearance` 即可关闭。更换动效时，新的 `TransitionContext` 实现接收视口坐标、提交回调和 `replaceContent` 标记。只有工作模式切换传入真值，表示要同时更换整组前景内容。每次选择调用一次回调，无需读取会话或等待 API。 |
| 持续时间、连续点击、减少动态效果 | [ripple.tsx](src/glass/ripple.tsx) 处理快照、打断和清理。`duration` 的单位是毫秒，`settleAt` 是恢复玻璃的进度，`replaceAt` 指定工作模式中统一更换前景的进度。[ripple.css](src/glass/ripple.css) 只负责过渡层和按压效果。 |
| 水波强度、波距、换色时机 | [water.ts](src/glass/water.ts) 的 `wave` 集中定义折射深度、按压深度、波距与颜色延迟。给 `createLake` 相同的触点、视口和相位，再用 `draw(0…1)` 可重复得到同一帧。三组像素缓冲区会复用，保留历史帧时需复制。 |
| Canvas、SVG 和玻璃性能 | [waterCanvas.ts](src/glass/waterCanvas.ts) 将三层像素写入折射贴图、换色遮罩与反光画布。页面和原生设置弹窗共享一次折射。[theme.css](src/glass/theme.css) 在新画面变化时用 `--glass-backdrop` 暂停参与切换的玻璃滤镜，其他控件保持原样。 |

手动回归时，在「设置 → 通用」再点一次已选明暗选项，观察色点与弹窗边框的变形和复位。再打开聊天中的 Markdown 文件，输入一条草稿，交替点击明暗和外观，检查最后的选中项、分栏与草稿。窄屏从底栏重复检查。

## 审阅与验证结果

后续优化的对照数据及局限见[性能实测](PERFORMANCE.md)。所有计时和压力数据均在独立副本内运行，常规应用入口保持不变。

| 审阅项 | 发现与调整 |
| --- | --- |
| 模块依赖 | 检查 src 下 TypeScript 与 TSX 的本地静态导入，包含类型导入。未发现循环依赖或 `.ts` 反向导入 `.tsx`。外观和通用动效目录不导入业务、会话或模拟数据模块 |
| 动效隔离 | 在临时副本中移走水波层、过渡样式、Canvas 适配和水面计算四个文件，只调整入口。两份生产构建均通过。侧栏和设置切换四种组合的结果一致，紫色偏好、未发送草稿与 Markdown 分栏均保留 |
| 水波对照 | 早期性能重构验证了 1,095 帧位移、遮罩和反光图片一致。后续为减少文字叠印，主动收窄了换色遮罩并调整高光。原有的 `data-transition-trigger` 控件仍可响应过渡中被根节点截获的点击。附件预览需带 `data-transition-replay="revealed"`。切换外观或明暗时，点击位置须已完全显现。切换工作模式时，前景须已整体更新。发送、删除和审批不接受此类补发 |
| 会话隔离 | 找到身份、预定任务、资源库、目标、设置五处模块级可变会话数据。已改为登录实例或组件持有。模拟层以外只有 `main.tsx` 直接导入 `src/demo` |
| 替换数据源 | 临时用另一组数据运行原页面，主聊天在第二位，替换人员和助手 ID、日历审批、选项代码及多个预定任务。检查了首次加载失败后重试、建房与发消息失败后输入保留、审批失败后再次提交、不同来源同 ID 的事项分别打开。检查入口已移除 |
| 交互验证 | 在页面上走过 Room 双助手提及、单独停止、未读切换、批准记录回写聊天、询问及待办、目标讨论、文档转旁聊、附件置顶、浏览器接管与重开、退出重登。另用两个独立实例验证订阅取消、历史分组、附件引用和后台回复终止 |
| 构建与范围 | 使用已有 TypeScript 和 Vite，执行 `npm run build`、未使用声明检查和 `git diff --check`。从本文提取目标适配示例并执行类型检查，验证了新增、更新失败与重试、删除和聊天隔离。未新增依赖、常驻测试框架、业务请求或真实任务 |

以上结果覆盖本地交互和数据替换。权限行为、流式更新频率、大规模数据、并发编辑与真实网络故障仍需在有后端环境时联调。
