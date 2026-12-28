# Hulu 的个人工作与团队协作

每个人带着自己的 Personal Agent 工作。切换模式会改变当前对话、参与者和发送范围，同一位 Agent 的身份保持不变。界面要让人一眼分清「谁在帮我」「我在哪种模式」「这条消息发给谁」。

## 从产品中观察到什么

| 官方资料与观察 | 对 Hulu 的启发 |
| --- | --- |
| Flighty 获得 [2023 Apple Design Awards 交互奖](https://developer.apple.com/design/awards/2023/)。[获奖访谈](https://developer.apple.com/news/?id=970ncww4)的[配图](https://devimages-cdn.apple.com/wwdc-services/articles/images/BE290B57-2FA9-4A3E-A441-059842DF5DF5/2048.png)中，Friends’ Flights 是列表标题，旁边有下箭头。[现版帮助](https://flighty.com/help/flighty-friends)则明确指向 Friends 页签，头像用于管理朋友。 | 把高频入口和身份管理分开。旧图无法证明具体切换手势，奖项也没有单独评价这个控件。 |
| Apple 在 [WWDC22 导航设计](https://developer.apple.com/videos/play/wwdc2022/10001/)中强调持续可达、标签清楚、保留各页进度。[iPadOS 18 的 Fitness+ 实图](https://www.apple.com/newsroom/images/2024/09/ipados-18-is-now-available-taking-ipad-to-the-next-level/article/Apple-iPadOS-18-Fitness-Plus-new-tab-bar_inline.jpg.large.jpg)把主要目的地放在顶部中央，头像独立在侧。 | 让模式高于会话列表和文件分栏。切回时恢复之前正在处理的内容。 |
| [Figma Dev Mode](https://help.figma.com/hc/en-us/articles/15023124644247-Guide-to-Dev-Mode-in-Figma)可从工具栏直接进入或退出。同一个设计文件会呈现适合开发交接的检查面板和信息。 | 切换后让主区域和可用操作跟着变化。Hulu 的个人对话与 Room 各自保留记录，不能把同一段对话直接改成群聊。 |
| Fantastical 在 [Mac](https://flexibits.com/fantastical/help/calendar-sets) 用菜单和快捷键切换多组日历，在 [iPhone](https://flexibits.com/fantastical-ios/help/calendar-sets) 底部显示当前组名，各组可指定默认日历。 | 菜单适合数量可变的日历组。Hulu 只有两个稳定选项，两者都值得直接展示。 |
| [微软 Teams 群聊中的 Copilot](https://support.microsoft.com/en-us/teams/chat-channels/how-to-use-microsoft-365-copilot-in-teams-group-chats)在公开预览中允许从一对一对话新建群聊。[确认框](https://support.microsoft.com/en-us/teams/media/handoff-dialog.png)让用户选择成员和要带入的消息数量。 | 区分进入协作、邀请 Agent、分享已有消息三个动作。仅切换模式不改变 Room 成员，也不转发私人内容。 |

## Hulu 的设计取舍

早期版本把两个入口放在左侧窄栏，随后尝试了顶部常驻的横向切换器。试用反馈希望把空间留给聊天，让两种工作方式都从同一位 Agent 进入。经典与玻璃外观均沿用 [Muse 主对话](前端原始参考/01-主对话.png) 和 [文件分栏](前端原始参考/03-文件展开.png) 的布局。聊天列顶部居中显示 54 像素的圆头像，昵称名牌与头像底部重叠 3 像素。

- 鼠标停在头像上 90 毫秒后，昵称下方浮出横向菜单，左边是「个人工作」，右边是「团队协作」。提前斜向移入菜单可以直接展开。当前项带勾，团队项有未读消息时带红点。玻璃底板从姓名下方展开，文字保持原尺寸。底板与文字同步淡入和淡出。移出整组时立即开始收回，键盘焦点仍在选项里时保持展开。
- 单击头像仍开关个人 Agent 侧栏。右上角的 Room 入口管理房间，打开后简化为「收起详情」，窄栏只显示折叠图标。团队里的个人侧栏使用成员页的归属名，如「我的Hulu」。同一身份跨模式共用。顶部昵称与身份编辑仍用原名，群聊参与状态由各房间的成员设置决定。
- 触屏点头像旁的小箭头展开。键盘聚焦头像后可用左右方向键选择模式，按 Enter 确认。Esc 只收菜单并把焦点交还头像。
- 选择另一项时，湖面水波从该选项的点击位置沿背景扩散。模式名称、消息、输入框与发送对象同时更替，避免个人消息与群聊发送提示短暂同屏。个人工作默认蓝色，团队协作默认青绿色。开启减少动态效果后直接切换。会话、草稿和分栏分别保留，个人消息不会自动出现在群里。

## 验收时看什么

- 无悬停时主聊天的中央是否只显示头像与名称？指针斜着移向左、右选项时菜单是否保持展开？
- 移到头像上立即点击、略停再点、等菜单完全展开再点，是否都只开关 Agent 面板且没有空白菜单闪过？从菜单选模式后是否保持原有身份、更新 Room 参与状态？
- 打开附件后切走再切回，能否恢复分栏和未发送内容？
- 水波还在继续时，能否打开已经显示的附件？按 ⌘K 打开搜索后，是否可以直接输入？首次使用团队协作还没有 Room 时，能否看清新建窗口？

隐藏次级入口减少了聊天区的常驻控件，也使初次发现更依赖用户探索。尚未进行用户可用性实验。
