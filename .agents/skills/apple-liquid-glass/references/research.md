# 原生与开源实现对照

2026-12-27，在 macOS 27.3.1（26C91）上用 Computer Use 检索 Apple Developer 的 Liquid Glass、查看 HIG 的图例及 GitHub 项目页，随后在本机 Chromium 内核浏览器运行三个仓库。以下观感和参数是本次实测，与 Apple 规范分开记录。设计依据见[官方资料](apple.md)。

## 原生基准

「系统设置 → 外观」处于浅色，Liquid Glass 色调值 0.5。来回查看两次，滚动观察过标题栏，未改系统偏好，最后回到原「通用」页。

- 原生后退与前进按钮共用约 74 × 36 pt 的胶囊。顶底为细亮线，两侧轮廓偏暗，白背景下只有很轻的阴影。侧栏贴边，底色灰白，选中行蓝底白字。搜索框像浅凹槽。正文的设置分组有稳定底色。
- 系统自带 Apple Park 预览里，两个关联动作占同一个胶囊，旁边是独立圆按钮和约 128 × 36 pt 的搜索框。建筑斜线穿过搜索框仍能看出走向，天空一侧泛蓝，楼体一侧偏米色。前景符号保持锐利，看不到鲜艳的分色带。上述尺寸按 2 倍截图估读。
- 滚动窗口时，彩色内容到标题下方会变成柔和的色块。标题不动，控件的黑色图标仍清晰。预览能说明材质在照片上的表现，滚动真窗口才能验证文字经过时的层次。

## 样本、运行与取舍

三个仓库均为 MIT 代码，已在用户批准后单独浅克隆并核实 LICENSE。未安装其依赖。项目根目录的 `.glass-lab/` 被 Git 忽略，保留本机复查，不打包进 Hulu。已有该目录时，在项目根目录运行以下静态文件服务，用浏览器访问列出的路径。完成后 Ctrl+C 停止。

```sh
python3 -B -m http.server 5194 --bind 127.0.0.1 --directory .glass-lab
```

### 1. [kwlck/liquid-glass-web · a778667](https://github.com/kwlck/liquid-glass-web/tree/a77866771c280eb3edfc108111a01541db6634dc)

