// 本体の js・json・頁から日本語の文字列を全部抜く。使い方：node nuku.mjs <choso/dev> <公開版の assets/world/index.json> <出力 zen.json>（acorn と acorn-walk が要る）
import * as A from 'acorn';import * as K from 'acorn-walk';import fs from 'fs';import path from 'path';
const R=process.argv[2].replace(/\/?$/,'/'),J=/[ぁ-んァ-ヶ一-龥]/,out=[];
const js=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?js(d+e.name+'/'):/\.js$/.test(e.name)?[d+e.name]:[]);
for(const f of js(R+'js/')){const s=fs.readFileSync(f,'utf8');let t;try{t=A.parse(s,{ecmaVersion:'latest',sourceType:'module',locations:true})}catch(e){console.log('読めない',f,e.message);continue}
const rel=f.slice(R.length);const add=(v,n,k,ctx)=>{if(J.test(v))out.push({f:rel,l:n.loc.start.line,c:n.loc.start.column,k,v,ctx})};
K.fullAncestor(t,(n,an)=>{const p=an[an.length-2];let ctx='';for(let i=an.length-2;i>=0;i--){const a=an[i];if(a.type==='Property'&&!ctx)ctx=a.key.name??a.key.value??'';if(a.type==='CallExpression'){ctx+='<'+(a.callee.name??a.callee.property?.name??'');break}if(a.type==='VariableDeclarator'){ctx+='@'+(a.id.name??'');break}}
if(n.type==='Literal'&&typeof n.value==='string'){if(p?.type==='Property'&&p.key===n)add(n.value,n,'key',ctx);else add(n.value,n,'str',ctx)}if(n.type==='TemplateElement')add(n.value.cooked??'',n,'tpl',ctx)})}
const walk=(o,p,f)=>{if(typeof o==='string'){if(J.test(o))out.push({f,l:0,c:0,k:'json',v:o,ctx:p})}else if(o&&typeof o==='object')for(const k in o){if(J.test(k))out.push({f,l:0,c:0,k:'jkey',v:k,ctx:p});walk(o[k],p+'/'+k,f)}};
const jf=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?jf(d+e.name+'/'):/\.json$/.test(e.name)?[d+e.name]:[]);
for(const f of jf(R+'shisan/')){walk(JSON.parse(fs.readFileSync(f,'utf8')),'',f.slice(R.length))}
walk(JSON.parse(fs.readFileSync(process.argv[3],'utf8')),'','(公開版) assets/world/index.json');
const h=fs.readFileSync(R+'index.html','utf8');h.split('\n').forEach((x,i)=>{const y=x.replace(/<style[\s\S]*?<\/style>/g,'').replace(/<!--.*?-->/g,'');for(const m of y.matchAll(/>([^<>]*[ぁ-んァ-ヶ一-龥][^<>]*)</g))out.push({f:'index.html',l:i+1,c:0,k:'html',v:m[1],ctx:''})});
fs.writeFileSync(process.argv[4],JSON.stringify(out));const c={};for(const o of out){const q=c[o.f]??={n:0,u:new Set,ch:0};q.n++;if(!q.u.has(o.v)){q.u.add(o.v);q.ch+=o.v.length}}
console.log(out.length);for(const [f,q] of Object.entries(c).sort((a,b)=>b[1].ch-a[1].ch).slice(0,60))console.log(q.u.size,q.ch,f)
