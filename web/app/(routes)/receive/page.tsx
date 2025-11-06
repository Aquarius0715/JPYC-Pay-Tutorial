'use client'
import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { API_BASE } from '@/lib/api'

export default function ReceivePage(){
  const [amount, setAmount] = useState<string>('100') // JPYC amount (decimal string)
  const [uri, setUri] = useState<string>('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(()=>{ generate() }, [])

  async function generate(){
    const addr = localStorage.getItem('addr') as `0x${string}`
    if(!addr) return
    const decimals = 18n
    // to Wei
    const [intPart, fracPart=''] = amount.split('.')
    const fracPadded = (fracPart + '0'.repeat(Number(decimals))).slice(0, Number(decimals))
    const wei = BigInt(intPart||'0') * (10n**decimals) + BigInt(fracPadded||'0')
    const r = await fetch(API_BASE + '/api/invoice', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ to: addr, amountWei: wei.toString() })
    })
    const j = await r.json()
    setUri(j.uri)
    if(canvasRef.current) await QRCode.toCanvas(canvasRef.current, j.uri, { width: 280 })
  }

  return (
    <main className="space-y-4">
      <h2 className="text-xl font-bold">受け取る</h2>
      <div className="card space-y-3">
        <label className="block">
          <span className="text-sm">金額（JPYC）</span>
          <input className="mt-1 w-full border rounded-md p-2" value={amount} onChange={e=>setAmount(e.target.value)} />
        </label>
        <button className="btn-primary" onClick={generate}>QR生成</button>
        <canvas ref={canvasRef} className="mx-auto" />
        {uri && <p className="text-xs break-all font-mono">{uri}</p>}
      </div>
    </main>
  )
}
