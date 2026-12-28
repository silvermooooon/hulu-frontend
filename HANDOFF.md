# Hulu · 前端交接与接入指南

Hulu 提供可嵌入的 React 应用。接手团队在自己的入口组装会话、功能配置、登录和业务组件。默认 Demo 与集成示例都只使用本地数据。产品侧的认证、数据转换、操作授权、传输协议和部署由接入工程管理。

## 从哪里开始

| 稳定的接入边界 | 使用方式 |
| --- | --- |
| [src/root.tsx](src/root.tsx) | 从这里导入 `HuluRoot`、`HuluRootProps`、`OpenSession`、`HuluClient`、`UIFeatures`、`HuluExtensions`、`HuluExtensionProps` 和公开 hooks。 |
| [src/data/client.ts](src/data/client.ts) 与下表的各服务模型 | 实现会话工厂和模块服务。成员目录与七个基础服务为必填，`files` 可选。关闭功能仅改变界面，服务仍须满足类型约定。 |
| [src/data/source.ts](src/data/source.ts) | 实现 `Source<T>`，或使用 `createSource` 维护内存快照。 |
| [src/features.tsx](src/features.tsx) 与 [src/extensions.ts](src/extensions.ts) | 提供开关和替换组件。自定义组件可用 `useFeatures()` 读取能力、`useSession()` 取得会话、`useSnapshot(source)` 订阅数据。 |

接入工程保持自己的入口和适配器，更新时保留上游源文件。`src/main.tsx`、`src/demo`、`src/example` 是启动和使用示例。`App` 的局部状态、内部组件、DOM 选择器、CSS 类名、演示 ID 及定时器不属于接入契约。新增能力优先使用可选字段和默认实现，保留现有调用方的行为。

### 最小非默认入口

复制以下代码到与 [src/example/main.tsx](src/example/main.tsx) 同级的自有 TSX 入口，在 HTML 中提供 `<div id="root"></div>` 并引用该入口。已有的 [integration.html](integration.html) 可直接运行，包含更完整的追踪示例。两种接法都不需要改 [默认入口](src/main.tsx)。

```tsx
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HuluRoot, type HuluExtensions } from '../root'
import { openDemo } from '../demo'

function Login({login}:{login:()=>void}) {
  return <button onClick={login}>Open sample workspace</button>
}

const extensions: HuluExtensions = {
  recentWork({followUp}) {
    const review = {id:'review', label:'Onboarding review', kind:'work'}
    return <button onClick={()=>followUp('', review)}>
      Follow up on {review.label}
    </button>
  },
}

function Workspace() {
  const [loggedIn, setLoggedIn] = useState(false)
  return <HuluRoot open={openDemo} Login={Login}
    loggedIn={loggedIn} onLoggedInChange={setLoggedIn}
    onLogout={()=>new Promise<void>(resolve=>setTimeout(resolve,450))}
    features={{rooms:false, sideChats:false}} extensions={extensions}/>
}

createRoot(document.getElementById('root')!).render(<Workspace/>)
```

`open` 是唯一必填参数。上例由父组件管理登录状态，`onLogout` 只模拟等待。自定义 `Login` 在会话外，完成登录后调用 `login()`，不能调用 `useSession()`。

- **受控登录**。传入 `loggedIn` 和 `onLoggedInChange(next)`。登录请求传 `true`，主动退出成功后传 `false`。父组件回传新值才会切换界面。外部登录过期时直接将 `loggedIn` 设为 `false`。
- **兼容原入口**。省略 `loggedIn` 时由 Hulu 管理状态，`initiallyLoggedIn` 默认为 `true`，只决定首次挂载是否打开工作区。仍可选用 `onLoggedInChange` 接收通知。

### 会话生命周期

[SessionProvider](src/data/provider.tsx) 每次登录执行 `open(signal)`。工厂在首次快照就绪后返回新的 `HuluClient`。加载失败时，点击 `Retry` 会用新的取消信号重新调用工厂。

