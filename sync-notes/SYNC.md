# start 仓库同步约定

这个仓库用来收集 DSH 会话产出的小成果：每个任务一个子目录，命名与任务同名。

## 目录结构

```
start/
  <任务名>/          # 一个任务一个目录，内容为该任务的最终产物
  ...
```

## 同步方式

由 `E:\dsh-workspace\sync-to-start.ps1` 完成，顺序为：复制 → 提交 → `pull --rebase` → 推送。

- 远端：`https://github.com/Hydro-CyaNide/start.git`，分支 `main`
- 提交信息：`task: <任务名>`，必要时补一句说明
- 不做 force push；变基失败就停在本地，等人处理

## 本次环境备注

首次打通时记录，供以后排查：

- 直连 GitHub 在本机不稳定（SYN 后握手被重置），需走本机代理 `127.0.0.1:12334`
- 沙箱内系统 TLS（Schannel）取不到凭据，git 必须用 `http.sslBackend=openssl` 并显式指定 CA 包
- 写入 `E:\start` 需要放开沙箱文件权限
