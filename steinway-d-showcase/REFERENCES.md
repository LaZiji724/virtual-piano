# Concert Grand 275 建模依据

资料核查日期：2026-09-30。新版是综合多个真实钢琴资料建立的原创外观，不再限定 Steinway D。未借用仓库中旧钢琴的模型或材质。

## 外形与尺度

| 官方产品资料 | 长度 | 宽度 | 闭盖高度 | 用途 |
| --- | --- | --- | --- | --- |
| [Yamaha CFX](https://uk.yamaha.com/en/musical-instruments/pianos/products/grand-pianos/cfx-02/specs.html) | 275 cm | 160 cm | 103 cm | 长度、高度基准 |
| [Kawai SK-EX](https://www.kawai-global.com/product/sk-ex/) | 278 cm | 158 cm | 103 cm | 宽度基准及侧板、琴腿、脚轮形态对照 |
| [Bösendorfer 280VC](https://www.boesendorfer.com/ja/pianos/pianos/concert-grand-280VC) | 280 cm | 157 cm | 102 cm | 长宽比和侧面厚度交叉核查 |
| [Steinway Model D](https://www.steinway.com/pianos/steinway/grand/model-d/) | 274 cm | 156 cm | 此页面未列 | 核查音乐会三角钢琴的尺寸范围 |

- 新琴选择 275 × 158 × 103 cm；这些数值是设计选取，不代表某个品牌的完整制造尺寸。
- [Yamaha 官方俯视与侧视尺寸线图](https://www.yamaha.com/us/pianos/images/cfx.png)用于比对：宽大的键盘前段、右侧收腰开始位置、较长的左侧直线和圆润尾部。根据线图采样位置重新拟合贝塞尔曲线，再调整成原创轮廓；没有使用单张透视照片直接推算整体长宽比。
- [Yamaha CFX 官方外观照片](https://www.yamaha.com/us/pianos/images/cfx-new-latest-2.jpg)与 [Kawai SK-EX 官方照片](https://www.kawai-global.com/mgr/wp-content/uploads/2016/04/SK-EX_gallery_pc.jpg)用于检查琴键盖曲面、侧板高度过渡、琴盖开合与支撑、腿座及双脚轮。
- 琴框由曲线法线按恒定距离向内偏移，替代整体缩放得到的内轮廓，减少不均匀壁厚和前缘漂移。

## 键盘

- [DS Standard Foundation 的键盘研究](https://dsstandardfoundation.org/our-research/)给出传统 DS6.5 八度宽度 165.1 mm、完整键盘宽度约 1225.55 mm。
- [DreamPlay 制造商公布的标准键尺寸对照](https://www.dreamplaypianos.com/product-information)提供标准黑键顶部 9.5 mm、基部 12.7 mm。这里采用其标准尺寸对照，未采用该厂商的窄键盘尺寸。
- 模型使用 52 白键、36 黑键；白键节距 165.1 / 7 mm。黑键在两个、三个一组内适度错位，并据此生成相邻白键的后部开槽，而非把黑键简单堆在完整白色方块上。
- 白键可见长度 150 mm、黑键长度 95 mm、黑键露出高度 14 mm、键面离地 745 mm为外观匹配的建模取值，未找到这些品牌对上述局部尺寸的一致公开工程图。不能将这些取值标为制造商认证尺寸。

## 构造及复现边界

[Yamaha CF Series](https://usa.yamaha.com/products/musical_instruments/pianos/premium_pianos/cf_series/cf-series.html)和 Kawai 官方资料用于核查木质音板、铸铁板、铜绕低音弦、交叉弦列及黄铜双脚轮等可见构造。内部弦组、桥位和支撑肋采用原创排列，共 228 根弦；不是任一品牌的调律弦列或生产图纸。

开盖 36°、可见琴体壁厚、谱架、踏板和腿座尺寸由照片对照与结构接触校验确定。照片没有给出精确尺寸的部件均为估计值。所有几何以米为单位；`src/spec.js` 集中保存尺寸基准，网格实测由 `npm run verify` 检查。
