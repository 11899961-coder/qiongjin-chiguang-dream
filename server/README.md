# 双人对决房间服务

GitHub Pages 提供游戏静态网页，本目录提供独立的在线房间服务器。

点击部署到 Render，登录后选择 Free 方案并创建服务。
部署完成后，打开服务地址的 /health，应显示 ready 为 true。
两位玩家在双人对决的房间服务地址中填写同一个 HTTPS 服务地址，再创建或加入房间。

[部署到 Render](https://render.com/deploy?repo=https://github.com/11899961-coder/qiongjin-chiguang-dream)

免费服务闲置后可能休眠，第一次打开 /health 唤醒后再创建房间。
房间在服务内存中，服务器重启后需要重新建房。
