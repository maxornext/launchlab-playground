# LaunchLab Playground (Vercel Ready)

一个最小可用的网页 dApp：连接 Phantom/Backpack/Solflare，在线调用 Raydium **LaunchLab** 的 `create_platform_config`，创建你的平台。

## 一键部署到 Vercel（推荐）
1. 访问 https://vercel.com/new
2. 选择 **Import → Upload**，把本项目 ZIP 直接上传（或先推到 GitHub 再导入）
3. Framework 选择 **Other**（或自动识别 Vite），Build 命令：`vite build`（已在 package.json 配好），Output: `dist`
4. 点击 **Deploy**，完成后访问你的域名即可使用

> 如果 Vercel 没自动识别，手动设置：
> - Build Command: `npm run build`
> - Output Directory: `dist`
> - Install Command: `npm install`

## 本地开发（可选）
```bash
npm i
npm run dev
```

## 使用方法
- 连接钱包 → 填平台信息 → Create Platform → Phantom 签名
- 成功后返回 **Platform Config PDA** 与 **Solscan 链接**

## 注意
- 费率单位：**bps×100**（2% = 200）
- 会扣 ~0.0075 SOL 租金 + 少量 gas
- 默认 RPC: `https://api.mainnet-beta.solana.com`，可在页面里更改

