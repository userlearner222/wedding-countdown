# 我们的婚礼倒计时

## 换成你们的信息

修改 app.js 顶部的 wedding 对象。姓名、日期、酒店和地址均为示例。时间格式为 YYYY-MM-DD HH:mm:ss，按访客设备本地时间解释，跨时区访客会在各自当地的指定时间看到祝福。mapUrl 可填写场地的 HTTPS 地图分享链接，留空则用高德搜索地址。外部导航通常需要联网，请在分享前确认定位。

- index.html 包含页面和 iOS 主屏幕设置。style.css 控制布局与颜色。
- assets/bg.jpg 可替换或删除，缺图时显示渐变。竖屏使用左上、右下两处花饰。若换成整幅照片，在 style.css 末尾添加 `body::before { background: url("./assets/bg.jpg") center/cover no-repeat; opacity: .3 }`。
- icons/icon-180.png 用于苹果主屏幕，icon-192.png 和 icon-512.png 用于 manifest.json。均已提供，可用对应尺寸的正方形 PNG 替换。
- 每次修改后将 sw.js 顶部 VERSION 改成新值，如 v2，再发布。联网打开并等待更新完成，重新打开即可使用新版。

## 本地预览

在包含 index.html 的目录运行 `python -m http.server 8000`，访问 http://localhost:8000/ 。需要 Python 3。按 Ctrl+C 停止。直接双击 HTML 或使用手机访问电脑的普通 HTTP 局域网地址无法完整测试离线功能。

## 免费 HTTPS 上线

1. 新建 GitHub 公开仓库，将本目录内容上传至 main 分支根目录，确保 index.html 在根目录。发布的姓名和地址会公开，请确认适合分享。
2. 进入 Settings → Pages → Build and deployment，选择 Deploy from a branch → main → / (root)，保存。
3. 等部署完成，打开 Pages 显示的 HTTPS 地址。若可选，勾选 Enforce HTTPS。

参考 [GitHub Pages 发布设置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) 和 [HTTPS 设置](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)。

## iPhone 离线使用

微信中先选择在默认浏览器打开。使用 Safari 打开 HTTPS 链接，点分享 → 添加到主屏幕。首次从主屏幕启动时保持联网，让缓存安装完成，再切换飞行模式重新打开验证。若清除了网站数据或系统回收了缓存，需要重新联网加载。