- [本地 DOM 示例](http://127.0.0.1:5194/kwlck/) 明示 SVG 渲染。默认折射 100%、Blur 0、Light 22%，底部粉色斜带和白格线在轮廓处明显拐弯。手调折射 60%、Blur 7 px 后仍辨得出色块方向，边缘安静得多。勾选 Preview CSS fallback 后显示 CSS 模式，色块被柔化但显著折弯消失。
- [本地 WebGL 示例](http://127.0.0.1:5194/kwlck/demo/) 选 Mountains、Capsule。Clear 会把天空映出一条很亮的边，山峰细节和白字竞争。改 Frosted（界面数值 24），拖过山脊，山体轮廓散开，白字到浅色天空处对比仍不够。仓库自带照片适用[单独的 Unsplash 许可](https://github.com/kwlck/liquid-glass-web/blob/a77866771c280eb3edfc108111a01541db6634dc/ASSETS.md)。
- 结论是采用实时 DOM 背景，给文字提供稳定底色。受控照片纹理能准确折射已知背景，覆盖不到任意滚动消息。

### 2. [IshiakiZ/liquid-glass-web · 5c38cd6](https://github.com/IshiakiZ/liquid-glass-web/tree/5c38cd6d74befdcdb9cad0033545bc34dc89d372)

- [本地 Optics](http://127.0.0.1:5194/IshiakiZ/#optics) 报告 Live refraction · Chromium。拖动长胶囊，从粗体标题经过字母表和彩色色带。中部字形稳定，左右两端字母弯曲，底部色带被挤压。关掉 Refraction 后重新观察。切换 Materials 比对风景上的 Regular、Clear、Tinted，滚动到 Controls，点击页面内 Do Not Disturb 模拟开关。
- Regular 在风景上保留大色块和清楚前景，最接近本机搜索框。Clear 在黑白斜线、密集图案上干扰小号文字。顶部浮栏在白底上的暗影比「系统设置」重。采用共同轮廓、选中反馈、聚焦和局部追光，削弱投影。三个样式是样例的分类，Apple 的基础材质变体为 Regular 和 Clear。

### 3. [jbbixler/liquid-glass · c32a649](https://github.com/jbbixler/liquid-glass/tree/c32a649024b1de44952c024ab14776a19a8abd9f)

- 从[本地 CSS 实验台](http://127.0.0.1:5194/jbbixler/liquid-glass-css.html) 点击 Open the playground，再选 Lines 和 Text。实验台的展示页含两张 Picsum 外部照片引用，可能产生网络请求。线条与文字测试为本地内容，Hulu 未引用这些图片或代码。
- 初始强度 34 px、模糊 2.5 px、色散 0.17，黑白水平线在上下沿形成醒目的蓝黄彩边，说明底层采样生效，但与 Apple 预览差异显著。点击 Frosted 后为 22 px、8 px、0.10。拖动浮层后，穿过控件的细线不再抢眼。切到密集英文背景，下层字形不可辨，前景仍锐利。保留散射，舍弃刻意的色散和持续波动。

## 从实验到实现

1. 以第一组的低折射和第二组的 Regular 为起点，用第三组密集文字验证。对照本机浅色界面，选择雾白底、短阴影、窄亮沿和局部取色。统一深色前景与强调蓝。接近的标准是可辨轮廓、背景色随滚动变化、原字形被散射且前景不变形。各样本参数不可直接互换。
2. 参考 [Kube 的曲面推导](https://kube.io/blog/liquid-glass-css-svg/) 和 [MDN 位移公式](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/feDisplacementMap)。以圆角矩形距离场估计边缘法线，RG 存水平与垂直位移。分量位移为 scale × (通道值 − 0.5)，sRGB 下约 128 为中性。位移图只含几何信息，SVG 只取背板。用短距离散射和浅底稳定文字区。
3. [MDN 背景滤镜](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter) 说明祖先如何建立采样边界。只解析出 url() 语法不能证明能渲染。参照 [WebKit 记录](https://bugs.webkit.org/show_bug.cgi?id=245510) 与 [Mozilla 记录](https://bugzilla.mozilla.org/show_bug.cgi?id=1961378) 对兼容性保持保守。若内容只有一张已知图，可比较 [Aave 的受控图层做法](https://aave.com/design/building-glass-for-the-web)。
4. Web 缺少系统合成器对窗口外环境、任意图层亮度与系统色调值的统一访问。区分本机观察与视觉近似。本轮未在 Safari、Firefox 或真机 iPhone 上做同等验证。

## Hulu 回看与复测

- 用侧栏的「外观」开关或「设置 → 外观」往返。经典版仍保留原有灰白与浅棕配色。实测切换不丢输入文字，保持打开的文件。外观保存在 React 状态内，刷新复位。
- 在 735 × 989 窗口上滚约 140 CSS 像素，蓝色气泡经过浮动输入栏。实测控件上沿出现局部蓝色，字形散开，输入内容、加号和麦克风清晰。与 Apple Park 预览相同的是背景取色和前景锐度。这里的壁纸为原创曲线，侧栏蓝色比本机系统设置更明显。生产版核对了主题切换前后的计算样式和画面，控制台没有警告或错误。
- 当前实现的几何折射带宽最多 12 px，SVG scale 为 21。设计值只供这个项目复查。输入栏静止时用 5 px 模糊和 158% 饱和度，离开底部时改为 8 px 和 145%，以减弱背后的字形。依据滚动位置切换，没有逐像素测量背景亮度。侧栏以 26 px 模糊稳定阅读。玻璃上追光随鼠标位置变化，按压时轻微缩放。
- 735 px 宽时，打开文件后同一份草稿从 22 px 自动增到 44 px，收起分栏恢复。1440 × 900 检查了文件编辑、源代码、Agent 四页和状态菜单。390 × 844 检查了底栏、心情、引用和生成。也点击过搜索、动态、点子、目标、空间、设置和模拟登录。窄屏测试使用浏览器视口，未更改用户系统设置来触发无障碍模式。
