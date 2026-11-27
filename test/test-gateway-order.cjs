const {chromium}=require(process.env.PLAYWRIGHT_PATH||require.resolve('playwright'))
const fs=require('fs');const src=fs.readFileSync(__dirname+'/../features/gateway-order.js','utf8').replace('export default','window.__f =')
;(async()=>{const b=await chromium.launch();const p=await b.newPage()
await p.setContent(`<div data-slot="bots-roster"><div style="display:grid">
<div id="g"><button aria-expanded="true">Group chats 3</button></div>
<div id="m"><button aria-expanded="true">Local 30</button><div><button aria-expanded="false">bot</button></div></div>
<div id="s"><button aria-expanded="true">My Bot 6</button></div>
<div id="h"><button>Hidden 2</button></div></div></div>`)
await p.addScriptTag({content:src});await p.evaluate(()=>window.__f.register({onDispose(){}}))
await p.waitForTimeout(100)
const tops=await p.evaluate(()=>['g','s','m','h'].map(i=>document.getElementById(i).getBoundingClientRect().top))
const ok=tops.every((t,i)=>i===0||t>tops[i-1]);console.log(ok?'PASS':'FAIL','visual order group, my bot, local, hidden',tops.join(','));await b.close();process.exit(ok?0:1)})()