| 操作 | 会话行为 |
| --- | --- |
| 同一账号重新渲染、更新 `features` | 保持 `open` 的函数引用稳定，可用模块级函数或 `useCallback`。单独更改开关不会重启会话。示例使用模块级工厂，父组件重新渲染时复用同一个函数。 |
| 切换账号 | 传入新的 `open` 函数或重新挂载 `HuluRoot`。更换工厂会卸载旧工作区并清空草稿，再加载新会话。仅修改同一函数读取的账号变量不会触发重载。 |
| `Sign out` | 仅用户主动退出时调用可选的 `onLogout(): void \| Promise<void>`。等待期间显示 `Signing out…`。成功后请求切换到未登录状态。抛错或 Promise 拒绝时显示 `Action not completed`，保留工作区和草稿，可再次退出。 |

切到未登录状态会卸载工作区，清空本次草稿和本地浏览器状态，保留当前主题和明暗模式。重试加载、切换工厂、卸载或外部登录过期都不会调用 `onLogout`。这些操作和主动退出后的会话清理都会中止旧的 `AbortSignal`。适配器应据此取消订阅、请求和定时器。需要用户主动注销外部账号时，在 `onLogout` 中处理。刷新页面或退出 Hulu 不会撤销已持久化的操作。

在外部数据入口校验并转换响应。业务 ID、显示时间和 UI 枚举的转换集中在适配器。`getSnapshot()` 在内容未变时返回同一引用。更新时创建新快照并通知订阅者。`subscribe` 返回取消订阅函数。现有状态库满足这个约定即可对接 [useSyncExternalStore](src/data/session.ts)。

### 18 项功能配置

`features` 接收 `Partial<UIFeatures>`，未指定的项默认开启。按配置渲染导航、菜单、快捷操作和各页面关联入口。传入新的配置对象可更新界面。已有数据仍由接入方管理，隐藏操作不能替代服务端授权。

| 开关 | 关闭后的行为 |
| --- | --- |
| `rooms`、`sideChats` | 分别控制团队工作区和旁聊。不可用的选中会话回到主聊天。关闭旁聊也会移除新建、讨论及并排聊天入口。 |
| `feed`、`ideas`、`goals`、`library` | 控制对应页面或标签。关闭 `goals` 只移除 `Goals`，保留 `My work` 的待办、审批和决策。 |
| `search` | 同时移除侧栏搜索、⌘/Ctrl + K 及资源库的搜索筛选。 |
| `browser`、`schedules` | 控制浏览器交互和预定任务。已有关联的浏览器消息保留文字或标题。 |
| `messageDelete`、`messageReaction`、`messageQuote`、`messageShare`、`messageAddToWork` | 分别控制消息删除、反应、回复、分享及添加待办。已有反应可只读显示，现有工作项仍可打开。 |
| `voiceInput`、`agentProfileEdit` | 控制语音入口、Agent 资料与演示状态的修改。 |
| `simulatedPermissions`、`connectors` | 控制模拟权限和应用连接。浏览器设置同时要求启用 `browser` 和 `simulatedPermissions`。 |

### 业务组件扩展

`extensions` 是可选对象。以 `HuluExtensionProps['workDetail']` 等公开类型声明组件参数。没有覆盖的组件走原有实现。替换业务内容时，页面导航、分栏、主题和过渡仍由公共外壳负责。自定义内容中新增的操作也应读取能力配置。

| 键 | 宿主提供的行为 |
| --- | --- |
| `workPage` | 接管 `My work`。`children` 是默认页面，`goals` 随能力配置提供。 |
| `workDetail` | 替换详情弹窗内部。可只处理特定类型，其余返回 `children`，保留原审批和决策。 |
| `recentWork` | 关闭旁聊后显示在个人主聊天下方。`work.open(item.key)` 打开详情。`visit` 定位会话。它与 `workDetail` 都能用 `followUp(text, context?)` 准备主聊天草稿。 |
| `libraryPage`、`fileViewer` | 分别替换资源库页面和分栏文件预览器。预览器使用传入的关闭和展开回调。 |
| `agentPanel` | 替换个人 Agent 侧栏。Room 详情仍独立显示。 |
| `browserPanel` | 替换整个浏览器分栏。仅提供面板时，卡片以目标标识占位，避免误用本地模拟画面。 |
| `browserSurface` | 保留默认浏览器外壳，按 `mode` 提供 `thumbnail` 与 `panel` 两种画面。只在面板 `enabled` 为真时转发输入。两个浏览器扩展同时提供时，缩略图仍来自 `browserSurface`，分栏使用 `browserPanel`。 |

## 接口分工

