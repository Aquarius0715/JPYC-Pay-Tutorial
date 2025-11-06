// api/src/server.ts
import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { randomBytes, randomUUID } from 'crypto'
import { createPublicClient, http, createWalletClient, encodeFunctionData } from 'viem'
import { polygon } from 'viem/chains'
import { privateKeyToAccount } from 'viem/accounts'
import { JPYC_ADDRESS, ERC20_ABI, toEip681Invoice } from './lib/jpyc.js'

// ★ 新しいAccount Kit（Alchemy）のパッケージ構成
import { LocalAccountSigner, createSmartAccountClient } from '@aa-sdk/core'
import { alchemy, alchemyGasAndPaymasterAndDataMiddleware } from '@account-kit/infra'
import { createLightAccount } from '@account-kit/smart-contracts'

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000

// ===== Simple in-memory store (demo) =====
// 本番はDBへ永続化＋KMS/HSMで鍵管理すること
type User = { id: string; address: `0x${string}`; priv?: `0x${string}` }
const users: Record<string, User> = {}

const app = express()
app.use(cors())
app.use(express.json())

// 読み取り用のPublic Client（fallbackを用意）
const pub = createPublicClient({
  chain: polygon,
  transport: http(process.env.RPC_URL || 'https://polygon-rpc.com'),
})

// ---- Health ----
app.get('/health', (_req, res) => res.json({ ok: true }))

// --- signup: EOA自動作成（デモ） ---
// 4337本番では Passkey/MPC 等のSignerを使うのが前提。
// ここではサンプルとして秘密鍵をメモリ保持してアドレス固定。
app.post('/api/signup', async (_req, res) => {
  const id = randomUUID()
  const priv = ('0x' + randomBytes(32).toString('hex')) as `0x${string}`
  const account = privateKeyToAccount(priv)
  users[id] = { id, address: account.address, priv }
  res.json({ userId: id, address: account.address })
})

// --- balance ---
app.get('/api/balance/:userId', async (req, res) => {
  const u = users[req.params.userId]
  if (!u) return res.status(404).json({ error: 'not found' })
  try {
    const [decimals, balance] = await Promise.all([
      pub.readContract({ address: JPYC_ADDRESS, abi: ERC20_ABI, functionName: 'decimals' }),
      pub.readContract({ address: JPYC_ADDRESS, abi: ERC20_ABI, functionName: 'balanceOf', args: [u.address] }),
    ])
    res.json({ address: u.address, balance: balance.toString(), decimals })
  } catch (e: any) {
    console.error(e)
    res.status(500).json({ error: e?.message ?? 'failed to read balance' })
  }
})

// --- invoice (EIP-681) ---
app.post('/api/invoice', (req, res) => {
  const { to, amountWei } = req.body as { to: `0x${string}`, amountWei: string }
  try {
    const uri = toEip681Invoice(to, BigInt(amountWei))
    res.json({ uri })
  } catch (e: any) {
    console.error(e)
    res.status(400).json({ error: 'bad params' })
  }
})

// --- 4337 gasless payment (推奨ルート) ---
// AlchemyのBundler + Gas Manager(Policy) を利用してユーザはガス不要
app.post('/api/pay/4337', async (req, res) => {
  try {
    const { userId, to, amountWei } = req.body as { userId: string; to: `0x${string}`; amountWei: string }
    const u = users[userId]
    if (!u) return res.status(404).json({ error: 'user not found' })

    // Alchemy接続（Bundler/Paymaster）
    if (!process.env.ALCHEMY_API_KEY) throw new Error('ALCHEMY_API_KEY is missing')
    if (!process.env.PAYMASTER_POLICY) throw new Error('PAYMASTER_POLICY is missing')

    const connections = alchemy({
      apiKey: process.env.ALCHEMY_API_KEY!,
      chain: polygon,
    })

    // 署名者: デモではEOA秘密鍵→本番はPasskey/MPC等に置換
    const signer = LocalAccountSigner.privateKeyToAccount(u.priv as `0x${string}`)

    // スマートアカウント作成（Light Account）
    const account = await createLightAccount({
      chain: polygon,
      transport: http(process.env.ALCHEMY_RPC || process.env.RPC_URL || 'https://polygon-rpc.com'),
      signer,
    })

    // SmartAccountClient：AlchemyのBundler + Paymasterミドルウェア
    const client = await createSmartAccountClient({
      chain: polygon,
      account,
      transport: connections.bundler,
      middleware: {
        gasAndPaymasterAndData: alchemyGasAndPaymasterAndDataMiddleware({
          policyId: process.env.PAYMASTER_POLICY!,
        }),
      },
    })

    // JPYC.transfer(to, amount)
    const data = encodeFunctionData({
      abi: ERC20_ABI as any,
      functionName: 'transfer',
      args: [to, BigInt(amountWei)],
    })

    const uoHash = await client.sendUserOperation({ uo: { target: JPYC_ADDRESS, data } })
    const txHash = await client.waitForUserOperationTransaction({ hash: uoHash })
    res.json({ txHash })
  } catch (e: any) {
    console.error(e)
    res.status(500).json({ error: e?.message ?? 'failed' })
  }
})

// --- (任意) permit + relayer（メタトランザクション方式） ---
// ユーザは署名のみ。サーバ（リレー）が permit -> transferFrom を送る。
app.post('/api/pay/permit', async (req, res) => {
  try {
    const { owner, to, amountWei, deadline, v, r, s } = req.body as {
      owner: `0x${string}`; to: `0x${string}`; amountWei: string; deadline: string; v: number; r: `0x${string}`; s: `0x${string}`
    }

    if (!process.env.RELAYER_PK) throw new Error('RELAYER_PK is missing')

    const relayer = createWalletClient({
      chain: polygon,
      transport: http(process.env.RPC_URL || 'https://polygon-rpc.com'),
      account: privateKeyToAccount(process.env.RELAYER_PK as `0x${string}`),
    })

    // 1) permit(owner -> spender = relayer.address)
    await relayer.writeContract({
      address: JPYC_ADDRESS,
      abi: [
        {
          type: 'function', name: 'permit', stateMutability: 'nonpayable',
          inputs: [
            { name: 'owner', type: 'address' }, { name: 'spender', type: 'address' },
            { name: 'value', type: 'uint256' }, { name: 'deadline', type: 'uint256' },
            { name: 'v', type: 'uint8' }, { name: 'r', type: 'bytes32' }, { name: 's', type: 'bytes32' }
          ],
          outputs: []
        }
      ] as const,
      functionName: 'permit',
      args: [owner, relayer.account!.address, BigInt(amountWei), BigInt(deadline), v, r, s],
    })

    // 2) transferFrom(owner -> to)
    const txHash = await relayer.writeContract({
      address: JPYC_ADDRESS,
      abi: [
        {
          type: 'function', name: 'transferFrom', stateMutability: 'nonpayable',
          inputs: [
            { name: 'from', type: 'address' }, { name: 'to', type: 'address' },
            { name: 'value', type: 'uint256' }
          ],
          outputs: [{ type: 'bool' }]
        }
      ] as const,
      functionName: 'transferFrom',
      args: [owner, to, BigInt(amountWei)],
    })

    res.json({ txHash })
  } catch (e: any) {
    console.error(e)
    res.status(500).json({ error: e?.message ?? 'failed' })
  }
})

app.listen(PORT, () => console.log(`API listening on :${PORT}`))
