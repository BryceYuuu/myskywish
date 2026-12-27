<div align="center">

# MySkyWish · 灵感星球

**今晚，你想把哪句话写进一盏灯里？**  
*What would you write on a sky lantern tonight?*

从 234 座城市里选一座，写下愿望，让一盏孔明灯带它升空。  
也可以点开一盏路过的灯，给远方的陌生人回一句话。

Choose one of 234 cities, write a wish and send it into the night sky on a lantern.  
Or open a lantern drifting by and leave a few words for the stranger who lit it.

**[去放一盏灯 · Play MySkyWish ↗](https://myskywish.com/)**　 ·　[234 城目录 · City Atlas](https://myskywish.com/city-3d)　 ·　[60 秒短片 · Short Film](https://bryceyuuu.github.io/myskywish/)　 ·　[English README](README.en.md)

[![观看 60 秒短片 · Watch the 60-second MySkyWish film](docs/media/poster.jpg)](https://bryceyuuu.github.io/myskywish/)

</div>

---

## 实机画面 · In-game captures

### 放飞孔明灯 · Sky lantern

[![在 3D 城市夜空放飞孔明灯 · Releasing a glowing sky lantern](docs/media/lantern.webp)](https://myskywish.com/)

### 南京 · Nanjing

[![南京秦淮河的画舫与石拱桥 · A painted boat on the Qinhuai River at dusk](docs/media/cn-nanjing.jpg)](https://myskywish.com/city-3d/cn-nanjing)

等画舫从桥洞里驶出来，看船头轻轻推开一河灯影。  
Watch a painted boat slip under the bridge and part the reflections on the Qinhuai.

### 爱丁堡 · Edinburgh

[![爱丁堡王子街与钟楼 · Princes Street and the Balmoral clock tower](docs/media/gb-edinburgh.jpg)](https://myskywish.com/city-3d/gb-edinburgh)

沿着钟楼望向王子街，石墙上还有余晖，街角的窗子已经亮了。  
Look down Princes Street from the clock tower. The first windows glow while the stone still catches the sun.

### 上海 · Shanghai

[![上海黄浦江落日 · A riverboat beneath the Shanghai skyline at sunset](docs/media/cn-shanghai.jpg)](https://myskywish.com/city-3d/cn-shanghai)

日落时，黄浦江上的一艘小船正从整座城市的倒影里经过。  
At sunset, a little boat crosses the reflection of the entire Shanghai skyline.

<sub>游戏实机画面 · In-game captures · [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Mapzen Terrain](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) · [完整署名 · Credits](THIRD_PARTY.md)</sub>

---

## 规模与可复现资源指标 · Scale & reproducible metrics

以下数据全部来自当前仓库文件与运行时预算配置，可在本地克隆后直接复验：

| 指标 · Metric | 实测值 · Measured value | 源码 / 复验方式 · Source / Repro |
| :--- | :--- | :--- |
| 3D 城市覆盖 · 3D cities | **234 座**（大中华区 88 座 + 海外 146 座） | [city3d-catalog.json](src/lib/city3d-catalog.json) |
| 原始城市矢量 JSON · Raw city JSON | 236 文件，总计 520.66 MiB，中位数 **2,459.7 KiB**/城 | `public/assets/city3d/*.json` |
| `C3D1` 无损二进制打包 · Lossless map pack | 构建期自动压缩并做无损回环校验 | 运行 `npx tsx scripts/pack-city-maps.ts --compare` 输出全量压缩对比 |
| `DEM1` 无损地形高度场 · Terrain heightfield | 236 文件，总计 26.81 MiB，中位数 **102.7 KiB**/城（10.5–512.0 KiB） | [city-terrain-codec.ts](src/lib/city-terrain-codec.ts) |
| 地表掩码与街巷二进制 · Surfaces & lanes | 地表 233 文件（中位数 **367.6 KiB**），街巷 226 文件（中位数 **3.8 KiB**） | `public/assets/city3d/surfaces/`、`lanes/` |
| 城市夜景首屏海报 · City posters (WebP) | 472 张（横/竖屏），中位数 **67.2 KiB**；雪夜海报 470 张，中位数 **46.1 KiB** | `public/assets/city3d/posters/`、`snow-night/` |
| 客户端版本化缓存预算 · Client cache budget | 总上限 **24 MiB**、单文件上限 **4 MiB**、最多 6 城 + 共享材质、600 ms 本地读取兜底 | [city-cache.ts](src/lib/city-cache.ts) |
| 几何构建线程 · Geometry worker | 独立 Web Worker 分批 Transferable 传递 + `OffscreenCanvas` 离屏绘制地表 | [city-geometry.worker.ts](src/components/city3d/city-geometry.worker.ts) |

---

## 从地图到城市 · How a city comes to life

MySkyWish 使用 Next.js App Router、React 和 TypeScript。Three.js、React Three Fiber 和 MapLibre GL JS 负责呈现地球、地图和城市。想从一艘船读懂这套系统，可以先看看[南京画舫](src/components/city3d/nanjing/boats.tsx)。

MySkyWish uses the Next.js App Router, React and TypeScript. Three.js, React Three Fiber and MapLibre GL JS render the globe, maps and city scenes. For a small piece of the world you can explore in code, start with a [painted boat on the Qinhuai River](src/components/city3d/nanjing/boats.tsx).

### 01　取景 · Framing the city

[城市目录](src/lib/city3d-catalog.json)记录了 234 座城市的中心坐标（`[latitude, longitude]`）、地形采样网格和地标。[开场构图](src/components/city3d/opening-composition.ts)决定了进入每座城市时，镜头对准哪里。

The [city catalog](src/lib/city3d-catalog.json) defines the center (`[latitude, longitude]`), terrain sampling grid and landmarks for each of the 234 cities. The [opening camera composition](src/components/city3d/opening-composition.ts) determines what you see when you arrive.

### 02　地图与地形 · Maps and terrain

[C3D1](scripts/pack-city-maps.ts) 将路径长度、坐标和建筑属性分开存放，再一起压缩。[DEM1](src/lib/city-terrain-codec.ts) 根据相邻采样点预测高度，用 16 位差值无损还原地形。[纹理编码](src/lib/city-texture-codec.ts)将像素按窄条排列以便压缩，解码后恢复原始 RGBA8 数据。

[C3D1](scripts/pack-city-maps.ts) groups path lengths, coordinates and building attributes separately before compression. [DEM1](src/lib/city-terrain-codec.ts) predicts elevation from neighboring samples and stores 16-bit differences to reconstruct the terrain exactly. The [texture codec](src/lib/city-texture-codec.ts) arranges pixels in narrow strips for compression and restores the original RGBA8 data on decode.

### 03　几何生成 · Building geometry

[几何 Worker](src/components/city3d/city-geometry.worker.ts) 分批把路径、建筑和地形数据移交给主线程。浏览器支持 `OffscreenCanvas` 时，Worker 还会绘制地表，再把位图传回主线程。

The [geometry worker](src/components/city3d/city-geometry.worker.ts) transfers buffers for paths, buildings and terrain to the main thread in batches. On browsers that support `OffscreenCanvas`, the worker also paints the ground and transfers the resulting bitmaps.

### 04　建筑与光影 · Architecture and light

从[爱丁堡王子街的立面](src/components/city3d/landmarks/princes-street.ts)、[南京秦淮河岸](src/components/city3d/nanjing/waterfront.ts)到[上海黄浦江的倒影](src/components/city3d/huangpu-reflection.tsx)，每处街景都有独立的实现。[天空](src/components/city3d/city-sky.ts)和[窗玻璃](src/components/city3d/window-glass.ts)分别着色。

Explore the code behind [the façades of Princes Street in Edinburgh](src/components/city3d/landmarks/princes-street.ts), [Nanjing’s Qinhuai waterfront](src/components/city3d/nanjing/waterfront.ts) and [the reflections on Shanghai’s Huangpu River](src/components/city3d/huangpu-reflection.tsx). The [sky](src/components/city3d/city-sky.ts) and [window glass](src/components/city3d/window-glass.ts) use separate shading logic.

### 05　动态与设备适配 · Motion and device support

[场景路线](src/components/city3d/living/itineraries.ts)控制动态物体的活动范围。项目还提供[移动端分辨率调节](src/components/city3d/mobile-resolution.ts)和 [2D 浮城渲染器](src/components/globe/floating-city.ts)，适配不同设备。

[Scene routes](src/components/city3d/living/itineraries.ts) define where moving objects travel. The project adapts to different devices with [mobile resolution controls](src/components/city3d/mobile-resolution.ts) and a [2D floating city renderer](src/components/globe/floating-city.ts).

### 06　资源缓存 · Asset caching

[城市缓存](src/lib/city-cache.ts)只保存带版本号的公开资源包，总预算为 24 MiB，单个文件上限为 4 MiB。地图、地形和纹理分别更新，减少重复下载。

The [city cache](src/lib/city-cache.ts) stores only versioned public assets, with a 24 MiB budget and a 4 MiB limit per file. Maps, terrain and textures update independently to avoid redundant downloads.

### 07　愿望与回应 · Wishes and replies

[服务端](src/lib/server/)根据运行模式使用本地 SQLite 或 Supabase，处理发布、回应、通知和审核。[数据库迁移](supabase/migrations/)定义正式环境的数据结构。

The [server](src/lib/server/) uses local SQLite in demo mode and Supabase in live mode. It handles publishing, replies, notifications and moderation. [Database migrations](supabase/migrations/) define the production schema.

## 本地运行 · Run locally

使用 Node.js 24 和 npm。仓库包含地图和美术素材，首次克隆需要一些时间。

Use Node.js 24 and npm. The initial clone includes map data and artwork, so it may take a while.

```sh
git clone --depth 1 https://github.com/BryceYuuu/myskywish.git
cd myskywish
npm ci
cp .env.example .env.local
npm run dev -- --port 3002
```

打开[本地首页](http://127.0.0.1:3002)或直接进入[南京](http://127.0.0.1:3002/city-3d/cn-nanjing)。演示模式将数据保存在 `.data/demo.sqlite`，无需云服务密钥。在线底图和部分地形图层需要联网。

Open the [local homepage](http://127.0.0.1:3002) or go straight to [Nanjing](http://127.0.0.1:3002/city-3d/cn-nanjing). Demo mode stores data in `.data/demo.sqlite` and requires no cloud credentials. Online basemaps and some terrain layers need an internet connection.

## 构建与验证 · Build and test

先停止开发服务器，腾出 3002 端口。以下命令依次检查类型、运行测试、对比 `C3D1` 压缩率、生成城市报告、构建并启动应用。

Stop the development server to free port 3002. These commands check types, run tests, measure `C3D1` compression savings, generate the city report, build the app and start it.

```sh
npm run typecheck
npm test
npx tsx scripts/pack-city-maps.ts --compare
npm run report:city3d
npm run build
npm start -- --port 3002
```

构建前会自动打包地图、地形、纹理和几何 Worker。Git 会忽略生成目录 `public/assets/city3d/packed/`。设置 `SKIP_BUILD_CACHE=1` 可关闭 Turbopack 的构建磁盘缓存。

The prebuild step packs maps, terrain, textures and the geometry worker. Git ignores the generated files in `public/assets/city3d/packed/`. Set `SKIP_BUILD_CACHE=1` to disable Turbopack’s on-disk build cache.

### 查看加载耗时 · Inspect load times

进入一座城市，再切换到另一座城市。在浏览器控制台运行以下代码，比较首次进入和切换的耗时，查看重试与失败记录。数据来自[当前页面的 User Timing](src/lib/city-performance.ts)。

Enter a city, then switch to another. Run this snippet in the browser console to compare initial and subsequent load times and check for retries or failures. It reads [User Timing entries for the current page](src/lib/city-performance.ts).

```js
console.table(performance.getEntriesByType('measure')
  .filter(entry => entry.name.startsWith('city3d:'))
  .map(entry => entry.detail))
```

## 自行部署 · Self-hosting

### 正式环境 · Live configuration

参照[环境变量模板](.env.example)设置 `APP_MODE=live`，配置自己的 Supabase 项目和 HTTPS 站点地址。按顺序应用[数据库迁移](supabase/migrations/)，再运行 `npm run setup:check` 检查配置。邮件、验证码和机器审核需要单独接入。如需搜索引擎站长验证，可通过可选环境变量 `GOOGLE_SITE_VERIFICATION` 与 `BING_SITE_VERIFICATION` 配置。

Use the [environment template](.env.example) to set `APP_MODE=live`, connect your own Supabase project and specify your HTTPS origin. Apply the [database migrations](supabase/migrations/) in order, then run `npm run setup:check`. Configure email, verification challenges and automated moderation separately. Optional search engine verification tokens can be supplied via `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION`.

请勿将密钥、真实用户数据、日志或数据库快照提交到 Git。

Keep credentials, real user data, logs and database snapshots out of Git.

### 城市资源分发 · City asset delivery

城市资源默认从同源加载。启用自有 CDN 前，请替换[构建配置](next.config.ts)、[客户端白名单](src/lib/city-cdn.ts)、[检查脚本](scripts/check-city-cdn.mjs)和相关测试中的示例域名，并核对 CORS 和文件版本。

City assets load from the same origin by default. Before enabling your own CDN, replace the example domains in the [build configuration](next.config.ts), [client allowlist](src/lib/city-cdn.ts), [verification script](scripts/check-city-cdn.mjs) and related tests. Verify CORS headers and file versions.

## 作者与许可 · Author and license

**[Bryce Yu](https://github.com/BryceYuuu)** · [MySkyWish 官网](https://myskywish.com/) · [60 秒短片](https://bryceyuuu.github.io/myskywish/)

原创程序代码采用 [GNU AGPL-3.0-only](LICENSE)。如果你修改程序并作为网络服务提供给用户，请在界面显著位置向这些用户免费提供运行版本的对应源码。构建时设置 `NEXT_PUBLIC_SOURCE_URL`，让导航栏的 GitHub 入口指向实际部署版本的源码。

Original code is released under [GNU AGPL-3.0-only](LICENSE). If you run a modified version as a network service, prominently offer its users the corresponding source at no charge. Set `NEXT_PUBLIC_SOURCE_URL` at build time so the GitHub link in the navigation points to the source for your running version.

地图、字体、音频、美术、影片和品牌分别适用[素材与第三方说明](THIRD_PARTY.md)。欢迎提交 Issue 或 Pull Request，请先移除个人信息和凭据。

Maps, fonts, audio, artwork, the film and branding have [separate terms](THIRD_PARTY.md). Issues and pull requests are welcome. Please remove personal information and credentials before submitting.

---

<div align="center">

[观看 60 秒短片 · Watch the 60-second film ↗](https://bryceyuuu.github.io/myskywish/)

</div>
