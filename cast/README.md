# cast/ — 完整角色

一个角色一个文件。`play.js` 不包含任何角色的绘制代码，只读取 `cast/index.js`（`npm run build` 根据本目录自动生成）。

角色文件可以是两种：

- `*.js`：用代码画（多层纸模，或 `flatCharacter` 平面纸片）。
- `*.json`：画法文件（`kind: "drawing"`），只含数据、不含代码。`npm run build` 会把它当作 `makeDrawing(parseDrawing(...))` 收入 `cast/index.js`，和工坊里上传的 `.json` 角色走同一套绘制与校验。

## 加一个角色

1. 代码角色：复制 `_template.js` 为 `cast/你的名字.js`，改 `id`、`name`，在 `piece` 里画像。
2. JSON 角色：把画法 `.json` 文件直接放进 `cast/`（可从工坊「导出角色」得到，格式见下）。
3. `npm run build`，产物是 `dist/paper-christmas-play.html`。
4. 发布：把生成的 `dist/paper-christmas-play.html` 放到任意静态托管（GitHub Pages、Vercel、Netlify 等）即可。

文件名只决定工坊里的先后顺序，数字前缀（如 `05-`）可以排到前面。不用改 `play.js`、`play.html` 或其他文件。

## 本地版与在线版

`npm run build` 打出的是本地版，包含 `cast/` 里的全部角色。`npm run build -- --online` 打出的是发布用的版本，不含 `build.mjs` 顶部 `ONLINE_SKIP` 里列出的文件（目前为空），产物在 `dist/online/`。两种打包都不会动对方的角色列表。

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

- **一张平面纸片**（抱兔女孩，即 `05-bunny.json`）：`flatCharacter({ ..., piece })`。`piece` 返回 `[pts, paint]`，用 `drawnPiece` 画。所有填充的部分要相连（一张卡一个剪影）；`ink(颜色)` 是一层剪纸，`ink(颜色, 'print')` 是平印细节。
- **多层立体纸模**：自己写 `build`。旧影片页用的 纸艺主角 模型已移到 `film/paper.js`，只给 `scene.js` 用，不再属于本目录的角色。

坐标：x 以 0 为中心，y 从 0（脚底）向上，小人约 5.5 高。颜色用 `pieces.js` 里的 `C`。

## 注意

- `home` 只对第一次打开页面和旧存档生效；已经玩过的人从工坊里放置。
- 删掉角色文件并重新打包后，存档里这个角色的小人也会消失。
- `_` 开头的文件是辅助，不会被当成角色。

## 上传格式（工坊里的「上传角色文件」）

访客在页面里上传的是 `.json` 文件，只含数据、不含代码，页面用 `_person.js` 把它画成纸人。上限 64 KB，每个浏览器最多 12 个，存在浏览器的 localStorage 里（键 `paper-christmas-uploads-v1`）。

| 字段 | 必填 | 取值 |
|---|---|---|
| `id` | 是 | 字母、数字、下划线、连字符，最多 32 个字符，以字母或数字开头；不能和内置角色相同 |
| `name` | 是 | 显示名字，最多 12 个字符 |
| `scale` | 否 | 0.6–1.6，默认 1.1 |
| `skin` `hair` `top` `trim` `straps` `bottom` `legs` `shoes` | 否 | `#RRGGBB` 颜色 |
| `hairStyle` | 否 | `tied` / `long` / `bob` / `bun` |
| `fringe` | 否 | `middle` / `side` / `bangs` |
| `topStyle` | 否 | `tee` / `shirt` / `sweater` |
| `bottomStyle` | 否 | `skirt` / `trousers` |
| `pose` | 否 | `down` / `chin` |
| `glasses` `necklace` `ring` `flowers` | 否 | `true` / `false` |

未知字段会被忽略；任何一项不合法，整个文件都会被拒绝并提示原因。工坊里的「下载模板」给出一个可以照着改的完整例子，模板原文在 `_upload.js`。

## 画法文件（工坊里的「导出角色」/ `cast/*.json`）

平面角色（`flatCharacter` 写的角色，以及本目录直接放入的 `*.json` 角色）可以在工坊里点「导出角色」存成 `.json`。它不是代码，是画这个角色时每一步 Canvas 调用的记录，所以换一个浏览器、换一台机器、甚至换到没有这个角色源码的页面，上传同一个文件都能画出同样的纸片。多层立体纸模不是一个平面剪影，没有导出按钮。

- 上限 256 KB，最多 6000 步，同样存在 `paper-christmas-uploads-v1`，最多 12 个。
- 导入后走和内置角色一样的流程：选项、预览、放到广场、删除、刷新恢复都不变；`_draw.js` 重新追踪剪影并印刷，不执行任何代码。
- `id` 同样不能和内置角色重复。所以在本页导出的角色不能按原 id 再导回同一个页面（会提示换一个 id），但放到 `cast/` 里打包进页面后，它就是内置角色了。
- 上限 256 KB 是 JSON 文本大小；颜色只接受 `#RGB` / `#RRGGBB` / `rgba()` 这类写法，路径只接受 SVG path 字符，出现别的字符整份文件被拒。

| 字段 | 必填 | 取值 |
|---|---|---|
| `kind` | 是 | 固定 `drawing` |
| `id` `name` `scale` | 是 | 同人物模板的规则（`scale` 这里允许 0.3–3） |
| `home` | 否 | `{ x, z, yaw }`，首次打开页面时的站位（数字） |
| `w` `h` | 是 | 0.5–16，角色画布尺寸（世界单位） |
| `res` | 是 | 16–320，且 `w × res`、`h × res` 不超过 4096 |
| `simplify` `finish` `layered` `layer` | 否 | 原样传给 `drawnPiece` 的参数 |
| `ops` | 是 | 画法步骤数组，每步是 `[方法名, ...参数]`，例如 `["fill", {"c":"#ffcfb2","how":"layer"}, "M…"]` |
