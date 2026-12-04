# Game 实机风格入口

`src/game.ts` 与 `src/components/game/` 是独立入口，固定使用游戏界面里的灰与黄，
不随页面 `data-theme` 翻转。它和主入口是两套东西，不从 `src/index.ts` 导出。

```ts
import { RoundedButton, ItemCard } from "endfield-ui/game";
import "endfield-ui/styles.css";
```

## 素材边界

本库不包含任何官方图片、Logo、立绘或字体文件。

Game 组件：

- 布局、尺寸、圆角、切角、配色、动效按终末地游戏界面整理；
- 纹理、噪点、背景、标志用原创 CSS 渐变 / `data:` SVG 占位；
- 需要真实素材的组件留 `src` / `icon` prop，由使用方自己提供；
- 不内置任何官方 Logo、立绘、字体。

## 配色

Game 组件不读主主题的 `--ef-surface` / `--ef-action`，而是在自己的 scoped 样式里
定义一组固定变量（放在 `src/components/game/` 下的共享 `.scss` 或组件文件内）：

| 变量 | 用途 |
| --- | --- |
| `--ef-game-panel` | 深灰面板底 |
| `--ef-game-panel-raised` | 抬起一档的面板 |
| `--ef-game-line` | 分隔线 |
| `--ef-game-ink` | 主文字 |
| `--ef-game-ink-muted` | 次要文字 |
| `--ef-game-accent` | 游戏黄 |
| `--ef-game-accent-ink` | 黄底上的字 |
| `--ef-game-rarity-1..4` | 稀有度 |

这些变量只用于 Game 组件，不污染主令牌。

## 测试

- 每个组件一个 demo 与 test；demo 里的图片全部是占位。
- 测试只验证结构与交互，不依赖真实图片。
- 不给 Game 组件做主题切换；它们的“主题”就是游戏本身。
