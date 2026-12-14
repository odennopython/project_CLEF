// PF（docs/127 §8.29）：pf_stagestart.js の TRACE=1 のトレースで、本体の長い仕事（50ms 超）を「swiftshader の描き終わりの待ち（WaitForGetOffset）」と「本体の仕事（own）」に分ける。
//   node tools/pf_trace_split.js <trace.json の絶対パス>
const ev=require(process.argv[2]);
const names={};for(const e of ev) if(e.ph==="M"&&e.name==="thread_name") names[e.pid+":"+e.tid]=e.args.name;
const cnt={};for(const e of ev){const k=e.pid+":"+e.tid; if(names[k]==="CrRendererMain") cnt[k]=(cnt[k]||0)+1;}
const main=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0][0];
const M=ev.filter(e=>e.pid+":"+e.tid===main && e.ph==="X" && e.dur);
const tasks=M.filter(e=>e.name==="ThreadControllerImpl::RunTask").sort((a,b)=>a.ts-b.ts);
const t0=tasks[0].ts;
const rows=[];
for(const t of tasks){ if(t.dur<50000) continue; const kids=M.filter(e=>e.ts>=t.ts&&e.ts+e.dur<=t.ts+t.dur); const w=kids.filter(k=>k.name==="CommandBufferProxyImpl::WaitForGetOffset").reduce((a,k)=>a+k.dur,0); const js=kids.filter(k=>k.name==="FunctionCall"||k.name==="v8.callFunction").reduce((a,k)=>Math.max(a,k.dur),0); rows.push({at:((t.ts-t0)/1e6).toFixed(2),ms:Math.round(t.dur/1000),gpuWait:Math.round(w/1000),own:Math.round((t.dur-w)/1000)}); }
const sw=rows.map(r=>r.gpuWait).sort((a,b)=>a-b);
console.log("tasks>50",rows.length,"own>100",rows.filter(r=>r.own>100).length,"own>50",rows.filter(r=>r.own>50).length,"gpuWait med",sw[sw.length>>1],"max",sw[sw.length-1]);
console.log(rows.filter(r=>r.ms>100||r.own>50).map(r=>`${r.at}:${r.ms}(gpu${r.gpuWait}/own${r.own})`).join(" "));
