# API (Express + viem)

- `POST /api/signup` → { userId, address }
- `GET  /api/balance/:userId` → { address, balance, decimals }
- `POST /api/invoice` { to, amountWei } → { uri (EIP-681) }
- `POST /api/pay/4337` { userId, to, amountWei } → { txHash }  ← 推奨
- `POST /api/pay/permit` { owner,to,amountWei,deadline,v,r,s } → { txHash }（任意）

> 4337は Paymaster（ALCHEMY_RPC/PAYMASTER_POLICY）が必要。permitは RELAYER_PK が必要。
