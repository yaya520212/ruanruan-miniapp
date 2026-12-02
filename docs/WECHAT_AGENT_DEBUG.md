# 官方工具与本轮调试 · 2026-09-16

## 工具

- 官方完整 Skill 从开发者工具安装目录复制到 `/Users/ya/.codex/skills/wechatide-skill`；24 个文件逐字节一致，版本 0.3.9。
- 官方安装脚本已建立 `/Users/ya/.local/bin/wechatide` 软链。开发者工具版本 2.02.2608060。
- CLI 使用 `-c Codex`；本机已授权。无需第三方 MCP 包，未安装第三方服务或修改全局 MCP 配置。
- 本会话显式设置 `ELECTRON_BASE_APP_PATH=/Applications/wechatwebdevtools.app/Contents/Resources/app.asar` 后状态、项目列表等读取成功。不要把 Electron 框架版本当 DevTools 产品版本。
- Skill/MCP 的页面读取曾超时。使用官方旧 CLI 的 `auto --port 21062 --project <candidate/dist> --auto-port 9431` 启动自动化后，官方 miniprogram-automator SDK 可读取页面并操作。端口为本次值，下次应重新核实，不可当固定配置。
- kbone 原生选择器需先 `page.$('.h5-body')`，再在此组件中查找 `.cover-open-corner` 等元素。页面根查询按钮会返回 null；不能以直接调用 React props 冒充真实点击。

## 已修复与验证

仅修改独立候选的 `build/native-app-loader.cjs`，正式 Web 权威未动。

1. 原生 input 不继承 Web `::placeholder`：两处输入补充 `placeholder-style`，10px。扉页前后截图已确认缩小。
2. 实际输入后点击确认无回应：原生适配用 `onInput` 更新字段，按钮通过 `onClick` 保存称呼，不依赖 DOM submit 合成。
3. 新增 `tests/nickname.simulator.cjs`：修复前真实输入/点击失败；修复后通过，回应包含输入称呼且仍在前言。测试使用原生元素 API，不调用 React handler；结束恢复输入值。
4. 构建成功，11 项适配测试通过。封面→扉页→前言→目录通过原生 tap 操作，截图已留档。测试称呼已清除。
5. 暖云杯弹层可打开；未验证整轮计时和奖励结算。
6. 海螺保留 8 首。连续快速逐首切换时第 4、8 首显示播放失败；原生音频单独调用及面板重试均成功，8 首各自至少一次进入播放状态。不能据此宣布切歌稳定或真机听感通过。

## 尚未解决

- 首次白屏时 IDE 日志出现基础库 2.31.0 缺失、WAAutoService/WAWebview 500；项目配置为 3.4.0。重新打开并启动自动化后恢复，但缺失库选择原因及重复冷启动尚未闭环。
- 前言底部真实滚动与留白截图未复验；SDK 可触发屏外元素，不等于手指可触达性已通过。
- 海螺弹层截图右边存在溢出，需后续检查固定定位与容器布局。
- 快速切歌间歇失败原因待定位；不删曲、不改原音频掩盖。
- 翻页逐帧、翻页音真机听感、暖云杯完整状态、AI 服务、资源云分发及上传包体仍未验收。

本轮没有上传、提审或发布。截图与构建日志：`release-evidence/2026-09-16/`。