| 字段与类型 | 负责的数据和操作 | 需要一起确认的关系 |
| --- | --- | --- |
| [chat](src/chat/model.ts) | 主聊天、旁聊和 Room。创建、选择、改名、成员管理、归档、发送、停止、反应、删除、卡片作答、文件编辑与浏览器控制 | [成员目录](src/rooms/model.ts)、[消息卡片](src/requests/model.ts)、[文件](src/files/model.ts) 和 [浏览器会话](src/browser/session.ts) |
| [work](src/work/model.ts) | 独立待办、审批和决策。`add`、`resolve` 和可选的 `control` | [useWork](src/work/useWork.ts) 合并聊天卡片，按来源回写。已有聊天卡片无需重复放进 `work` |
| [goals](src/work/model.ts) | 目标和子目标的 `create / update / remove` | `parent` 引用父目标。讨论只新建旁聊草稿 |
| [agent](src/agent/model.ts) | 资料、历史活动、批准记录、预定任务。`change / schedule` | [历史分组](src/agent/history.ts) 将卡片按消息日期合并进活动与批准记录。服务只提供额外历史。任务权限与 `settings.taskRules` 共用任务 ID |
| [library](src/library/model.ts) | 空间和文档。`recent / pin / create / remove` | 资源使用原 ID，聊天附件使用 `AttachmentRef`。附件从会话与历史索引派生，删除附件走聊天服务 |
| [files](src/files/model.ts)（可选） | 按需预览、下载原件、保存副本和上传。每个方法均可单独提供 | 提供文件内容和传输操作，无需实现快照订阅。消息附件仍随 `chat` 快照更新 |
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

在接入工程的入口模块创建 `const open = withGoals(connect)`，再挂载 `<HuluRoot open={open}/>`。`connect` 由适配团队实现。目标页和其他六个服务保持原样。全部接入后直接组装 `HuluClient`，可去掉 `openDemo` 的导入。

**涉及人员或聊天时要一起组装。** 模拟聊天创建时已接收成员目录和读取 Agent 名称的函数。只覆盖返回对象里的 `agent` 或 `directory`，原模拟聊天仍会使用原来的关联。应在会话工厂中把新目录、资料读取函数和聊天服务一起传入，并核对动态、活动和工作项的来源 ID。

## 联调要遵守的界面约定

### 会话和消息

- 适配器发布不可变快照。只改一条消息时，替换消息、所在会话和外层会话数组，其余对象保持原引用。原地修改可能导致消息行、事项卡片和搜索预览显示旧内容。每次都重建全部对象会降低复用收益。主聊天、Room 与旁聊使用同一规则。
- 成员目录按对象建立人员与 Agent 索引，换目录时请传新对象。当前用户的 Agent 名称单独取自资料，可以直接改名。分栏拖动由 [SplitHandle](src/ui.tsx) 处理，紧跟需要调整宽度的面板放置，松手时同步共享宽度。
- 首次快照里 `mainId` 和 `selected` 都指向现有会话，主聊天不可归档。`select` 同步修改当前选择。创建会话先发布包含新会话的快照，再返回 ID。切换聊天、搜索定位和从文档发起讨论都依赖这一顺序。
- 标识视为不透明字符串。目录里 `selfId` 对应人员 ID，`agentId` 独立。Room 成员以人员 ID 关联，`agent` 表示是否带上该人的助手。历史发送者离开 Room 后，目录仍需要提供可显示的身份。当前一个人对应一个 Agent。
- `send(threadId, draft)` 在消息被接受时完成。之后的思考、执行、内容增量和完成状态通过新快照推送。切到另一会话后原会话仍可更新。
- [Thread.controls](src/chat/model.ts) 可单独提供 `canSend`、`canStop`、`sending`、`stopping`。`phase` 的 `thinking` 和 `working` 表示 Agent 在处理。允许继续发送时设 `canSend: true`，有草稿时发送与停止可以并列。待审批仍会暂停发送。未提供控制字段时沿用旧行为，个人会话处理中只能停止。提交中按会话和动作防止重复操作。
- `Message.delivery` 可选值为 `sending`、`saved`、`queued`、`processing`、`completed`、`stopped`、`failed`。可用 `deliveryLabel` 覆盖状态文案或单独显示回执。`saved` 和 `completed` 仅在 `More options` 中显示。默认 Demo 逐条处理个人消息，队列遇到审批时等待答复。
- 所有异步写入失败应 reject。`run` 只在成功后执行成功回调，失败时提示 `Action not completed`。建房、发送和处理审批等表单保留输入。文件编辑在失焦时提交，手动接管关闭时发出归还指令。这两种关闭操作不会等待网络回执，正式接入要确定失败后的恢复和重试体验。

