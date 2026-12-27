# Hulu 交互动效设计与实测

2026-12-28 · 本轮录屏对照基线 `a15fb9e`，早期性能对照版本 [06d916c](https://github.com/silvermooooon/hulu-frontend/commit/06d916c)

## 如何审阅

直接打开 [Hulu-Motion.html](Motion-Review/Hulu-Motion.html)。约 34 秒，使用当前 React 界面与模拟数据。开头演示两次悬停头像，分别进入团队协作和返回个人工作。可以暂停、重播。切换工作模式、查看文件和助手时控制条在右下角，其余时间在右上角。点击「自由探索」或直接操作界面会停止自动演示。暂停仅暂停下一步操作，已开始的模拟回复会继续。系统偏好减少动效时默认暂停，窄屏播放时会缩放桌面布局，自由探索时恢复实际尺寸。

可重点观察三个细节。

1. 给最后一条消息留下心情，再引用并发送。心情落在原消息上，引用从输入框上沿出现。新气泡从说话者一侧进入，旧消息留在原位。
2. 打开附件，切到源码，关闭文件。对话区、顶部头像和输入框随分栏一起移动。拖分隔条时宽度直接跟手。
3. 切换 Agent 分页、点子和我的事项。选中标记移动，文字没有跟着拉伸。搜索「分享会」并跳转后，描边指出目标，正文保持可读。

## 调研如何影响方案

结合项目内的 [Muse 体验观察](前端原始参考/Muse%20体验观察.md) 和 [Liquid Glass 研究记录](.agents/skills/apple-liquid-glass/SKILL.md)，本轮重点考察高频协作操作。沿用此前的原生界面与玻璃样例对照记录，本轮另查阅下列一手设计和工程资料，并在 Hulu 实际界面里比较方案。

| 资料 | 对 Hulu 的影响 |
| --- | --- |
| [Apple · Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/) 和 [Designing Fluid Interfaces](https://developer.apple.com/videos/play/wwdc2018/803/) | 玻璃主要承担导航和控制。让控件对触点有响应，分页可以在移动中改向。保留换肤时的水波，日常点击只反馈局部变化。正文、表格和文件无需做折射或回弹。 |
| [Fluent 2 · Motion](https://fluent2.microsoft.design/motion/) 和 [Carbon · Motion](https://carbondesignsystem.com/elements/motion/overview/) | 平级页面之间没有前进或后退关系，采用短淡入。分栏和抽屉有固定空间方向，分别从右、左靠入。高频小操作结束得更快，退出后立即交还输入。 |
| [Material Design · Easing and duration](https://m3.material.io/styles/motion/easing-and-duration/applying-easing-duration) | 根据移动距离、对象大小和重复频率分配时长。大块内容减速停稳，星标等小反馈可以短暂越过目标值。 |
| [Telegram 消息发送](https://telegram.org/blog/animated-backgrounds#message-sending-animations)、[心情反馈](https://telegram.org/blog/video-stickers-better-reactions#better-reactions) 和 [引用回复](https://telegram.org/blog/reply-revolution) | 发送气泡从输入一侧抬起，收到的内容从左侧出现。避免克隆富文本、让大附件跨屏飞行或让表情占用整屏。跳转用短描边强调上下文。 |
| [Stream Chat React 的滚动行为](https://getstream.io/chat/docs/sdk/react/component-reference/message-list/virtualizedmessagelist/#scroll-behavior) | 正在阅读历史时，收到消息不抢滚动位置。自己发送时返回最新消息。聊天窗口距底部超过 40 px 时保留原有返回按钮。 |
| [Motion for React 布局动画](https://motion.dev/docs/react-layout-animations) 和 [MDN · Web Animations API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API/Using_the_Web_Animations_API) | 比较过通用布局动画和原生接口。这里只有少数指示器要跨位置移动，缩放文本和滤镜容器还会失真。最终用 CSS 实现选中态和入场，原生动画负责一次性消息与面板返回，无新增运行时依赖。 |
| [web.dev 动画性能](https://web.dev/articles/animations-guide)、[MDN 起始样式](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@starting-style) 与 [背景滤镜采样范围](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter#backdrop_root) | 多数元素只改变位移和透明度。分栏需要按可用空间换行，采用短时间的真实宽度变化，这会增加布局开销。边缘阴影和模糊半径保持不变。老浏览器忽略入场起始样式后直接显示终态。 |
| [web.dev · content-visibility](https://web.dev/articles/content-visibility) | 比较只推迟工具栏渲染与按旧消息整行推迟渲染。采用整行方案，所有历史消息仍在文档中。保留尾部 40 个子元素正常排版，为悬停工具和焦点环留出绘制空间。 |
| [WCAG 2.3.3 交互引发的动画](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions) 和 [MDN 减少动态效果](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) | 设置中提供手动开关，同时尊重系统偏好与强制颜色。减少动态效果下仍保留选中状态、生成状态、文字和定位描边。该项设计参考不代表整个产品通过 WCAG 认证。 |

## 当前参数与取舍

下表是针对本项目调出的参数，单位为毫秒。颜色由现有主题和深浅色变量提供。

| 场景 | 经典 | Liquid Glass | 动作 |
| --- | ---: | ---: | --- |
| 小控件和弹层的透明度变化 | 115 | 135 | 按压期间响应更快，菜单的缩放中心贴近触发按钮 |
| 搜索和对话框入场 | 155 | 185 | 搜索向下落位，普通弹窗向上收稳 |
| 抽屉、面板和选中标记 | 210 | 270 | 桌面右栏从自身宽度处进入，窄屏改用 15% 宽度。Agent 和 Room 分页正文从 84% 不透明度开始，跟随选中标记切换 |
| 关闭右栏 | 210 | 270 | 支持指定过渡类型的桌面浏览器可让右栏单独滑出。文件失焦保存和浏览器控制权归还先执行，不等待动画结束 |
| 发送 / 接收 | 245 / 195 | 245 / 195 | 文本与附件同批到达时相隔 32 ms，超过 3 条时整体直接显示 |
| 心情 / 引用定位 | 260 / 940 | 260 / 940 | 只弹动刚改变的心情。定位时描边先保持再淡出 |
| 头像下的工作模式菜单 | 155 | 270 | 经典版轻微放大。玻璃版的底板从昵称下展开，文字不拉伸。移出斜向通道后立即开始收回 |
| 换肤和明暗 | 1200 | 1200 | 工作模式也使用同一个水波入口，支持打断和直接切换 |

- [通用动效](src/motion/index.css) 集中管理时间、曲线和触发条件。[选择指示器](src/motion/selection.tsx) 在等宽分页中平移同一滑块。大小不同的按钮只在选择变化时读两次位置，单独移动底色或下划线。
- [分栏过渡](src/motion/pane.tsx) 只接收可视布局。桌面开合时测量聊天列的宽度和两侧栏所占的空间。浏览器同步改变聊天列宽度和移入移出的列表边距，右栏保持原宽。头像、正文和输入框随可用空间重排。拖动分隔线时宽度直接跟手。水波和减少动态效果下跳过这段动画。
- [消息菜单](src/ui.tsx) 通过可选的 `bottomBoundary` 接收输入区元素引用。菜单展开时观察自身和输入区尺寸，收回后取消监听。其他菜单无需依赖聊天组件。
- [聊天动效](src/chat/motion.ts) 利用前一次消息长度与尾部 ID 辨认追加。切换会话首屏、编辑、删除跳过气泡动画。心情通过稳定的元素引用响应增改，动效无需遍历所有历史消息。接入增量拉取后若有同 ID 内容更新，仍只更新正文。
- [旧消息绘制](src/chat/chat.css) 只在支持延迟绘制和溢出裁剪边距的浏览器开启。旧行尚未实测时用 50 px 占位，实际显示后沿用实测高度。高度差异大的内容可能改变滚动条长度。浏览器不支持时沿用完整列表渲染。
- [动效偏好](src/motion/preference.ts) 与 [外观状态](src/glass/appearance.tsx) 共同管理「设置 → 通用 → 减少动态效果」。手动选择退出登录后仍保留，刷新重置。系统启用减少动态效果或强制颜色时锁定开启。系统恢复后使用之前的手动选择。
- 日常动效没有常驻的 JavaScript 帧循环。整页水波只在切换外观、明暗和工作模式时使用页面快照。关闭右栏时的快照仅包含退出的面板。传统浏览器保留直接关闭，减少动态效果时不播放这些动画。

## 实测结果

以下性能对照在加入工作模式切换前完成。后续对工作模式做了双向切换、键盘打断、深浅色、减少动态效果、草稿与分栏恢复的浏览器验证。

同一台 Mac 的内置浏览器，生产构建，桌面视口 1440 × 900，Liquid Glass 浅色。用独立入口加载原应用，以相同顺序运行 24 次操作，覆盖心情、Agent 分页、文件开合、点子收藏、事项和目标、Room、设置、引用、输入与发送。每步观察约 310 ms，第二帧读取一次活跃动画。未纳入启动和整页换肤。长会话用原有 10 条加 500 条合成历史，每 10 条带一个旧心情。测试按旧版先、新版先、旧版先的顺序共做三轮。除长任务逐轮列出外，其余指标取三轮中位数。

| 510 条消息，每轮 24 步 | 早期优化前 | 早期优化后 |
| --- | ---: | ---: |
| 帧回调间隔中位数 | 8.34 ms | 8.34 ms |
| 帧回调间隔 P95 | 10.23 ms | 10.28 ms |
| 帧回调最大间隔 | 91.97 ms | 35.02 ms |
| 超过 20 ms 的间隔次数 | 14 | 3 |
| 各轮 50 ms 及以上长任务次数 | 5 / 5 / 5 | 0 / 1 / 0 |
| 同步操作耗时（24 次按耗时升序的第 22 项） | 44.62 ms | 13.93 ms |

改善主要集中在打开文件、恢复长会话这些最慢的操作。帧间隔来自浏览器的 requestAnimationFrame 时间戳，不等同于显示器实际输出帧率。同步计时包含触发控件、一个微任务和强制读取一次布局，不能等同于用户输入到画面显示的完整延迟。长任务由 PerformanceObserver 记录，在长会话中还覆盖操作结束后的消息定位、返回顶部与底部检查。减少慢帧依然有空间。

- 默认 10 条消息的抽样中，经典和玻璃的帧间隔 P95 分别为 10.00 和 10.25 ms。两次均无长任务。开启减少动态效果后重复 24 步，采样点未发现有限时长的动画，深色切换跳过了水波。
- 在底部等待回复时捕获到新增的文本、附件两次入场。发送后滚到顶部再等回复，收到相同两条内容，未触发入场，滚动位置仍为 0。切回长会话时没有重播旧心情和气泡。
- 让 500 条历史中每条正文长度按 1 至 7 倍变化，分别在桌面和 390 × 844 窄屏下验证。跳到中间指定消息后，中心与视口中心相差 3 和 21 px，返回底部后误差均小于 1 px。两次各出现一次长任务，分别为 57 和 53 ms。窄屏是浏览器视口模拟，未在真实手机或 Safari 上测帧。
- 手动操作覆盖聊天悬停、心情、引用发送、附件预览、设置、深色切换、快速切换事项分类、点子收藏与筛选、手机尺寸下的 Room 抽屉与成员页、审批详情、询问卡入口、内置浏览器接管。离线演示产物通过本地静态服务播放到结束，并验证暂停、继续、重播及退出。
- 前端仍只依赖 React 和 React DOM。常规生产构建 JavaScript 的 gzip 体积约从 129.60 增至 130.67 kB，CSS 从 26.85 增至 28.38 kB。测量和演示入口不进入应用包。

## 更新审阅页

在已安装本项目依赖的环境运行 `node Motion-Review/demo/build.mjs`。它将当前应用、样式和 [演示脚本](Motion-Review/demo/showcase.ts) 编入独立 HTML，不依赖运行中的开发服务器。之后用桌面浏览器打开产物。变更按钮名称或示例消息后，应同步检查演示步骤是否仍能播放到底。
