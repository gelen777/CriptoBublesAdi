// Проверка адаптеров бирж на живых API: node tools/extest.js (запускается в GitHub Actions)
const fs=require('fs');const html=fs.readFileSync('app/src/main/assets/index.html','utf8');
const a=html.indexOf('/* ================= БИРЖИ'),b=html.indexOf('let exOk=0;');
let code=html.slice(a,b);
global.window={};global.LS={get:()=>null,set:()=>{}};global.AS={ex:'binance',mkt:'spot'};global.document={hidden:false};
global.coins=new Map();global.mkCoin=()=>{};
eval(code.replace(/^const /gm,'var ').replace(/^let /gm,'var '));
(async()=>{
  const res=[];
  const ONLY=process.argv[2];for(const [id,name,sp,fu] of EXL){if(id==='binance'||!sp||(ONLY&&!ONLY.split(',').includes(id)))continue;
    for(const f of [0,1]){if(f&&!fu)continue;const mk=f?'fut':'spot';AS.ex=id;const tag=name+' '+mk;
      try{const t0=Date.now();const L=await exTickers(mk,id);const btc=L.find(x=>x.s==='BTCUSDT'),eth=L.find(x=>x.s==='ETHUSDT');
        const big=L.filter(x=>x.q>50000).length;
        console.log(`\n== ${tag}: tickers ${L.length} (>$50K: ${big}) ${Date.now()-t0}ms BTC p=${btc&&btc.p} o=${btc&&btc.o} q=${btc&&Math.round(btc.q)} h=${btc&&btc.h} l=${btc&&btc.l} ch=${btc&&((btc.p/btc.o-1)*100).toFixed(2)}% ETH q=${eth&&Math.round(eth.q)}`);
        const sym=btc?'BTCUSDT':L[0].s,P=(btc||L[0]).p;
        for(const iv of ['1m','5m','15m','1h','4h','1d','1w']){
          try{const lim=iv==='1h'?1000:iv==='4h'?600:230;const k=await exK(mk,sym,iv,lim);const asc=k.every((r,i)=>!i||r[0]>k[i-1][0]),last=k[k.length-1];
            const gap=k.length>1?(k[k.length-1][0]-k[k.length-2][0])/IVMS[iv]:0;
            const ok=asc&&k.length>0&&Math.abs(last[4]/P-1)<.03&&Math.abs(gap-1)<.01&&Date.now()-last[0]<2*IVMS[iv]+6e4&&last[2]>=last[3];
            console.log(`  ${ok?'OK ':'BAD'} kl ${iv} n=${k.length}/${lim} asc=${asc} gap=${gap.toFixed(2)} lastAge=${((Date.now()-last[0])/6e4).toFixed(0)}m c=${last[4]} o=${last[1]} h=${last[2]} l=${last[3]} q=${Math.round(last[7])}`)}
          catch(e){console.log(`  ERR kl ${iv}: ${e.message}`)}}
        try{const e=Date.now()-3*864e5,k=await exK(mk,sym,'1h',200,e);console.log(`  ${k.length&&k[k.length-1][0]<=e?'OK ':'BAD'} history end: n=${k.length} last<=end ${k.length&&k[k.length-1][0]<=e}`)}catch(e){console.log('  ERR history',e.message)}
        try{const d=await exD(mk,sym);const bb=+d.bids[0][0],ba=+d.asks[0][0],usd=d.bids.slice(0,20).reduce((s,x)=>s+x[0]*x[1],0);
          console.log(`  ${bb<ba&&Math.abs(bb/P-1)<.02?'OK ':'BAD'} depth bids=${d.bids.length} asks=${d.asks.length} best ${bb}/${ba} top20 bids $${Math.round(usd)}`)}catch(e){console.log('  ERR depth',e.message)}
        console.log('  url',exUrl(f,sym));
      }catch(e){console.log(`\n== ${tag}: ERR tickers ${e.message}`)}
    }}
})();
