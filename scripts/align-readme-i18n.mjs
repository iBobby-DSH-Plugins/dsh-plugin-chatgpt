/** Generate docs/README.zh.md from the English README and its prose translations. */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const translations = {
  "Redacted request diagnostics are enabled by default in `<stateDir>/request-diagnostics.jsonl`. They record actual HTTP request fingerprints, cache identity fingerprints, server request IDs, allowlisted response-header fingerprints, request timings, usage, and returned cache diagnostics without prompt or credential contents. Set `requestDiagnostics: false` to disable them; see the [diagnostic contract](docs/cache-replay.md#redacted-request-diagnostics).": "脱敏请求诊断默认开启，保存在 `<stateDir>/request-diagnostics.jsonl`。记录实际 HTTP 请求指纹、缓存身份指纹、服务端请求 ID、白名单响应头指纹、请求耗时、用量及返回的缓存诊断，不记录提示词或凭据正文。设置 `requestDiagnostics: false` 可关闭；详见[诊断合同](cache-replay.md#redacted-request-diagnostics)。",
  "Tool additions preserve their history positions through `additional_tools`. Removals and reactivations become developer instructions; DSH owns execution eligibility. Compaction shares the conversation cache identity and always uses the session's current reasoning selection, including a change made just before compaction; cache hits are not guaranteed.": "工具新增通过 `additional_tools` 保留在原历史位置。移除和重新启用转换为 developer 指令；执行资格仍由 DSH 管理。上下文压缩复用会话缓存身份，并始终使用会话当前选择的推理深度，包括压缩前刚修改的选择；不保证缓存命中。",
  "English | [中文](docs/README.zh.md)": "[English](../README.md) | 中文",
  "Use a signed-in ChatGPT subscription as the `chatgpt` model provider in DSH. The plugin lists account models, preserves tool/reasoning replay, supports per-model context budgets, and optionally shares sanitized Codex quota windows with Usage Stats.": "在 DSH 中使用已登录的 ChatGPT 订阅作为 `chatgpt` 模型提供方。插件列出账号模型、保留工具与推理回放、提供逐模型上下文预算，并可向 Usage Stats 共享脱敏 Codex 额度窗口。",
  "This is the [iBobbyTS fork](https://github.com/iBobby-DSH-Plugins/dsh-plugin-chatgpt) of [ckanner/dsh-plugin-chatgpt](https://github.com/ckanner/dsh-plugin-chatgpt). Install this fork's prebuilt package below; the upstream npm package does not contain this fork's changes.": "这是 [ckanner/dsh-plugin-chatgpt](https://github.com/ckanner/dsh-plugin-chatgpt) 的 [iBobbyTS fork](https://github.com/iBobby-DSH-Plugins/dsh-plugin-chatgpt)。请安装下方的预构建包；上游 npm 包不包含本 fork 的改动。",
  "## Install": "## 安装",
  "Requires DSH, Node.js `^22.19.0 || >=24.0.0`, and pnpm for DSH plugin installation. Runtime JS is committed; installation needs no build:": "需要 DSH、Node.js `^22.19.0 || >=24.0.0`，以及 DSH 插件安装所需的 pnpm。运行 JS 已提交，安装时无需构建：",
  "Restart the DSH Host and refresh the page. Update from the same fork and profile. For development, a locally built checkout can also be selected in the plugin manager; see Development for build commands.": "重启 DSH Host 并刷新页面。更新使用同一 fork 和 profile。开发时也可在插件管理器中选择本地构建后的 checkout；构建命令见 Development。",
  "## Use": "## 使用",
  "Open **Settings → Models → ChatGPT** and choose **Sign in with ChatGPT**. Complete the browser flow, or paste its final redirect URL into the card when the loopback callback is unavailable. Select the account models you want to use. Tokens remain on the Host.": "打开 **设置 → 模型 → ChatGPT**，选择 **Sign in with ChatGPT**。完成浏览器授权；回环回调不可用时，把最终重定向 URL 粘贴回卡片。选择需要使用的账号模型。Token 保留在 Host。",
  "Context budgets control what DSH reports and when it compacts; they are not service-side or spending limits. Signing out clears local credentials and reports whether remote revocation was confirmed. Quota-file monitoring is separate from the inference account and requires an explicit file selection.": "上下文预算影响 DSH 报告的窗口与压缩时机，不是服务端或消费限额。退出登录会清除本地凭据，并说明远端撤销是否已确认。额度文件监控独立于推理账号，需要明确选择文件。",
  "See [authentication and model settings](docs/auth-and-models.md) for headless use, account limits, attachments, and configuration details.": "无头使用、账号限制、附件和配置细节见[授权与模型设置](auth-and-models.md)。",
  "## Documentation": "## 文档",
  "- [Replay, reasoning-effort changes, and validation](docs/cache-replay.md)": "- [回放、推理深度切换与验证](cache-replay.md)",
  "- [Usage accounting and unresolved limits](docs/usage-accounting.md)": "- [用量计数与未解决的边界](usage-accounting.md)",
  "- [Codex quota setup and safety](docs/codex-quota.md)": "- [Codex 额度设置与安全](codex-quota.md)",
  "- [Architecture](docs/architecture.md) · [Development](docs/development.md) · [Development rules](https://github.com/iBobby-DSH-Plugins/dsh-plugin-chatgpt/blob/main/AGENTS.md)": "- [架构](architecture.md) · [开发](development.md) · [开发规范](https://github.com/iBobby-DSH-Plugins/dsh-plugin-chatgpt/blob/main/AGENTS.md)",
  "- [History](https://github.com/iBobby-DSH-Plugins/dsh-plugin-chatgpt/blob/main/CHANGELOG.md) · [MIT license](LICENSE)": "- [历史](https://github.com/iBobby-DSH-Plugins/dsh-plugin-chatgpt/blob/main/CHANGELOG.md) · [MIT 许可](../LICENSE)",
  "## Compatibility": "## 兼容性",
  "In an isolated DSH 0.2.2-rc.2 Web instance, the signed-out ChatGPT card was visible on the native model settings page. Sign-in and live inference were skipped at the user's request; no authenticated provider behavior is claimed.": "隔离 DSH 0.2.2-rc.2 Web 的原生模型设置页已验证可见未登录的 ChatGPT 卡片。按用户要求跳过了登录和真实推理；不据此声称已验证登录后的供应商行为。",
  "Verified: DSH 0.2.2-rc.2 (source review and minimal automated compatibility checks); Desktop testing has not been completed.": "已验证：DSH 0.2.2-rc.2（源码与最小自动化兼容检查）；尚未完成 Desktop 实测。"
}
const english = readFileSync(join(root, 'README.md'), 'utf8')
let fenced = false
const used = new Set()
const chinese = english.split('\n').map(line => {
  if (line.startsWith('```')) { fenced = !fenced; return line }
  if (fenced || line === '' || line === '# dsh-plugin-chatgpt') return line
  if (!Object.hasOwn(translations, line)) throw new Error(`Missing translation: ${line}`)
  used.add(line)
  return translations[line]
}).join('\n')
for (const line of Object.keys(translations)) {
  if (!used.has(line)) throw new Error(`Unused translation: ${line}`)
}
const target = join(root, 'docs', 'README.zh.md')
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8') !== chinese) {
    console.error('docs/README.zh.md is out of date; run node scripts/align-readme-i18n.mjs')
    process.exit(1)
  }
  console.log(`README pair aligned: ${english.trimEnd().split('\n').length} lines each`)
} else {
  writeFileSync(target, chinese)
  console.log('Generated docs/README.zh.md')
}
