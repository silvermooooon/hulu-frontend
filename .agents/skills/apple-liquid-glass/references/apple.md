# Apple Liquid Glass 官方设计依据

## 材质与层级

[HIG 材质](https://developer.apple.com/design/human-interface-guidelines/materials) 把 Liquid Glass 放在内容上方的功能层，用于导航、工具栏和少数重要控件。正文、列表和文档背景使用常规材质或实色。滑块、开关等控件可以在操作期间短暂显现玻璃质感。

- **Regular** 会模糊背景并调节亮度。侧栏、弹出菜单和文字较多的控件优先用它，尤其是背景频繁变化时。
- **Clear** 透出更多背景细节，适用于照片、视频等丰富画面。前景符号要醒目明亮，底图需能承受压暗处理。明亮画面可考虑加 35% 的黑色遮罩，足够暗时可以省略。避免混用两种变体。

[WWDC25《Meet Liquid Glass》10 分 31 秒起](https://developer.apple.com/videos/play/wwdc2025/219/?time=631) 讲解材质如何响应环境。折射让边缘下方的图像弯曲，反射高光随轮廓与运动变化，邻近色光散射到表面和阴影中。控件经过文字时阴影加深，回到浅色平面时减弱。

## 分组、颜色与动作

[工具栏指南](https://developer.apple.com/design/human-interface-guidelines/toolbars) 建议按功能分组，嵌套圆角保持同心。相邻玻璃控件可[共用容器](https://developer.apple.com/documentation/swiftui/applying-liquid-glass-to-custom-views)，让形状在过渡中自然合并或分离。避免玻璃叠玻璃，组内选中态可用浅色填充。菜单从触发按钮附近展开，以便追溯操作来源。[动作指南](https://developer.apple.com/design/human-interface-guidelines/motion) 强调反馈简短、可中断，触控板反馈比直接触摸更克制。

[颜色指南](https://developer.apple.com/design/human-interface-guidelines/color#Liquid-Glass-color) 说明默认玻璃从背景取色。小控件和图标可随局部明暗反转，大侧栏以更高不透明度保证阅读。强调色留给主操作或重要状态，配合图形和文字表达含义。

## Mac 版本与无障碍

- [WWDC25 AppKit 1 分 23 秒](https://developer.apple.com/videos/play/wwdc2025/310/?time=83) 展示 macOS 26 的悬浮侧栏与贴边检查器。[9 分 27 秒](https://developer.apple.com/videos/play/wwdc2025/310/?time=567) 区分滚动软边和硬边，前者逐渐淡化并模糊内容，后者以更实的衬底隔开文字。
- [WWDC26 设计更新 22 分 43 秒](https://developer.apple.com/videos/play/wwdc2026/102/?time=1363) 加强复杂背景的扩散、暗边与高光。[macOS 27 AppKit 14 分 09 秒](https://developer.apple.com/videos/play/wwdc2026/289/?time=849) 展示贴边侧栏、半粗选中项，以及悬置标题下的硬边。轻微点击回弹限于交互控件。

依照 [HIG 无障碍](https://developer.apple.com/design/human-interface-guidelines/accessibility)，普通小字对比度以 4.5∶1 为目标。检查 [Mac 显示设置](https://support.apple.com/zh-cn/guide/mac-help/unac089/27/mac/27) 下的纯色回退、增强对比度和按钮边框。[减弱动态效果](https://support.apple.com/zh-cn/guide/mac-help/mchlc03f57a1/mac) 开启时，用淡变或直接切换替代弹跳、位移与模糊过渡。

## Hulu 网页应用建议

以下是项目推论。让消息气泡、附件和文档保持实底，输入条与悬停工具组各用一层材质。头像下用软边，文件标题栏用硬边。网页滤镜只能近似原生光学效果，具体参数按本地样本与滚动时的可读性校准。
