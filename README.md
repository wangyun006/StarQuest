<p align="center">
  <img src="public/crest.png" width="76" alt="星轨纹章">
</p>

<h1 align="center">StarQuest · 星轨委托局</h1>

<p align="center">把作业、项目和生活计划放到 Windows 桌面。看最近的截止时间，完成委托，解锁自己的奖励。</p>

<p align="center">
  <a href="https://github.com/wangyun006/StarQuest/releases/latest"><strong>下载 Windows 版</strong></a> ·
  <a href="docs/guide.md">使用手册</a> ·
  <a href="#从源码运行">从源码运行</a> ·
  <a href="LICENSE">MIT 许可证</a>
</p>

![委托大厅展示经验、近期任务和月历，图中为虚构示例](docs/home.png)

## 先用起来

从 [Releases](https://github.com/wangyun006/StarQuest/releases) 下载一个 Windows x64 版本。直接使用桌面版无需安装 Node.js。

| 文件 | 用途 |
| --- | --- |
| `StarQuest-Setup.exe` | 安装到固定目录，创建桌面快捷方式 |
| `StarQuest-Portable.exe` | 双击运行，仍会在当前 Windows 用户目录保存数据 |
| `SHA256.txt` | 对照 `Get-FileHash .\StarQuest-Setup.exe` 的结果校验文件 |

两个版本均未签名，Windows 可能会提示未知发布者。首次使用时任务清单为空，截图均使用虚构数据。

1. **设置课程**　在「学期与分类」里新建学期，每行输入一门课。工作或生活任务可跳过这一步。
2. **记下截止时间**　按 `Ctrl + N` 创建委托。选择预计工时和子任务后，可以调整推荐星级，预览经验。
3. **收起到屏幕边缘**　按 `Esc` 收成挂件。拖动头像调整位置，点击倒计时展开侧栏。右击系统托盘图标可以完全退出。
4. **完成并领奖**　点任务左侧的菱形结算经验。每次升级可从三项生活挑战中挑选，每十级额外解锁突破奖励。自定义心愿单只记录领取情况，不会购买商品。

## 看清下一项 DDL

<p align="center"><img src="docs/orb.png" width="176" alt="收起状态的桌面挂件"></p>

| 任务侧栏 | 星轨日历 |
| :---: | :---: |
| <img src="docs/side.png" width="260" alt="展开后的任务列表"> | <img src="docs/cal.png" width="700" alt="月历中的彩色任务"> |

- **优先级**　置顶优先，其余按截止时间排序。逾期单独标记，未定日期的委托可以稍后安排。
- **提醒**　默认提前一天和一小时提醒，到期再提醒一次。可调整免打扰和开机启动。完全退出后提醒与同步会暂停。
- **日历**　支持月、周和时间轴视图。在月历或周历拖动可以改期。导出的 ICS 是当前筛选结果的快照，截止时间按北京时间录入。
- **成长**　难度和复杂度各分五级。经验值为 `10 × 难度 + 10 × 复杂度 + 5 × 难度 × 复杂度`。撤销完成会回退该任务结算的经验。

## 可选同步

在「任务同步」中按需连接有权访问的来源。程序运行时每 30 分钟检查一次已启用的来源，也可以手动刷新。

| 来源 | 接入方式 |
| --- | --- |
| ICS 或 JSON | 填写订阅地址或接口地址，也可导入本地文件 |
| 静态或动态网页 | 设置任务行、标题和日期选择器。动态网页需安装 Microsoft Edge |
| 北邮云邮教学空间 | 点「连接北邮云邮」，在独立 Edge 窗口完成学校认证，等待学生首页的待办加载 |

云邮适配只读取首页待办，无法覆盖未在首页列出的作业。网站改版或登录过期可能导致同步失败。同步不会代交作业，也不会把消失的条目自动标为已完成。具体配置及脚本用法见[使用手册](docs/guide.md)。

## 数据和隐私

核心功能离线可用。应用通过 Electron `safeStorage` 保护任务数据，将加密后的状态保存在 `%APPDATA%\StarQuest\starquest.sqlite`。网页登录使用单独的本地浏览器配置。请在换机前导出备份。

**手动导出的 JSON 和 ICS 为明文。** 不要将备份、个人课表、订阅地址、浏览器配置、登录凭据或含个人信息的截图上传至仓库或 Issue。公开示例配置不包含账号和登录状态。

## 从源码运行

开发环境为 Windows x64、Node.js 26 和 npm。首次安装需联网下载 Electron。

```powershell
git clone https://github.com/wangyun006/StarQuest.git
cd StarQuest
npm ci
npm run install:electron
npm run check
npm test
npm run build
npm start
```

| 命令 | 做什么 |
| --- | --- |
| `npm run smoke` | 使用独立测试数据验证窗口、升级和日历，截图保存在 `.local/screenshots/` |
| `npm run pack` | 在 `release/` 生成安装版、免安装版和依赖声明 |
| `node integration.cjs` | 打包后测试模拟网页、Edge、备份与 ICS 导出 |

应用使用 Electron、React、TypeScript、SQLite 和 FullCalendar。桌面进程在 `main.cjs`，界面在 `src/`，任务规则在 `core.cjs`。通用同步模块和云邮适配分别位于 `sync.cjs` 与 `bupt.cjs`。

## 参与开发

欢迎提交 [Issue](https://github.com/wangyun006/StarQuest/issues) 或 Pull Request。反馈问题时请提供版本、复现步骤和脱敏示例。修改任务规则或同步逻辑时请补充测试，提交前运行 `npm run check` 和 `npm test`。

本项目采用 [MIT 许可证](LICENSE)。第三方依赖遵循各自的许可证，打包时生成 `THIRD_PARTY_NOTICES.md`。领航员插画由 AI 生成，提示词和图标制作方式见[素材说明](ART.md)。本项目为独立工具，与学校及第三方平台无隶属关系。
