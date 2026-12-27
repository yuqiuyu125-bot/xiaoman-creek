# 小满溪

[打开游戏](https://yuqiuyu125-bot.github.io/xiaoman-creek/)

四季经营的中文像素农场。时间只在确认收工时前进。建议使用 Safari 普通标签页，把这个入口存为书签。换手机、清理浏览数据或更换网址前，在设置里导出 JSON 备份。


## 溪边漫步 2.0

点石板路散步，点房屋、猫、石桥、竹林或码头自动走近。点田直接劳作，金点可收，白点待浇，蓝点已湿。村务里可以接任务、喂鸡或修桥。设置可切换经典农场。第二天可钓鱼，第三天可挑战竹林小怪。小游戏不扣资源，图鉴与溪印存在本机。首次进入前建议在原版导出存档。村庄背景为本项目定制的 AI 辅助美术，适用 RIGHTS.md 的美术保留条款。

## 开发

[程序源码](source/src) · [MIT 代码许可](LICENSE) · [剧情、美术与音频的授权范围](RIGHTS.md)

使用 Node.js 24 和 npm。下载或克隆整个仓库，保留根目录的 audio 文件夹。从仓库根目录运行以下命令。

```sh
cd source
npm ci
npm run dev
```

在浏览器打开终端显示的本机网址。开发和构建前会自动将根目录音频复制到 source/public/audio。存档保存在当前浏览器的 IndexedDB 中，本地开发站与线上站的存档相互独立。

## 验证与构建

在 source 目录依次运行以下命令。

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

构建结果在 source/dist。根目录的 index.html、assets 和 audio 用于 GitHub Pages，修改源码后需重新构建才会改变游戏。可选的 npm run test:e2e 需要先构建并安装 Edge 和 Playwright WebKit（npx playwright install webkit）。测试报告写入 source/docs。

## 许可

代码采用 MIT 许可。剧情、美术与音频保留权利，包括源文件中的相关内容。复用前请阅读 [RIGHTS.md](RIGHTS.md)。