### 跟进工作与草稿关联

[followUp(text, context?)](src/chat/followUp.tsx) 将非空正文追加到主聊天草稿并聚焦输入框，等待用户发送。传入 `DraftContext` 时，`id` 和可选的 `kind` 标识关联对象，`label` 用于显示。三个字段通过 `draft.context` 原样交给 `chat.send`，接入方负责解释。示例的 `Follow up in chat` 传入空正文和关联对象，标题仅作为标签显示。仅有标签时还需输入正文或添加附件才能发送。

- 已有正文、附件、引用或关联时，改变关联对象会先询问。`Link draft` 保留草稿并绑定新对象，`Cancel` 不改草稿。旧调用 `followUp(text)` 仍可使用，遇到已关联草稿时先询问是否 `Remove link`。输入框也能单独移除标签，保留其他内容。
- [草稿](src/chat/conversations.ts) 在本次登录中按会话保存。切换聊天保留关联。发送失败保留整份草稿，成功只清除本次提交的版本，等待期间新编辑的内容继续保留。

### 消息操作与停止目标

- 在 [Message](src/chat/model.ts) 提供 `actions?: MessageAction[]`，每项包含 `id`、`label` 和可选的 `disabled`。同时实现 `chat.performMessageAction(threadId, messageId, actionId): Promise<void>` 后，`More options` 按数组顺序显示这些操作。缺少任一项时保留原菜单。禁用项仍可见，提交期间同一条消息的扩展操作暂时禁用。服务应按 ID 校验当前可用性，并通过快照更新状态和菜单。
- 集成示例中，`Withdraw` 只撤回排队消息，保留原文并显示 `Withdrawn`。`Retry` 重新处理原失败消息。`Delete` 删除消息，`Stop generating` 停止正在处理的回复，`Cancel task` 取消工作项中的指定子任务。
- 个人聊天可为每轮生成提供独立的 `ChatControls.stopTarget?: string`。用户点击停止时，界面调用 `chat.stop(threadId, undefined, stopTarget)`，传入该按钮所对应的轮次。服务必须核对目标，已过期时忽略或拒绝，让新一轮继续。新一轮开始时更新目标，结束时清除。省略目标时，界面沿用 `chat.stop(threadId, undefined)`，已有服务仍可只接收会话 ID。
- Room 沿用 `chat.stop(threadId, replyId)`，`replyId` 来自 `pending.id`，`requestId` 指向发起消息。每个助手可单独停止。

### 历史分页、索引与原文定位

默认 Demo 一次提供整个会话。已有服务可继续省略 `Thread.history` 和 `chat.loadHistory`。开启分页时，`Thread.messages` 表示当前已加载的连续消息，`history.hasEarlier` 和 `history.hasLater` 表示两端是否还有内容。`Message.day` 和 `Message.time` 可分别省略，界面只组合已有日期和时间，缺少日期的卡片可归入 `Undated`。

[聊天视图](src/chat/history.tsx) 调用 `loadHistory(threadId, request, signal): Promise<HistoryResult>`。适配器同时遵守会话和本次请求的取消信号，成功时先发布新消息与两端标志，再返回 `loaded`。

| `request` | 快照与界面行为 |
| --- | --- |
| `'earlier'`、`'later'` | 分别在当前消息前、后补入相邻页。向上加载时保留可见消息的位置。 |
| `'latest'` | 返回包含最新消息的一页，清除 `hasLater`。适用于从历史位置点击 `Jump to latest message`。 |
| `{messageId}` | 已加载时界面直接定位。页外目标可换成包含原文的一段消息，随后高亮原文或打开指定附件。 |

仅在确认已删除时返回 `deleted`，无法访问时返回 `unavailable`。临时失败用 reject 让用户重试。当前页找不到消息时，不应直接判断为已删除。

可选的 `history.index` 是按消息顺序排列的 `HistoryEntry[]`，可以覆盖当前页和页外记录。提供 `excerpt`、卡片和文件元数据即可，示例会省略文件正文与二进制内容。[会话视图](src/chat/conversations.ts) 按会话内的消息 ID 合并，同一条优先采用已加载消息。搜索、附件、工作项及批准记录可由此找到页外内容。索引缺失或不完整时，界面只覆盖已提供的数据，页外摘要也只能检索其已有文字。卡片处理、附件变更或删除后需同步更新索引。可参考[本地分页示例](src/example/history.ts)。

