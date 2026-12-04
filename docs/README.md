# 文档索引

| 文件 | 给谁看 | 内容 |
| --- | --- | --- |
| [GUIDE.md](./GUIDE.md) | 写组件的人 | 文件结构、Vue API、样式、注释、测试、验收清单 |
| [COMPONENTS.md](./COMPONENTS.md) | 维护与查阅的人 | 全部组件、类别、公开入口 |
| [DESIGN_TOKENS.md](./DESIGN_TOKENS.md) | 换主题、做视觉的人 | 每个设计令牌的值、用途、反色带原理 |
| [GAME.md](./GAME.md) | 做 Game 入口的人 | 官方素材边界、占位策略、固定配色 |
| [QUALITY.md](./QUALITY.md) | 验收的人 | 测试、构建、包与组件墙的当前状态 |
| [PARITY_AUDIT.md](./PARITY_AUDIT.md) | 修缺的人 | 160 个组件的逐项差距、严重度与参考证据 |
| [PARITY_AUDIT_R2.md](./PARITY_AUDIT_R2.md) | 复核的人 | 第二轮回归清单、剩余差距与修复批次建议 |

## 代码在哪

```
src/components/<类别>/<Name>.vue        组件
src/components/<类别>/<Name>.demo.vue   演示（自动出现在 6106）
src/components/<类别>/<Name>.test.ts    测试
src/styles/_tokens.scss                 设计令牌唯一来源
src/styles/_mixins.scss                 焦点环、切角、斜纹等画法
src/composables/                        主题、受控状态、表单上下文
scripts/                                索引、CSS、完整性审查
```

## 一句话原则

纸与墨是主体，颜色是信号；形状有含义；中文负责阅读，英文负责结构；
动得短、动得硬；一个组件一个文件，加删只动一处。
