# 设计令牌

所有令牌都在 `src/styles/_tokens.scss` 里，组件只读 `var(--ef-*)`。
这份文档解释每个名字管什么，方便接手时快速找值、换主题、做暗色适配。

## 1. 面与墨

| 令牌 | 亮色 | 暗色 | 用在哪 |
| --- | --- | --- | --- |
| `--ef-surface` | `#ffffff` | `#141414` | 页面底、卡片底 |
| `--ef-surface-raised` | `#fafafa` | `#1f1f1f` | 抬起的面板、浮层 |
| `--ef-surface-sunken` | `#f2f2f2` | `#000000` | 凹陷底：输入框、工具栏 |
| `--ef-surface-muted` | `#e6e6e6` | `#282828` | 悬停、选中的浅块 |
| `--ef-surface-inverse` | `#191919` | `#fafafa` | 反色带底 |
| `--ef-ink` | `#191919` | `#fafafa` | 正文 |
| `--ef-ink-secondary` | `#626262` | `#b3b3b3` | 次要说明 |
| `--ef-ink-tertiary` | `#8a8a8a` | `#8a8a8a` | 占位、三级信息 |
| `--ef-ink-disabled` | `#b3b3b3` | `#626262` | 禁用文字 |
| `--ef-ink-inverse` | `#ffffff` | `#191919` | 反色带上的字 |

线：`--ef-line` 普通分隔，`--ef-line-strong` 强分隔（输入框底线、标签描边）。

## 2. 信号黄

| 令牌 | 值 | 用在哪 |
| --- | --- | --- |
| `--ef-action` | `#fffa00` | 一屏最重要的动作、选中指示 |
| `--ef-action-pressed` | `#eeea00` | 按下 |
| `--ef-on-action` | `#191919` | 黄底上的字 |
| `--ef-accent-ink` | `#6b5d00` | 浅色面上的强调文字 |
| `--ef-accent-ink-inverse` | 亮 `#fffa00` / 暗 `#6b5d00` | 反色带上的强调文字 |

## 3. 控件与按钮

| 令牌 | 亮色 | 暗色 | 用在哪 |
| --- | --- | --- | --- |
| `--ef-control` | `#383838` | `#383838` | 深色实心控件 |
| `--ef-button` | `#383838` | `rgb(255 255 255 / .2)` | 按钮底 |
| `--ef-button-hover` | `#484848` | `rgb(255 255 255 / .3)` | 按钮悬停 |
| `--ef-button-pressed` | `#282828` | `rgb(255 255 255 / .15)` | 按钮按下 |
| `--ef-on-button` | `#eeeeee` | `#d9d9d9` | 按钮字 |
| `--ef-disabled` | `#b3b3b3` | `#282828` | 禁用底 |
| `--ef-on-disabled` | `#626262` | `#626262` | 禁用字 |

亮色的按钮是实心深灰；暗色是半透明白，这是终末地设计里刻意的两套画法。

## 4. 状态与角色色

| 令牌 | 亮色 | 暗色 | 含义 |
| --- | --- | --- | --- |
| `--ef-danger` | `#de0909` | `#f74040` | 错误、危险文字 |
| `--ef-success` | `#007f43` | `#00d872` | 成功 |
| `--ef-warning` | `#b74e00` | `#fc6c00` | 警告 |
| `--ef-info` | `#25759f` | `#2d8fc2` | 信息 |
| `--ef-notice` | `#fc6c00` | 同左 | 角标、提醒 |
| `--ef-gain` | `#bce41d` | 同左 | 增益 |
| `--ef-data` | `#2a84b4` | 同左 | 数据图 |
| `--ef-region` | `#06a2a2` | 同左 | 区域 |
| `--ef-alert` | `#f62a2a` | 同左 | 危险标记 |
| `--ef-alert-fill` | `#de0909` | 同左 | 危险按钮底 |
| `--ef-confirm` | `#00d872` | 同左 | 确认 |
| `--ef-special` | `#904ef0` | 同左 | 特殊 |

稀有度：`--ef-rarity-1` 到 `--ef-rarity-4`（蓝、紫、金、橙）。
印刷原色：`--ef-reg-magenta`、`--ef-reg-cyan`、`--ef-reg-yellow`。

## 5. 字体与字阶

| 令牌 | 值 | 用途 |
| --- | --- | --- |
| `--ef-font-sans` | HarmonyOS / Noto / PingFang / 雅黑 | 正文中文 |
| `--ef-font-display` | Archivo / Montserrat | 大标题 |
| `--ef-font-latin` | Outfit / Urbanist | 英文标题 |
| `--ef-font-tech` | Space Grotesk | 数据、标签、结构字 |
| `--ef-font-mono` | JetBrains Mono / Consolas | 代码、编号 |

字阶：`--ef-text-micro` 10px、`xs` 12、`sm` 14、`base` 16、`lg` 20、`xl` 24、
`2xl` 32、`3xl` 40、`4xl` 52、`5xl` 72、`6xl` 96。

中文负责阅读，英文负责结构：结构字通常 `font-family: var(--ef-font-tech)` +
`text-transform: uppercase` + `letter-spacing: .05em`。

## 6. 形状、阴影、动效

- 圆角：`--ef-radius-xs` 2px、`sm` 4px、`md` 6px。默认直角，圆角是例外。
- 阴影：`--ef-shadow-xs/sm/md/lg` 都是无偏移的柔光；`--ef-shadow-rail` 给侧轨。
- 动效：`--ef-duration-instant` 50ms、`fast` 200、`base` 300、`slow` 400、`slower` 600；
  缓动 `--ef-ease-standard/emphasis/exit`；浮层位移 `--ef-motion-shift` 4px。
- 切角：`--ef-cut-sm` 6px、`md` 10px、`lg` 16px；斜纹格 `--ef-hatch-size` 6px。

## 7. 层级

`--ef-z-float` 100、`--ef-z-nav` 200、`--ef-z-overlay` 300、`--ef-z-toast` 400、
`--ef-z-loader` 1000。

## 8. 反色带怎么工作

1. `:root` 与 `[data-theme="dark"]` 各自准备一份 `--ef-x-*`（“反面”的备用值）。
2. 直接包住 `[data-theme="inverse"]` 的父元素，用 `:has(> …)` 把当前主题的
   surface / ink / accent 换算成反面，写进 `--ef-x-*`。
3. `[data-theme="inverse"]` 再把 `--ef-*` 指向这些 `--ef-x-*`。

所以反色带不需要知道自己在亮页还是暗页，里面的组件也不需要写第二套样式。
嵌套的反色带只翻一次，不会翻回去。

## 9. 改主题色要注意什么

只换 `--ef-action` 不够：`--ef-accent-ink` 是它在浅色面上的文字版本，
`--ef-accent-ink-inverse` 是它在反色带上的版本。三个一起换，并确认对比度：

- 黄底上的字至少 4.5:1；
- 强调文字压在 `surface` 上至少 4.5:1；
- 焦点环在两种底色上都看得见。

每个组件的取值都以 `src/styles/_tokens.scss` 和 [COMPONENTS.md](./COMPONENTS.md) 为准；不要在组件里写第二份硬编码值。