### 事项、审批和决策

- 消息卡片有独立的 `message.id` 和 `card.id`，卡片 ID 在卡片集合内唯一。`chat.answer` 分别接收会话 ID、消息 ID、卡片 ID、答案和可选备注。`work.resolve` 处理普通事项。工作项和卡片允许使用相同 ID，界面的 `work:`、`card:` 前缀只用于区分来源。
- 审批提交 `{kind:'allow'}` 或 `{kind:'deny'}`，单选提交 `{kind:'choice', choiceId}`。选项显示文字可以更换。完成待办用 `{kind:'complete'}`，恢复待办时结果为 `undefined`。这些是前端命令，适配器负责映射成服务端操作。
- 同一条消息在界面中关联一项事务。卡片内容、结果和备注更新在原消息上。输入框、我的事项、批准记录和活动列表共用它。`approval.provider`、`action`、`description` 和 `details` 按数据展示，邮件模板在 [模拟层](src/demo/requests.ts)。
- [审批模型](src/requests/model.ts) 的 `approval.simulated` 标明模拟操作。`details[].preview` 决定哪些字段直接出现在聊天卡上，其他字段放在可展开的详情里。事项详情仅在模拟审批且有预览字段时复用该预览，其他情况显示 `card.request`。可选的 `approval.receipts` 可提供 `allow`、`deny` 两种成功文案，未提供时事项页沿用通用结果。可用 `approval.detailsLabel` 命名展开区，例如 `Technical details`。没有传入时显示 `More details`。这些标记和配置都可省略。服务端仍须独立校验授权并执行操作。真实聊天回执由消息快照推送。
- [事项详情](src/work/work.tsx) 在提交期间保留当前表单，服务先推来结果也不会闪出另一个窗口。成功时仅关闭此次操作的详情，失败时恢复编辑并保留备注与勾选。列表勾选和聊天答复的回执不会关闭稍后打开的其他事项。适配器无需等待界面退场。
- [预定任务](src/agent/model.ts)的 `ScheduledTask.simulated` 和[独立事项](src/work/model.ts)的 `WorkEntry.simulated` 仅供本地示例使用。真实记录省略即可。前者决定是否展示模拟运行说明，列表清空后只允许恢复已移除的模拟任务。后者控制分享范围下的演示说明，不改变权限。

### 可选的多任务工作追踪

[集成示例](src/example/session.ts) 通过 `threadId` 和 `messageId` 让多项工作关联同一条主聊天中的不同消息。关闭 `sideChats` 并将 [RecentWork 和 TrackingDetail](src/work/tracking.tsx) 注入 `recentWork` 与 `workDetail` 可复用示例界面。默认 Demo 保留旁聊和普通事项详情，未注入这两个组件。普通任务默认可手动勾选，追踪任务默认由服务完成，`canComplete` 可显式覆盖。

- `WorkEntry.tracking` 提供 `version`、`summary` 和 `tasks`。每个子任务有独立的 ID、标题和状态。进度、可选动作、工作文件、活动和操作回执可按需提供。工作文件复用文件服务的下载和另存权限。
- [WorkCommand](src/work/trackingModel.ts) 带有 `workId`、`taskId`、`version` 及 `action`。`update` 和 `answer` 另携带 `text`。其余操作为 `pause`、`resume`、`cancel`、`confirm`、`recheck`。仅对提供了 `work.control` 且任务列出的动作开放按钮。
- `control` 将命令交给服务。通过 `tracking.receipt` 的 `accepted` 表示受理，后续快照用 `applied`、`conflict` 或 `failed` 表示结果。版本变化时应同时更新任务与版本。冲突交由适配器处理，用户可重新核对内容。示例的本地状态变化见 [work.ts](src/example/work.ts)。

### 文件与多附件

一条消息可同时带 `text` 和 `files: Attachment[]`。每个 `Attachment` 都是带稳定 `id` 的 [ChatFile](src/files/model.ts)。旧消息保留 `file` 即可，两者同时存在时优先取 `files`。`AttachmentRef` 包含 `threadId`、`messageId` 和可选的 `fileId`，只有旧单文件引用省略 `fileId`。从搜索、资源库和 Room 打开时传入相同标识，可区分同名文件。

