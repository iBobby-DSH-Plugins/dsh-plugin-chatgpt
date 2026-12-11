# dsh-plugin-chatgpt

[English](../README.md) | 中文

在 DSH 中使用已登录的 ChatGPT 订阅作为 `chatgpt` 模型提供方。插件列出账号模型、保留工具与推理回放、提供逐模型上下文预算，并可向 Usage Stats 共享脱敏 Codex 额度窗口。

这是 [ckanner/dsh-plugin-chatgpt](https://github.com/ckanner/dsh-plugin-chatgpt) 的 [iBobbyTS fork](https://github.com/iBobby-DSH-Plugins/dsh-plugin-chatgpt)。请安装下方的预构建包；上游 npm 包不包含本 fork 的改动。

## 兼容性

已验证：DSH 0.2.2-rc.2（源码与最小自动化兼容检查）；尚未完成 Desktop 实测。

隔离 DSH 0.2.2-rc.2 Web 的原生模型设置页已验证可见未登录的 ChatGPT 卡片。按用户要求跳过了登录和真实推理；不据此声称已验证登录后的供应商行为。

## 安装

需要 DSH、Node.js `^22.19.0 || >=24.0.0`，以及 DSH 插件安装所需的 pnpm。运行 JS 已提交，安装时无需构建：

```sh
dsh plugin --profile desktop add "git+https://github.com/iBobby-DSH-Plugins/dsh-plugin-chatgpt.git"
```

重启 DSH Host 并刷新页面。更新使用同一 fork 和 profile。开发时也可在插件管理器中选择本地构建后的 checkout；构建命令见 Development。

## 使用

打开 **设置 → 模型 → ChatGPT**，选择 **Sign in with ChatGPT**。完成浏览器授权；回环回调不可用时，把最终重定向 URL 粘贴回卡片。选择需要使用的账号模型。Token 保留在 Host。

上下文预算影响 DSH 报告的窗口与压缩时机，不是服务端或消费限额。退出登录会清除本地凭据，并说明远端撤销是否已确认。额度文件监控独立于推理账号，需要明确选择文件。

工具新增通过 `additional_tools` 保留在原历史位置。移除和重新启用转换为 developer 指令；执行资格仍由 DSH 管理。上下文压缩复用会话缓存身份，并始终使用会话当前选择的推理深度，包括压缩前刚修改的选择；不保证缓存命中。

无头使用、账号限制、附件和配置细节见[授权与模型设置](auth-and-models.md)。

脱敏请求诊断默认开启，保存在 `<stateDir>/request-diagnostics.jsonl`。记录实际 HTTP 请求指纹、缓存身份指纹、服务端请求 ID、白名单响应头指纹、请求耗时、用量及返回的缓存诊断，不记录提示词或凭据正文。设置 `requestDiagnostics: false` 可关闭；详见[诊断合同](cache-replay.md#redacted-request-diagnostics)。

## 文档

- [回放、推理深度切换与验证](cache-replay.md)
- [用量计数与未解决的边界](usage-accounting.md)
- [Codex 额度设置与安全](codex-quota.md)
- [架构](architecture.md) · [开发](development.md) · [开发规范](https://github.com/iBobby-DSH-Plugins/dsh-plugin-chatgpt/blob/main/AGENTS.md)
- [历史](https://github.com/iBobby-DSH-Plugins/dsh-plugin-chatgpt/blob/main/CHANGELOG.md) · [MIT 许可](../LICENSE)
