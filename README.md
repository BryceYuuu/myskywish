<div align="center">

# 灵感星球 &nbsp; My Sky Wish

**如果今晚有一盏灯飘过你的城市，你希望里面写着什么？**

[现在去放一盏灯](https://myskywish.com/)　 ·　[看 60 秒短片](https://bryceyuuu.github.io/myskywish/)　 ·　[English](README.en.md)

[![一双戴着红手套的手将愿望灯送上夜空。点击观看 60 秒宣传片](docs/media/lantern.webp)](https://bryceyuuu.github.io/myskywish/)

<sub>《My Sky Wish》 · 01:00 · Bryce Yu　 /　<a href="docs/media/myskywish.mp4">MP4 原声版</a></sub>

</div>

有些话，发给熟人太郑重，留在备忘录里又有点可惜。

在灵感星球，你可以把它写进一盏孔明灯，选一座城，轻轻放手。也可以在别人的灯前停一会儿。有人想开一家深夜书店，有人正为第一场面试紧张。也许你刚好知道，该回一句什么。

**[选一座城市出发 →](https://myskywish.com/city-3d)**　234 座城市，共享一片天空。

## 你可以从这里开始

### [南京　·　秦淮灯影 ↗](https://myskywish.com/city-3d/cn-nanjing)

等画舫从桥洞里驶出来，看河面上的灯火被船头轻轻推开。

[![南京的画舫、石拱桥和秦淮河两岸的茶楼](docs/media/cn-nanjing.jpg)](https://myskywish.com/city-3d/cn-nanjing)

### [爱丁堡　·　王子街 ↗](https://myskywish.com/city-3d/gb-edinburgh)

沿着钟楼往街道深处看。远处的石墙还沐着日光，街角的窗子已经亮了起来。

[![爱丁堡王子街的巴尔莫勒尔钟楼与层层石砌街屋](docs/media/gb-edinburgh.jpg)](https://myskywish.com/city-3d/gb-edinburgh)

### [上海　·　黄浦江落日 ↗](https://myskywish.com/city-3d/cn-shanghai)

把视线放低一点，江心那艘小船，正从整座城市的倒影里经过。

[![黄浦江上的游船与夕阳中的陆家嘴天际线](docs/media/cn-shanghai.jpg)](https://myskywish.com/city-3d/cn-shanghai)

<sub>三张均为游戏实机画面。地图数据 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · 地形 [Mapzen Terrain](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) · [完整署名](THIRD_PARTY.md)</sub>

---

## 从一份地图到一座会呼吸的城市

网站使用 Next.js App Router、React 和 TypeScript。地球与城市视图结合 Three.js、React Three Fiber 和 MapLibre GL JS。想从源码里找一艘船，可以从[南京画舫](src/components/city3d/nanjing/boats.tsx)开始。

| 阶段 | 实现与入口 |
| --- | --- |
| 取景 | [城市目录](src/lib/city3d-catalog.json)给出 234 个中心点、地形采样和地标。进入场景时，[开场构图](src/components/city3d/opening-composition.ts)决定镜头如何取景。 |
| 数据打包 | [C3D1](scripts/pack-city-maps.ts)分离路径长度、坐标和建筑属性后压缩。[DEM1](src/lib/city-terrain-codec.ts)用相邻采样预测高度，按 16 位可逆残差重建地形。[纹理解码](src/lib/city-texture-codec.ts)还原 RGBA8 像素。 |
| 城市几何 | [几何 Worker](src/components/city3d/city-geometry.worker.ts)分批传回路径、建筑缓冲区与地形。支持 OffscreenCanvas 的环境还可在 Worker 中绘制地表，使用可转移对象交给主线程。 |
| 建筑与光 | [王子街立面](src/components/city3d/landmarks/princes-street.ts)、[秦淮河岸](src/components/city3d/nanjing/waterfront.ts)、[黄浦江倒影](src/components/city3d/huangpu-reflection.tsx)各自处理地域细节。[天空](src/components/city3d/city-sky.ts)和[窗玻璃](src/components/city3d/window-glass.ts)独立着色。 |
| 动态与负载 | [航线与行程](src/components/city3d/living/itineraries.ts)控制场景的活动范围。[移动端分辨率](src/components/city3d/mobile-resolution.ts)和 [2D 浮城](src/components/globe/floating-city.ts)照顾不同设备。 |
| 资源缓存 | [城市缓存](src/lib/city-cache.ts)只收录带版本的公开资源包，预算为 24 MiB，单个文件上限 4 MiB。地图、地形、纹理分别更新，减少重复下载。 |
| 愿望和回应 | [服务端](src/lib/server/)按环境选择本地演示或 Supabase。[数据库迁移](supabase/migrations/)定义正式数据结构，通知、审核和发布由服务端处理。 |

### 本地运行

使用 Node.js 24 和 npm。仓库包含地图和美术素材，首次克隆需要一些时间。

```sh
git clone --depth 1 https://github.com/BryceYuuu/myskywish.git
cd myskywish
npm ci
cp .env.example .env.local
npm run dev -- --port 3002
```

打开 [本地首页](http://127.0.0.1:3002) 或 [南京](http://127.0.0.1:3002/city-3d/cn-nanjing)。默认演示模式使用本机 SQLite，数据位于 `.data/demo.sqlite`。本地体验无需云服务密钥。在线底图和部分地形图层需要联网。

### 构建与验证

```sh
npm run typecheck
npm test
npm run report:city3d
npm run build
npm start -- --port 3002
```

构建前会自动打包地图、地形、纹理和几何 Worker。生成目录 `public/assets/city3d/packed/` 已从 Git 排除。设置 `SKIP_BUILD_CACHE=1` 可以关闭 Turbopack 的构建磁盘缓存。

要区分首次进入和城市切换耗时，进入城市后在浏览器控制台执行以下代码。记录来自[当前页面的 User Timing](src/lib/city-performance.ts)，包含重试和失败状态。

```js
console.table(performance.getEntriesByType('measure')
  .filter(entry => entry.name.startsWith('city3d:'))
  .map(entry => entry.detail))
```

### 自行部署

请在自己的环境中配置 [环境变量](.env.example)，正式模式使用 `APP_MODE=live`、独立的 Supabase 项目及 HTTPS 来源地址。按顺序运行数据库迁移，用 `npm run setup:check` 检查配置。邮件、验证码和机器审核需另行接入。请勿把密钥、真实用户数据、日志或数据库快照提交到 Git。

默认从同源请求城市资源。若启用自有 CDN，请先替换 [构建配置](next.config.ts)、[客户端白名单](src/lib/city-cdn.ts)、[检查脚本](scripts/check-city-cdn.mjs)及相关测试中的示例域名，核对 CORS 和文件版本。

## 作者与许可

**[Bryce Yu](https://github.com/BryceYuuu)**　·　[灵感星球官网](https://myskywish.com/)

原创程序代码采用 [GNU AGPL-3.0-only](LICENSE)。如果你修改程序并作为网络服务提供给用户，请在界面显著位置向这些用户免费提供运行版本的对应源码。公开版本的导航栏有 GitHub 入口，构建时通过 `NEXT_PUBLIC_SOURCE_URL` 指向你实际部署版本的源码。

地图、字体、音频、美术、影片和品牌分别适用[素材与第三方说明](THIRD_PARTY.md)。欢迎通过 Issue 或 Pull Request 分享改进，请先移除个人信息和凭据。