| `HuluClient.files` 的可选方法 | 约定 |
| --- | --- |
| `preview(file: ChatFile, signal: AbortSignal): Promise<string \| Blob>` | [预览器](src/files/preview.ts) 优先读取 `text` 或 `blob`，缺少本地内容时才按需调用。关闭或重试会中止本次请求。 |
| `download(file: ChatFile): Promise<Blob>` | 本地原件优先取 `blob`，其次取 `text`，两者都没有才调用此方法。转换后的预览内容不会替代原件。 |
| `saveCopy(file: ChatFile): Promise<void>` | 由实现方决定保存位置并更新相应快照。示例在 `Library` 创建副本。 |
| `upload(file: File, signal: AbortSignal, progress: (percent: number) => void): Promise<Attachment>` | 上报 0 到 100 的进度，成功时返回带稳定 ID 的附件。未提供时在浏览器内读取所选文件。 |

- [上传](src/chat/uploads.ts) 保留选择顺序。切换聊天后继续，移除待上传文件或退出会话会中止上传。服务需同时遵守会话与单文件的取消信号。有未完成或失败的附件时暂停发送。失败项可单独重试或移除。`chat.send` 接收正文、准备好的 `Draft.files`、可选引用及草稿关联。
- `kind` 省略或为 `workspace` 时可按权限修改。`delivery` 和 `snapshot` 始终只读。`permissions.edit / delete / download` 可单独关闭对应操作。`saveCopy` 要求服务提供同名方法，默认只对 `snapshot` 开放，可用 `permissions.saveCopy` 覆盖。下载也需要可用的原件或服务方法。日期排序使用数值字段 `createdAt` 和 `modifiedAt`。
- [附件操作](src/chat/attachmentActions.ts) 使用 `chat.editAttachment(target, text)` 和 `chat.removeAttachment(target)`，其中 `target` 是 `AttachmentRef`。移除单个附件时保留正文和其他附件。缺少这些方法时，仅旧 `file` 可回退到 `editFile`，也只有旧文件独占消息时才可回退到删除整条消息。内置编辑器仅编辑 Markdown。Room 中修改他人文件需要对应的显式权限。

### 浏览器

- [浏览器快照](src/browser/session.ts) 需要 `id / title / url / phase`。可选的 `returned` 用于区分刚归还控制权和一般完成，只有 `phase === 'done'` 才显示交还状态。不提供时沿用原来的完成状态。原始任务标题和网址不随切换标签而被改写。
- 同一次登录内，每个独立浏览器会话的 `session.id` 必须唯一。它用于共享标签页和表单，与只在聊天内唯一的消息 ID 分开。`controlBrowser(threadId, sessionId, action)` 接收 `take / release / stop`。标签、页面历史和会议室表单只在[本地画布](src/browser/surface.tsx)内共享，退出重置。真实预览、输入转发、控制权确认和断开恢复需要单独提供画面与控制协议。当前不会访问演示网址或控制本机浏览器。
- 接入 `controlBrowser` 时，请先发布确认后的会话快照，再让 Promise 成功返回。失败时 reject 并保留最后确认的状态。[控制请求](src/browser/useBrowserControl.ts)按会话和动作复用。交还途中关闭、再打开面板，界面会等原请求结束后恢复操作。[面板](src/browser/panel.tsx)打开时的 340 毫秒和接管、交还前的 460 毫秒仅用于本地演示，使用替换画面时自动跳过。停止操作立即发出。
- 关闭面板只在已确认手动控制时发出交还。如果已向远端发送接管请求，在确认前关闭面板，仍可能稍后获得控制权。接真实浏览器时要约定取消接管或自动交还的方式。

### 账号、设置与删除范围

- [Settings](src/workspace/preferences.tsx) 中的 `Account` 按 `directory.selfId` 显示当前成员和工作模式。`Data controls` 可查看当前偏好。认证、操作授权、设置的持久化与错误处理由接入方负责。
- [Library](src/library/library.tsx) 删除空间时一并删除其中的文档，聊天附件不在资源库删除范围内。[Goals](src/work/goals.tsx) 删除父目标时也删除子目标。接入方应核对这些范围与[聊天删除](src/app.tsx)的实际影响，并根据服务能力说明是否可恢复。

### 外观和动效

