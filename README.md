# Unplayable Archive

一个重建早期计算机游戏界面的静态展览站。项目关注那些离开原机器后便难以完整回味的体验：前面板灯与拨杆、旋转电话拨号盘、示波器和专用灯阵本身都是游戏的一部分。

## 展品

- **Kill the Bit**：Altair 8800 前面板反应游戏（1975）
- **OXO**：EDSAC 上以旋转拨号盘输入的井字棋（1952）
- **Tennis for Two**：以模拟计算机和示波器呈现的网球（1958）
- **Nimrod**：Ferranti 专用 Nim 计算机的交互诠释（1951）

页面默认优先保留史料所支持的操作方式。现代辅助功能均默认关闭，并在各展品页面单独列出。

## 本地运行

这是一个不依赖构建框架的静态站点。可以直接打开 `index.html`，或启动本地服务器：

```bash
python3 -m http.server 8082
```

然后访问 <http://127.0.0.1:8082>。

## 构建与部署

`scripts/build-pages.sh` 会生成只包含可公开站点文件的 `dist/`：首页、404 页面、`assets/` 和 `games/`。项目配置见 `wrangler.jsonc`。

```bash
./scripts/build-pages.sh
wrangler pages deploy dist --project-name unplayable-archive --branch main
```

部署前需要完成 Wrangler 登录，并拥有 Cloudflare Pages 项目的部署权限。

## 目录结构

```text
index.html              展览首页
404.html                未找到页面
games/                  四个可玩展品页面
assets/css/             共享样式与展品样式
assets/js/              展品交互逻辑
assets/icon.svg         本地 favicon
scripts/build-pages.sh  生产发布目录构建脚本
wrangler.jsonc          Cloudflare Pages 配置
```

## Credits

- GPT 5.6 Sol <199175422+chatgpt-codex-connector[bot]@users.noreply.github.com>
- GPT 5.6 Terra <199175422+chatgpt-codex-connector[bot]@users.noreply.github.com>
- Deepseek <service@deepseek.com>
