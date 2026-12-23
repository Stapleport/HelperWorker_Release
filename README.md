[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Stapleport/HelperWorker_Release)

> [!WARNING]
> **This is an auto-generated release artifact** — do not develop or open PRs here.
> Canonical source & protocol: [Stapleport/Stapleport_HelperWorker](https://github.com/Stapleport/Stapleport_HelperWorker).
>
> **本仓是自动生成的发布产物**——请勿在此开发或提 PR；正本与协议口径见 [Stapleport/Stapleport_HelperWorker](https://github.com/Stapleport/Stapleport_HelperWorker)。

# Stapleport HelperWorker

**[English](#english) | [中文](#中文)**

Stapleport Pay（ImputePay 机器支付）的**自助托管 helper**：机器持双签名下线后，本服务盯端口收单，替它把意图送上链。

> 前置阅读：pay-kit 正典仓 — [/Stapleport_Pay_kit](https://github.com/Stapleport/Stapleport_Pay_kit)

---

<a id="english"></a>
## English

**One sentence**: a permissionless submitter for ImputePay machine payments — anyone can run one, anyone can replace one, and running one is how you earn the helper reward.

### Highlights

- **Zero backend** — one Cloudflare Worker, no database, no accounts. The chain is the ledger.
- **Self-custody friendly** — holds only its own gas wallet. It can touch nobody's funds; the worst case is it burns its own gas on a losing trade.
- **Permissionless by design** — the reward (`maxHelperReward`) is signed into the intent by the payer. Anyone with gas can submit the same signature. Swap this Worker out and nothing about the protocol changes.
- **Failover-ready** — machines can round-robin several helpers and fall back to submitting themselves (`submitWithFailover` in `@stapleport/pay-kit`). Your deployment is one entry in that list, not a dependency.

### How it works

```
machine (payer)                      this Worker                       chain
  │ POST /intents {intent, dual-sig}  │                                │
  ├───────────────────────────────────▶ shape check + EIP-712 verify   │
  │                                   │ whitelist / nonce / deadline    │
  │                                   │ eth_call full-flow simulation   │
  │                                   │ profit check: reward ≥ gas×1.2  │
  │ ◀─ 200 executed / 202 queued ─────┤ execute / executeBatch ────────▶│
```

The Worker estimates costs before submitting. A failed transaction can still consume gas.

### Economics

- The payer signs `payeeAmount + maxHelperReward` — the helper's reward is **paid on-chain in the same transaction**, swapped to native and sent to the helper's gas wallet.
- The precheck accounts for the configured fee and estimated gas cost. Actual execution costs may differ.
- `executeBatch` packs same-token intents into one swap to amortize gas — micro-payments become viable.

### Quick Start

Choose your own Worker name. Configure `CHAIN_IDS`, `RPC_URL_<id>` and `IMPUTEPAY_<id>` for your deployment. The bundled registry uses loopback RPCs for local testing. A hosted Worker needs an RPC it can reach. Store RPC URLs containing credentials as secrets.

Use the Deploy button above or run the CLI commands below. Both paths require `HELPER_PRIVATE_KEY` and `HELPER_TOKEN` as Worker secrets. Use a dedicated gas wallet and a random token. Set `DRY_RUN` to `"true"` for a simulation before enabling broadcasts.

```bash
npm install
npx wrangler deploy
npx wrangler secret put HELPER_PRIVATE_KEY
npx wrangler secret put HELPER_TOKEN
```

Check `GET /healthz` for the expected helper address, chain IDs and `dryRun` flag. Send intents to `POST /intents` or `POST /intents/batch` with `Authorization: Bearer <token>`.

### Configuration

| var | default | notes |
| --- | --- | --- |
| `CHAIN_IDS` | `registry.json` | Defaults to all bundled chains. Override with comma-separated IDs. |
| `RPC_URL_<id>` | registry | per-chain RPC override (use your own node) |
| `IMPUTEPAY_<id>` | registry | per-chain ImputePay address override (self-deployed instances) |
| `GAS_BUFFER_X10` | `12` | profit precheck buffer ×10 (1.2 = ×12) |
| `MIN_OUT_BPS` | `9500` | swap slippage floor, basis points (anti-sandwich) |
| `MAX_BATCH` | `10` | max intents per executeBatch |
| `DRY_RUN` | `false` | `"true"` simulates without broadcasting. |
| `MAX_BODY_BYTES` | `1048576` | max request body size, over → 413 (1MB) |
| `RATE_LIMIT_PER_MIN` | `60` | max POSTs per source IP per minute, over → 429 |
| `QUEUE_MAX_ATTEMPTS` | `5` | retry attempts for the KV queue |
| `HELPER_PRIVATE_KEY` | secret | **gas-only wallet** — never holds user funds |

Without `HELPER_TOKEN` both intent endpoints return `503 helper_token_required`. Missing or incorrect bearer tokens return `401` once the secret is configured.

To retry low-margin intents, bind a KV namespace as `INTENT_QUEUE`. The standalone Worker retries queued intents every minute. Without KV it returns 422 for these intents.

### Third-party chains

For a chain outside the registry, add the ID to `CHAIN_IDS` and supply both overrides. For example, put these entries under `vars` in `wrangler.jsonc` and replace the placeholders before deploying.

```json
{
  "CHAIN_IDS": "31341",
  "RPC_URL_31341": "https://rpc.example.com",
  "IMPUTEPAY_31341": "<ImputePay proxy address>"
}
```

Payment history for any chain — official or self-hosted — is queryable straight from the chain via the [Pay dapp](https://pay.stapleport.com) (add the chain under Chain management).

### Security notes

- The helper wallet is **gas-only**. It cannot touch user funds: the contract moves tokens from payer to payee directly; the helper only receives its signed reward.
- Keep `HELPER_PRIVATE_KEY` in Worker secrets, never in `vars/` or git.
- `HELPER_TOKEN` (required) keeps third-party traffic off your endpoint; it is not an auth wall for the protocol — anyone may submit the same signature themselves. Layered with a request-body cap and per-IP rate limit.

### Local development

```bash
npm install
npm test
cp .dev.vars.example .dev.vars            # fill in a test key and token
npx wrangler dev --test-scheduled
```

### Project structure

```
src/
├── worker.js        # routes: POST /intents, /intents/batch, GET /healthz + cron retry
├── config.js        # registry-driven chain config + env overrides
├── lib/
│   ├── verify.js    # intent shape + EIP-712 payer recovery
│   ├── precheck.js  # profit math (thin adapter over vendored worker-kit)
│   ├── execute.js   # simulate → precheck → broadcast
│   └── queue.js     # optional KV retry queue
└── vendor/          # @stapleport/pay-kit + @stapleport/worker-kit (vendored sources)
```

This repository is a **standalone release** of the HelperWorker maintained inside the [Stapleport](https://github.com/Stapleport) monorepo — kit sources are vendored at release time.

### License

MIT

---

<a id="中文"></a>
## 中文

**一句话**：ImputePay 机器支付的无许可提交者——任何人都可以运行一个，任何人都可以换掉一个；运行它就是在赚取 helper 奖励。

### 亮点

- **零后端**——一个 Cloudflare Worker，无数据库、无账户体系，链就是账本。
- **自托管友好**——只持自己的 gas 钱包，碰不到任何用户资金；最坏情况是自己亏一笔 gas。
- **无许可内生**——酬劳（`maxHelperReward`）由付方签进意图，任何能凑齐 gas 的人都可以提交同一份签名；换掉本 Worker，协议性质分毫不变。
- **容灾就绪**——机器可以轮试多个 helper、全挂则自提交（`@stapleport/pay-kit` 的 `submitWithFailover`）。你的部署只是清单里的一项，不是依赖。

### 工作方式

```
机器（付方）                         本 Worker                           链
  │ POST /intents {intent, 双签名}     │                                  │
  ├───────────────────────────────────▶ 形状校验 + EIP-712 验签           │
  │                                   │ 白名单 / nonce / deadline 预检    │
  │                                   │ eth_call 全流程模拟               │
  │                                   │ 盈利预检：奖励 ≥ gas × 1.2        │
  │ ◀─ 200 executed / 202 queued ─────┤ execute / executeBatch 广播 ────▶│
```

预检会估算提交成本。交易即使回退也可能消耗 gas。

### 经济账

- 付方签的是 `payeeAmount + maxHelperReward`——helper 奖励**当笔链上直付**，换币成 native 打进 helper 的 gas 钱包。
- 盈利预检会计入配置的费率与预估 gas 成本，实际执行成本可能不同。
- `executeBatch` 把同代币意图打包进一次换币摊薄 gas——微支付因此可行。

### 快速开始

部署时请使用自己的 Worker 名称，并按目标链设置 `CHAIN_IDS`、`RPC_URL_<id>` 和 `IMPUTEPAY_<id>`。随包登记的 RPC 是本地回环地址，云端部署必须换成 Worker 能访问的节点。含凭据的 RPC 地址请存入 Secret。

可以点击顶部 Deploy 按钮，也可以执行下面的命令。两种方式都需要在 Worker Secrets 中设置专用 gas 钱包的 `HELPER_PRIVATE_KEY` 和随机令牌 `HELPER_TOKEN`。首次验证建议将 `DRY_RUN` 设为 `"true"`，确认后再开启广播。

```bash
npm install
npx wrangler deploy
npx wrangler secret put HELPER_PRIVATE_KEY
npx wrangler secret put HELPER_TOKEN
```

用 `GET /healthz` 核对 helper 地址、链 ID 和 `dryRun`。提交至 `POST /intents` 或 `POST /intents/batch` 时带上 `Authorization: Bearer <token>`。

### 配置

| var | 默认 | 说明 |
| --- | --- | --- |
| `CHAIN_IDS` | `registry.json` | 默认使用登记的全部链，覆盖时用逗号分隔多个链 ID |
| `RPC_URL_<id>` | registry | 逐链 RPC 覆盖（建议用自己的节点） |
| `IMPUTEPAY_<id>` | registry | 逐链 ImputePay 地址覆盖（自部署实例） |
| `GAS_BUFFER_X10` | `12` | 盈利预检缓冲 ×10（1.2 = ×12） |
| `MIN_OUT_BPS` | `9500` | 换币滑点下限（基点，防三明治） |
| `MAX_BATCH` | `10` | executeBatch 单批上限 |
| `DRY_RUN` | `false` | `"true"` 时仅模拟，不广播 |
| `MAX_BODY_BYTES` | `1048576` | 单请求体字节上限，超过回 413（1MB） |
| `RATE_LIMIT_PER_MIN` | `60` | 单源 IP 每分钟 POST 上限，超过回 429 |
| `QUEUE_MAX_ATTEMPTS` | `5` | KV 队列重试次数 |
| `HELPER_PRIVATE_KEY` | secret | **只放 gas 的钱包**——永不持有用户资金 |

未设置 `HELPER_TOKEN` 时两个收单接口返回 `503 helper_token_required`。设置后，缺少令牌或令牌错误会返回 `401`。

需要重试低利单时，将 KV 绑定为 `INTENT_QUEUE`，独立版每分钟重试一次。未绑定时，低利单直接返回 422。

### 第三方链

接入登记表以外的链，需要在 `CHAIN_IDS` 中添加链 ID，并提供 RPC 和合约地址。以下示例放入 `wrangler.jsonc` 的 `vars`，部署前请替换示例值。

```json
{
  "CHAIN_IDS": "31341",
  "RPC_URL_31341": "https://rpc.example.com",
  "IMPUTEPAY_31341": "<ImputePay 代理地址>"
}
```

任何链的支付流水——官方或自托管——都可以在[付端 dapp](https://pay.stapleport.com) 直接查链（链管理里加一条自建链即可），无需经过任何服务。

### 安全须知

- helper 钱包**只放 gas**。合约把代币从付方直付收款方，helper 只收签名里写死的奖励——它没有能力触碰用户资金。
- `HELPER_PRIVATE_KEY` 只进 Worker secrets，绝不进 `vars/` 或 git。
- `HELPER_TOKEN`（必配）用于挡第三方扫描；它不是协议的鉴权墙——任何人本来就可以自己提交同一份签名。另叠请求体上限与按 IP 限速。

### 本地开发

```bash
npm install
npm test
cp .dev.vars.example .dev.vars            # 填写临时测试钱包私钥与随机令牌
npx wrangler dev --test-scheduled
```

### 项目结构

```
src/
├── worker.js        # 路由：POST /intents、/intents/batch、GET /healthz + cron 重试
├── config.js        # registry 驱动链配置 + env 覆盖
├── lib/
│   ├── verify.js    # 意图形状 + EIP-712 付方恢复
│   ├── precheck.js  # 盈利数学（vendored worker-kit 薄适配）
│   ├── execute.js   # 模拟 → 预检 → 广播
│   └── queue.js     # 可选 KV 重试队列
└── vendor/          # @stapleport/pay-kit + @stapleport/worker-kit（vendored 源码）
```

本仓是 HelperWorker 的**独立发布版**，正本维护在 [Stapleport](https://github.com/Stapleport) monorepo——kit 源码在发布时 vendor 进来。

### 许可

MIT