外观和明暗在登录会话外管理，退出登录后保留，刷新后重置。个人强调色使用 `settings.color`，团队使用可选的 `settings.teamColor`，缺省时采用青绿色。接入用户偏好时，先确定这两类状态各自的保存周期。重按已选项只播放水波，持久化应由值的变化触发。切换回调同步提交界面选择，网络请求可在选择更新后单独处理。

| 要改什么 | 从哪里改 |
| --- | --- |
| 默认外观、明暗和颜色 | [appearance.tsx](src/glass/appearance.tsx) 管理 `theme` 和 `mode`，同步根节点属性与浏览器主题色。[colors.css](src/glass/colors.css) 管理明暗变量和强调色。 |
| 入口、图标、文案 | [controls.tsx](src/glass/controls.tsx) 定义侧栏开关和设置选项。两处共用 [TransitionButton](src/glass/transitionButton.tsx)，它处理触点、键盘中心和无动效时的直接提交。 |
| 工作模式 | [workMode.tsx](src/workspace/workMode.tsx) 记住各模式最近的会话、分栏目标与展开状态。右侧栏开关沿用切换前状态。当前会话有 `room` 就进入团队协作。搜索与事项读取可见会话。模式按钮复用换肤的 `TransitionButton`。[workPalette.css](src/glass/workPalette.css) 只覆盖团队配色。 |
| 头像与工作模式菜单 | [workHeader.tsx](src/workspace/workHeader.tsx) 负责居中的头像、二级菜单和独立的 Room 入口。它与消息视图并列，切换当前对话时不跟随消息列表重建。个人资料来自当前会话服务的 `agent.profile`，参与状态由 `directory.selfId` 对应的 `room.members[].agent` 决定。切换时不修改成员。Agent 面板与 Room 详情共用一处侧栏，选择由 App 管理。 |
| 日常交互 | [motion](src/motion) 集中控制面板、弹窗、选中标记和时长。[聊天动效](src/chat/motion.ts) 依据消息快照、生成状态和当前视图尺寸决定如何呈现，无需给服务端协议或模拟数据添加播放标记。参数和测量见 [MOTION.md](MOTION.md)。 |
| 回复高度 | 生成提示卸载时，UI 只在本次视图更新保留其占位高度。停止生成和消息分步到达都可正常处理。若同一次更新移除三点并追加一条 Agent 气泡（含询问卡），聊天贴底时会按高度差展开。独立的时间分隔行直接出现。无需合并服务事件来触发动效。 |
| 桌面分栏 | [SlidingPane](src/motion/pane.tsx) 只处理布局位置。文件、浏览器分栏以会话 ID 隔离组件状态。消息 ID 只需在该会话内唯一。分栏用 `AttachmentRef` 定位附件，文件服务从 `ChatFile` 获取文件标识。 |
| 聊天留白与菜单 | [conversation.css](src/glass/conversation.css) 使用聊天区实测的 `--dock-height`。审批描述、草稿和引用只影响布局。[Popover](src/ui.tsx) 通过可选的 `bottomBoundary` 避让输入区。接口无需提供屏幕坐标或控件尺寸。 |
| 减少动态效果 | [preference.ts](src/motion/preference.ts) 提供系统偏好及原生动画判断。手动选择由外观层持有，系统偏好优先。保存偏好时只保存用户的手动选择。 |
| 调整或关闭水波 | [root.tsx](src/root.tsx) 单独挂载 `RippleLayer`。可在 `Settings → General` 打开 `Reduce motion` 关闭动效。`TransitionContext` 接收视口坐标和提交回调。每次选择同步提交一次，界面通过整页快照逐步显现，无需读取会话或等待 API。 |
| 持续时间、连续点击、减少动态效果 | [ripple.tsx](src/glass/ripple.tsx) 处理快照、打断和清理。`duration` 的单位是毫秒，`settleAt` 是恢复玻璃的进度。[ripple.css](src/glass/ripple.css) 将同一道遮罩应用于新画面的根快照，内容和背景沿波纹一起更替。 |
| 水波强度、波距、换色时机 | [water.ts](src/glass/water.ts) 的 `wave` 集中定义折射深度、按压深度、波距与颜色延迟。给 `createLake` 相同的触点、视口和相位，再用 `draw(0…1)` 可重复得到同一帧。三组像素缓冲区会复用，保留历史帧时需复制。 |
| Canvas、SVG 和玻璃性能 | [waterCanvas.ts](src/glass/waterCanvas.ts) 将三层像素写入折射贴图、换色遮罩与反光画布。页面和原生设置弹窗共享一次折射。[theme.css](src/glass/theme.css) 在新画面变化时用 `--glass-backdrop` 暂停参与切换的玻璃滤镜，其他控件保持原样。 |

