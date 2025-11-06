'use client'
import { useEffect, useRef, useState } from 'react'
import { BrowserQRCodeReader } from '@zxing/browser'
import { API_BASE } from '@/lib/api'

function parseEip681(uri: string){
  // format: ethereum:<contract>/transfer?address=<to>&uint256=<amount>@<chainId>
  const raw = uri.replace(/^ethereum:/, 'https://dummy/')
  const url = new URL(raw)
  const addr = url.searchParams.get('address') || ''
  const amount = url.searchParams.get('uint256') || '0'
  return { to: addr as `0x${string}`, amountWei: amount }
}

export default function PayPage(){
  const videoRef = useRef<HTMLVideoElement>(null)
  const [uri, setUri] = useState<string>('')
  const [scanning, setScanning] = useState(false)
  const [sending, setSending] = useState(false)

  async function scan(){
    setScanning(true)
    const codeReader = new BrowserQRCodeReader()
    const devices = await BrowserQRCodeReader.listVideoInputDevices()
    const deviceId = devices[0]?.deviceId
    if(!deviceId){ alert('カメラが見つかりません'); setScanning(false); return }
    const result = await codeReader.decodeOnceFromVideoDevice(deviceId, videoRef.current!)
    setUri(result.getText())
    setScanning(false)
  }

  async function pay(){
    try{
      setSending(true)
      const { to, amountWei } = parseEip681(uri)
      const userId = localStorage.getItem('uid')
      const r = await fetch(API_BASE + '/api/pay/4337', {
        method: 'POST',
        headers: { 'Content-Type':'application/json' },
        body: JSON.stringify({ userId, to, amountWei })
      })
      const j = await r.json()
      if(j.txHash) alert('送信しました: ' + j.txHash)
      else alert('失敗: ' + (j.error ?? 'unknown'))
    } finally{
      setSending(false)
    }
  }

  return (
    <main className="space-y-4">
      <h2 className="text-xl font-bold">支払う</h2>
      <div className="card space-y-2">
        <video ref={videoRef} className="w-full rounded-lg" />
        <button className="btn-primary" onClick={scan} disabled={scanning}>
          {scanning ? '読み取り中…' : 'QRを読み取る'}
        </button>
        {uri && (
          <div className="mt-4">
            <p className="text-sm break-all">読み取りURI:</p>
            <p className="font-mono break-all">{uri}</p>
            <button className="btn-primary mt-3" onClick={pay} disabled={sending}>この内容で支払う</button>
          </div>
        )}
      </div>
    </main>
  )
}
