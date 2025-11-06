# JPYC Gasless Pay – Starter Template (雛形)

JPYC（ERC-20）で **PayPay風の決済体験** を実現する最小構成テンプレート。  
**方式①: ERC‑4337 + Paymaster（推奨）** を既定にし、**方式②: EIP‑681（QR）** も同梱。

## 構成
```
jpyc-pay-app/
  api/      # Express + viem: 4337ガスレス支払い/残高API
  web/      # Next.js + Tailwind: UI（残高/QR読み取り/受取QR）
  docker-compose.yml (任意で後付け可)
```

## 1) セットアップ
- Node.js >= 20 を推奨
- それぞれのディレクトリで `npm i` または `pnpm i`

### API 側の環境変数
`api/.env.example` を `.env` にコピーのうえ設定:
```
RPC_URL=<<YOUR_POLYGON_RPC_URL>>
# 4337 Paymaster（Alchemy例）
ALCHEMY_RPC=<<YOUR_ALCHEMY_RPC_URL>>
PAYMASTER_POLICY=<<YOUR_POLICY_ID>>
# （任意：permit/relay方式で使う）
RELAYER_PK=0x...
```

### Web 側の環境変数
`web/.env.local.example` を `.env.local` にコピー:
```
NEXT_PUBLIC_API_BASE=http://localhost:3000
NEXT_PUBLIC_CHAIN_ID=137
```

## 2) 起動
ターミナルを2つ開くか、tmux等を利用:

```
# API
cd api
npm run dev

# Web
cd web
npm run dev
```

- Web: http://localhost:3001 （ポートは package.json 参照）
- API: http://localhost:3000

## 3) フロー
1. サインアップ → バックエンドが **EOA/スマートアカウント** を自動作成（デモではメモリ保持）  
2. ホームで **残高表示**（JPYCの `balanceOf` 読み取り）  
3. **支払う**：QRスキャン（EIP‑681形式）→ 4337でガス無料送金  
4. **受け取る**：自分のEIP‑681請求QRを生成表示

> 本雛形は最小実装です。プロダクションでは **鍵管理(KMS/HSM)**、**監査ログ**、**KYC/規約**、**DB永続化**、**着金監視worker** 等を追加してください。
