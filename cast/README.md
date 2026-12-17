# cast/ — 完整角色

一个角色一个文件。`play.js` 不包含任何角色的绘制代码，只读取 `cast/index.js`（`npm run build` 根据本目录自动生成）。

## 加一个角色

1. 复制 `_template.js` 为 `cast/你的名字.js`。文件名只决定工坊里的先后顺序，数字前缀（如 `03-`）可以排到前面。
2. 改 `id`、`name`，在 `piece` 里画像。
3. `npm run build`，产物是 `dist/paper-christmas-play.html`。
4. 发布：把生成的 `dist/paper-christmas-play.html` 放到任意静态托管（GitHub Pages、Vercel、Netlify 等）即可。

不用改 `play.js`、`play.html` 或其他任何文件。

## 角色文件要提供什么

默认导出一个对象：

| 字段 | 必填 | 作用 |
|---|---|---|
| `id` | 是 | 唯一标识。存档靠它认出角色，发布后不要再改。 |
| `name` | 是 | 工坊和角色栏里显示的名字。 |
| `scale` | 是 | 放到广场时的默认大小（1 = 画出来的大小）。 |
| `home` | 否 | `{ x, z, yaw }`：第一次打开页面时它站在这里。不写就只在工坊里放置后才出现。 |
| `icon` | 否 | `() => [pts, paint]`，工坊图标和预览用的平面图。默认用 `piece`。 |
| `build` | 是 | `(H, { x, z, yaw, scale }) => { h, card }`，在广场上把它立起来。`flatCharacter` 自动提供。 |

## 两种做法

- **一张平面纸片**（抱熊女孩、模板）：`flatCharacter({ ..., piece })`。`piece` 返回 `[pts, paint]`，用 `drawnPiece` 画。所有填充的部分要相连（一张卡一个剪影）；`ink(颜色)` 是一层剪纸，`ink(颜色, 'print')` 是平印细节。
- **多层立体纸模**（纸艺主角）：自己写 `build`，参考 `01-paper.js`。

坐标：x 以 0 为中心，y 从 0（脚底）向上，小人约 5.5 高。颜色用 `pieces.js` 里的 `C`。

## 注意

- `home` 只对第一次打开页面和旧存档生效；已经玩过的人从工坊里放置。
- 删掉角色文件并重新打包后，存档里这个角色的小人也会消失。
- `_` 开头的文件是辅助，不会被当成角色。
