'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

const API = process.env.NEXT_PUBLIC_API_BASE!

export default function Home(){
  const [user, setUser] = useState<{userId:string,address:`0x${string}`}|null>(null)
  const [balance, setBalance] = useState<string>('0')
  const [decimals, setDecimals] = useState<number>(18)

  useEffect(()=>{
    async function init(){
      let uid = localStorage.getItem('uid')
      let addr = localStorage.getItem('addr') as `0x${string}` | null
      if(!uid || !addr){
        const r = await fetch(API + '/api/signup', { method:'POST' })
        const j = await r.json()
        uid = j.userId; addr = j.address
        localStorage.setItem('uid', uid); localStorage.setItem('addr', addr)
      }
      setUser({ userId: uid!, address: addr! })
    }
    init()
  },[])

  useEffect(()=>{
    (async ()=>{
      if(!user) return
      const r = await fetch(API + '/api/balance/' + user.userId)
      const j = await r.json()
      setBalance(j.balance)
      setDecimals(j.decimals)
    })()
  },[user])

  const fmt = (wei:string, dec:number)=>{
    const s = wei.padStart(dec+1,'0')
    const i = s.slice(0, -dec) || '0'
    const f = s.slice(-dec).replace(/0+$/,'')
    return f ? `${i}.${f}` : i
  }

  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-bold">JPYC Gasless Pay</h1>
      <div className="card">
        <p className="text-sm text-gray-600">あなたのアドレス</p>
        <p className="font-mono break-all">{user?.address}</p>
        <p className="mt-2 text-sm text-gray-600">残高（JPYC）</p>
        <p className="text-2xl font-bold">{fmt(balance, decimals)}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link className="btn-primary text-center" href="/pay">支払う</Link>
        <Link className="btn-primary text-center" href="/receive">受け取る</Link>
      </div>
    </main>
  )
}
