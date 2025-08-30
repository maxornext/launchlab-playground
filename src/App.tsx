import React, { useMemo, useState } from 'react'
import { Connection, clusterApiUrl, PublicKey } from '@solana/web3.js'
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base'
import { ConnectionProvider, WalletProvider, useWallet } from '@solana/wallet-adapter-react'
import { WalletModalProvider, WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import { PhantomWalletAdapter, SolflareWalletAdapter, BackpackWalletAdapter } from '@solana/wallet-adapter-wallets'

import { PlatformConfig, TxVersion, LAUNCHPAD_PROGRAM } from '@raydium-io/raydium-sdk-v2'
import BN from 'bn.js'

const CPSWAP_CONFIG_MAINNET = new PublicKey('D4FPEruKEHrG5TenZ2mpDGEfu1iUvTiqBxvpU8HLBvC2')

function CreatorCard() {
  const { publicKey, signTransaction } = useWallet()
  const [name, setName] = useState('')
  const [web, setWeb] = useState('')
  const [img, setImg] = useState('')
  const [fee, setFee] = useState('200')
  const [creatorFee, setCreatorFee] = useState('0')
  const [rpc, setRpc] = useState('https://api.mainnet-beta.solana.com')
  const [txSig, setTxSig] = useState<string | null>(null)
  const [pda, setPda] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const canSubmit = !!publicKey && !!signTransaction && name && web && img && fee !== '' && creatorFee !== ''

  const onCreate = async () => {
    setErr(null); setTxSig(null); setPda(null)
    try {
      if (!publicKey || !signTransaction) throw new Error('请先连接钱包（Phantom / Solflare / Backpack）')
      const connection = new Connection(rpc, { commitment: 'finalized' })

      const platformParams = {
        name: name.trim(),
        web: web.trim(),
        img: img.trim(),
        feeRate: new BN(Number(fee)),
        creatorFeeRate: new BN(Number(creatorFee)),
        migrateNftInfo: { platformScale: new BN(0), creatorScale: new BN(0), burnScale: new BN(0) },
      } as const

      setLoading(true)
      const { tx, platformConfig } = await PlatformConfig.createTx({
        connection,
        owner: publicKey,
        feeWallet: publicKey,
        nftWallet: publicKey,
        cpSwapConfigId: CPSWAP_CONFIG_MAINNET,
        platformParams,
        txVersion: TxVersion.LEGACY,
      })

      tx.feePayer = publicKey
      tx.recentBlockhash = (await connection.getLatestBlockhash('finalized')).blockhash

      const signed = await signTransaction(tx)
      const raw = signed.serialize()
      const sig = await connection.sendRawTransaction(raw, { skipPreflight: false })
      await connection.confirmTransaction(sig, 'finalized')

      setTxSig(sig)
      setPda(platformConfig.toBase58())
    } catch (e: any) {
      console.error(e)
      setErr(e?.message || String(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{borderRadius:16, border:'1px solid #e5e7eb', boxShadow:'0 1px 2px rgba(0,0,0,0.04)', background:'#fff', padding:24}}>
      <div>
        <h2 style={{fontSize:18, fontWeight:600}}>Create a LaunchLab Platform</h2>
        <p style={{fontSize:13, color:'#64748b', marginTop:6}}>
          调用 Raydium LaunchLab 的 <code>create_platform_config</code> 在主网上创建你的子平台。
        </p>
      </div>

      <div style={{display:'grid', gap:12, marginTop:16}}>
        <label>
          <div style={{fontSize:13, fontWeight:500}}>Platform Name</div>
          <input style={inp} placeholder='America / Banana Labs' value={name} onChange={(e)=>setName(e.target.value)} />
        </label>
        <label>
          <div style={{fontSize:13, fontWeight:500}}>Website URL</div>
          <input style={inp} placeholder='https://example.com' value={web} onChange={(e)=>setWeb(e.target.value)} />
        </label>
        <label>
          <div style={{fontSize:13, fontWeight:500}}>Logo (IPFS/HTTPS)</div>
          <input style={inp} placeholder='https://ipfs.io/ipfs/...' value={img} onChange={(e)=>setImg(e.target.value)} />
        </label>
        <div style={{display:'grid', gap:12, gridTemplateColumns:'1fr 1fr'}}>
          <label>
            <div style={{fontSize:13, fontWeight:500}}>Platform Fee (bps×100)</div>
            <input type='number' min={0} style={inp} placeholder='200 = 2.00%' value={fee} onChange={(e)=>setFee(e.target.value)} />
          </label>
          <label>
            <div style={{fontSize:13, fontWeight:500}}>Creator Fee (bps×100)</div>
            <input type='number' min={0} style={inp} placeholder='0' value={creatorFee} onChange={(e)=>setCreatorFee(e.target.value)} />
          </label>
        </div>
        <label>
          <div style={{fontSize:13, fontWeight:500}}>RPC Endpoint</div>
          <input style={inp} placeholder='https://api.mainnet-beta.solana.com' value={rpc} onChange={(e)=>setRpc(e.target.value)} />
          <div style={{fontSize:12, color:'#64748b'}}>建议使用你自己的高可用 RPC，默认官方也可。</div>
        </label>
      </div>

      <div style={{display:'flex', alignItems:'center', gap:12, marginTop:12}}>
        <button onClick={onCreate} disabled={!canSubmit || loading} style={{borderRadius:14, padding:'10px 16px', background:'#000', color:'#fff', opacity:(!canSubmit || loading)?0.4:1}}>
          {loading ? 'Creating...' : 'Create Platform'}
        </button>
        <span style={{fontSize:12, color:'#64748b'}}>会扣 ~0.0075 SOL 租金 + 少量 gas。</span>
      </div>

      {err && <div style={{borderRadius:12, border:'1px solid #fecaca', background:'#fef2f2', color:'#b91c1c', padding:12, fontSize:13, marginTop:12}}>错误：{err}</div>}

      {(txSig || pda) && (
        <div style={{borderRadius:12, border:'1px solid #e5e7eb', background:'#f8fafc', padding:12, fontSize:13, marginTop:12}}>
          {pda && <div><span style={{fontWeight:600}}>Platform Config PDA: </span><code style={{wordBreak:'break-all'}}>{pda}</code></div>}
          {txSig && <div><span style={{fontWeight:600}}>Transaction: </span><a href={`https://solscan.io/tx/${txSig}`} target='_blank' rel='noreferrer'>{txSig}</a></div>}
        </div>
      )}
    </div>
  )
}

const inp: React.CSSProperties = { width:'100%', borderRadius:12, border:'1px solid #e5e7eb', padding:'10px 12px', outline:'none' }

function Shell() {
  const network = WalletAdapterNetwork.Mainnet
  const endpoint = useMemo(() => clusterApiUrl('mainnet-beta'), [])
  const wallets = useMemo(() => [ new PhantomWalletAdapter(), new SolflareWalletAdapter({ network }), new BackpackWalletAdapter() ], [network])

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <div style={{minHeight:'100vh', background:'linear-gradient(#f8fafc,#fff)'}}>
            <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'16px 24px',borderBottom:'1px solid #e5e7eb',position:'sticky',top:0,background:'#ffffffcc',backdropFilter:'blur(8px)'}}>
              <div style={{fontWeight:700,fontSize:18}}>LaunchLab Playground • Create Platform</div>
              <WalletMultiButton />
            </header>
            <main style={{maxWidth:900, margin:'0 auto', padding:'32px 24px'}}>
              <CreatorCard />
              <div style={{marginTop:24, fontSize:12, color:'#64748b'}}>Program: {LAUNCHPAD_PROGRAM.toBase58()}</div>
            </main>
          </div>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  )
}

export default function App(){ return <Shell/> }
