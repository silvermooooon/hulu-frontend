# Hulu 的 Agent 形象

第一阶段为同一个企业助手保留固定轮廓。用户能从顶部的小头像看出助手正在处理消息，也能在侧栏的大头像上分辨状态。没有换装、上传头像或宠物选择器。

## 方案比较

星标为调研时 GitHub 项目页面的约数，只表示社区关注度。可用性主要看接入难度、缩到 54px 的辨识度和同一身份下的状态表达。

| 方案与一手来源 | 许可与关注度 | 接入与取舍 |
| --- | --- | --- |
| Dominik Scholz 的 [Open Bot Avatar](https://github.com/DominikScholz/open-bot-avatar) | MIT，约 1.2k 星 | 可用 DOM 渲染器挂载，通过状态更新姿态，有空闲、思考、工作、等待、受阻、完成等预设。最贴合本次需求，适合作为状态设计参考。 |
| [DiceBear](https://github.com/dicebear/dicebear) 的 [Bottts Neutral](https://www.dicebear.com/styles/bottts-neutral/) | 核心库 MIT，约 10.4k 星。Pablo Stanley 的 Bottts 造型单独标注允许个人和商业免费使用，[原作者说明](https://bottts.com/)。 | 固定种子、眼睛与嘴部选项能得到稳定的 SVG。造型选择多，需要再约定每个动作对应的部件与过渡。 |
| Boring Designers 的 [Boring Avatars](https://github.com/boringdesigners/boring-avatars) | MIT，约 6.5k 星 | React 组件按名称和色板生成 SVG，容易区分成员。抽象图形很难直接表达某项任务刚刚完成。 |
| [Lucide Bot](https://lucide.dev/icons/bot) | [ISC，部分源自 Feather 的其他图标按 MIT](https://lucide.dev/license) | 轮廓线图标适合列表或按钮。放大到 128px 的身份区视觉较单薄，需要另画状态和动效。 |

## 实现决策

采用 Open Bot Avatar 以状态驱动同一形象的思路，参考 Grok Bot 的简洁机器感。当前只有一个助手和五个状态，直接在 [avatar.tsx](./src/agent/avatar.tsx) 中绘制原创 SVG，以瓷白外壳、深色面屏和一对发光的眼睛构成固定标识。没有复制上述方案的代码、预设、图标或素材，也不向头像服务传递用户信息。后续若需要跨端共享大量姿态，可再评估 Open Bot Avatar 的 JSON 规格。

| 状态 | 头像与演示方式 |
| --- | --- |
| 已连接 | 直视、间歇眨眼，默认状态 |
| 思考中 | 视线移向上方，发消息后进入 |
| 执行中 | 面屏显示跳动的短线，模拟生成 |
| 已完成 | 双眼上弯，回复完成后短暂显示 |
| 已离线 | 去色，眼睛变为两条细线，仅手动演示 |

点击聊天顶部的头像，再点击侧栏头像或旁边的铅笔，可以单独演示每个状态。状态同时提供中文说明，系统选择减少动态效果时停用动效。所有变化都发生在浏览器内。
