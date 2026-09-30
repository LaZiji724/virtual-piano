# Concert Grand 275 · 独立三维钢琴展示

新版综合 Yamaha CFX、Kawai SK-EX、Bösendorfer 280VC 等官方资料重做琴身轮廓与键盘比例，采用原创无品牌造型。目录沿用最初的 `steinway-d-showcase` 名称以保持现有打开路径；页面、模型和尺寸依据已不再绑定 Steinway。

模型、材质、舞台及工具均在本目录内独立制作，没有引用 `piano-studio-mac-migration` 的模型、材质或运行代码。

## 打开与操作

- 直接双击 `index.html` 可离线打开，所有运行资源已包含在本目录的 `showcase.js` 中，无需联网。
- macOS 双击 `start.command` 打开本地服务与浏览器，默认地址为 `http://127.0.0.1:4178`。需要 Node.js；端口被占用时关闭原服务，或用 `PORT=4180 npm start`。
- 拖动旋转，滚轮缩放，右键平移。整体、键盘、内部、踏板四个按钮切换视角；复位按钮或画布获得焦点后的 Home 键恢复整体视角。

首次构建：在本目录运行 `npm install`，然后 `npm run build`。使用 Three.js 0.170.0 与 esbuild；浏览器运行时不依赖 npm 或原钢琴项目。

## 模型与画面

琴体基准 275 × 158 cm，闭盖高度设计基准 103 cm；完整 88 键、约 122.6 cm 的键盘、上窄下宽的黑键、弧形键盖与侧板、独立三踏板、琴腿和双脚轮。内部有木质音板、带开孔的铸铁板、琴桥、228 根分组铜弦/钢弦、调音钉和制音器。

漆面使用非金属清漆材质；琴盖内侧与地板使用互相隔离的平面反射通道，避免递归反射。音乐厅舞台包含木地板、声学墙板、柔和主光和轮廓光。像素比上限 1.5；静态阴影仅在初始化生成，琴弦等重复零件实例化。

本轮仅展示，琴盖固定打开，无声音、弹奏、MIDI 或录制。几何是外观与可见结构复现，局部尺寸和内部结构包含明确的建模估计；见 [REFERENCES.md](REFERENCES.md)。

## 代码与验收

- `src/spec.js`：统一尺寸与键盘排列。
- `src/piano.js` / `geometry.js` / `materials.js`：独立钢琴模型和材质。
- `src/stage.js` / `main.js`：舞台、反射、相机和观看操作。

先启动 `npm run serve`，另一个终端运行 `npm run verify`。默认使用 `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`，其他 Chromium 可通过 `CHROME_PATH` 指定；也支持 `SHOWCASE_URL` 和 `npm run verify -- --headed`。

验收覆盖实际网格尺寸、键数、有限几何、四个视角按钮、旋转/缩放/复位、机身与地面相机边界、手机控制布局、离线 `file://` 打开，以及 1440 × 900、像素比 1.5 下的十秒旋转性能。保存八个展示角度、无遮盖俯视比例图和手机截图到 `shots/`，原始结果到 `verification.json`；这些临时产物不进入 Git。

`VALIDATION.md` 记录最终机器实测与视觉检查边界。主流其他浏览器、其他 GPU 和真手机需要各自验证，不能由当前机器的测试代替。
