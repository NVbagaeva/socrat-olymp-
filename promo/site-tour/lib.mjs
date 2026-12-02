import { chromium } from 'playwright';
export const BASE='http://127.0.0.1:8765';
export async function open(dpr=1){
  const b = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--hide-scrollbars']});
  const ctx = await makeCtx(b,dpr);
  return {b,ctx,page:await ctx.newPage()};
}
export async function makeCtx(b,dpr=2){
  const ctx = await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:dpr,colorScheme:'light',serviceWorkers:'block',reducedMotion:'no-preference'});
  await ctx.addInitScript(()=>{
    let seed=12345; Math.random=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
    try{
      localStorage.setItem('budetege:onboarding:v1',JSON.stringify({welcomeSeen:true,active:null,tours:{}}));
      localStorage.setItem('budetege:cookie-notice:v1',JSON.stringify({seen:true,analytics:false}));
    }catch(e){}
    const fix=(root)=>{const w=document.createTreeWalker(root,4);let n;while(n=w.nextNode()){if(n.nodeValue.includes('127.0.0.1:8765'))n.nodeValue=n.nodeValue.replaceAll('http://127.0.0.1:8765','https://budetege.ru');}
      root.querySelectorAll&&root.querySelectorAll('input').forEach(i=>{if(i.value.includes('127.0.0.1'))i.value=i.value.replaceAll('http://127.0.0.1:8765','https://budetege.ru');});};
    new MutationObserver(()=>fix(document.body)).observe(document,{subtree:true,childList:true,characterData:true});
    const st=document.createElement('style');
    st.textContent='.help-fab{display:none!important} html{scrollbar-width:none} ::-webkit-scrollbar{display:none}';
    document.addEventListener('DOMContentLoaded',()=>document.head.appendChild(st));
  });
  // block analytics
  await ctx.route(/mc\.yandex|metrika|googletag|supabase\.co/, r=>r.abort());
  return ctx;
}
export async function ready(p){
  await p.waitForLoadState('networkidle',{timeout:15000}).catch(()=>{});
  await p.evaluate(async()=>{ await document.fonts.ready;
    await Promise.race([new Promise(r=>setTimeout(r,4000)),Promise.all([...document.images].filter(i=>i.loading!=='lazy').map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})))]);});
  await p.waitForTimeout(1500);
}