手动回归时，在 `Settings → General` 再点一次已选明暗选项，观察色点与弹窗边框的变形和复位。再打开聊天中的 Markdown 文件，输入一条草稿，交替点击明暗和外观，检查最后的选中项、分栏与草稿。窄屏从底栏重复检查。

## 同步后自检

1. 用接入工程原有配置和适配器运行 TypeScript 检查。核对 `HuluRootProps`、`HuluExtensionProps`、服务模型和组件回调。新加的可选项可以分批启用。切换 `features` 时确认主聊天草稿保留，更换 `open` 时确认旧草稿清空。
2. 执行 `npm run build` 和 `npm run preview`，使用同一端口分别打开 `/` 与 `/integration.html`。前者应保留两种工作模式，后者先出现独立登录页，进入后有 `Recent work`，没有旁聊和团队菜单。
3. 按 [README](README.md#体验集成示例) 核对任务回执、草稿关联、跨页定位、附件权限、撤回和 `/integration.html?retry=1` 的重试。回到默认 Demo 检查连续发送、停止、Room 单独回复和审批回写。退出再进入，确认上次订阅已取消、草稿已重置。
4. 若更改了默认 Demo，运行 `node Motion-Review/demo/build.mjs` 重新生成独立导览。打开生成的 [单文件导览](Motion-Review/Hulu-Motion.html) 检查播放。

## 历史审阅与验证结果

以下记录针对早期版本，当前接口以本文上方列出的源文件为准。对照数据及局限见[性能实测](PERFORMANCE.md)。所有计时和压力数据均在独立副本内运行，常规应用入口保持不变。

| 审阅项 | 发现与调整 |
| --- | --- |
| 模块依赖 | 检查 src 下 TypeScript 与 TSX 的本地静态导入，包含类型导入。该次检查未发现循环依赖。当前扩展类型通过 `import type` 复用组件属性。外观和通用动效目录不导入业务、会话或模拟数据模块 |
| 动效隔离 | 在临时副本中移走水波层、过渡样式、Canvas 适配和水面计算四个文件，只调整入口。两份生产构建均通过。侧栏和设置切换四种组合的结果一致，紫色偏好、未发送草稿与 Markdown 分栏均保留 |
| 水波对照 | 早期性能重构验证了 1,095 帧位移、遮罩和反光图片一致。后续为减少文字叠印，主动收窄了换色遮罩并调整高光。原有的 `data-transition-trigger` 控件仍可响应过渡中被根节点截获的点击。附件预览需带 `data-transition-replay="revealed"`。切换外观、明暗或工作模式时，点击位置须已完全显现。发送、删除和审批不接受此类补发 |
| 会话隔离 | 找到身份、预定任务、资源库、目标、设置五处模块级可变会话数据。已改为登录实例或组件持有。当前由默认入口和独立示例组装本地服务，再向公共根组件传入会话工厂 |
| 替换数据源 | 临时用另一组数据运行原页面，主聊天在第二位，替换人员和助手 ID、日历审批、选项代码及多个预定任务。检查了首次加载失败后重试、建房与发消息失败后输入保留、审批失败后再次提交、不同来源同 ID 的事项分别打开。检查入口已移除 |
| 交互验证 | 在页面上走过 Room 双助手提及、单独停止、未读切换、批准记录回写聊天、询问及待办、目标讨论、文档转旁聊、附件置顶、浏览器接管与重开、退出重登。另用两个独立实例验证订阅取消、历史分组、附件引用和后台回复终止 |
| 构建与范围 | 使用已有 TypeScript 和 Vite，执行 `npm run build`、未使用声明检查和 `git diff --check`。从本文提取目标适配示例并执行类型检查，验证了新增、更新失败与重试、删除和聊天隔离。未新增依赖、常驻测试框架、业务请求或真实任务 |

以上结果覆盖本地交互和数据替换。权限行为、流式更新频率、大规模数据、并发编辑与真实网络故障仍需在有后端环境时联调。
