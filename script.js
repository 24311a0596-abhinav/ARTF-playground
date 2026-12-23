'use strict';
const ACCOUNT=Object.freeze({email:'admin@artf.test',password:'Artf@1234'});
const $=s=>document.querySelector(s),app=$('#app'),dlg=$('#dlg');
const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const btn=(id,text,x='')=>`<button type="button" id="${id}" data-testid="${id}" ${x}>${text}</button>`;
const input=(id,label,type='text',v='',x='')=>`<label for="${id}">${label} <input id="${id}" data-testid="${id}" name="${id}" type="${type}" value="${esc(v)}" ${x}></label>`;
const select=(id,label,opts,v='')=>`<label for="${id}">${label} <select id="${id}" data-testid="${id}" name="${id}">${opts.map(o=>`<option ${o==v?'selected':''}>${o}</option>`).join('')}</select></label>`;
const on=(id,fn,ev='click')=>{const e=document.getElementById(id);if(e)e['on'+ev]=fn};
let tt;const toast=m=>{$('#toast').textContent=m;clearTimeout(tt);tt=setTimeout(()=>$('#toast').textContent='',4000)};
const day=i=>`2026-${String(1+i%11).padStart(2,'0')}-${String(1+i%27).padStart(2,'0')}`;
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const seed=()=>({
users:range(22,i=>({id:i+1,name:'User '+String(i+1).padStart(2,'0'),email:`user${i+1}@artf.test`,role:['Admin','Tester','Viewer'][i%3],status:i%4?'Active':'Inactive',date:day(i)})),
products:range(32,i=>({id:i+1,name:'Product '+String(i+1).padStart(2,'0'),category:['Hardware','Software','Office','Network'][i%4],price:100+i*37,stock:i%9*3,date:day(i)})),
orders:range(27,i=>({id:i+1,name:'Customer '+(i+1),price:200+i*55,qty:1+i%5,discount:i%3*5,status:['Pending','Shipped','Delivered','Cancelled'][i%4],date:day(i)})),
results:{},draft:{},theme:'light'});
let db;try{db=JSON.parse(localStorage.artf)}catch{}db=db||seed();
const save=()=>{try{localStorage.artf=JSON.stringify(db)}catch{toast('Error: could not save data')}};
const ask=(msg,yes)=>{dlg.innerHTML=`<p>${msg}</p><div class="row">${btn('confirm-yes','Confirm')}${btn('confirm-no','Cancel')}</div>`;dlg.showModal();on('confirm-yes',()=>{dlg.close();yes()});on('confirm-no',()=>dlg.close())};
const total=o=>+(o.price*o.qty*(1-o.discount/100)*1.18).toFixed(2);
const cfg={
users:{f:[['name','text'],['email','email'],['role',['Admin','Tester','Viewer']],['status',['Active','Inactive']],['date','date']],filter:'status'},
products:{f:[['name','text'],['category',['Hardware','Software','Office','Network']],['price','number'],['stock','number'],['date','date']],filter:'category'},
orders:{f:[['name','text'],['price','number'],['qty','number'],['discount','number'],['status',['Pending','Shipped','Delivered','Cancelled']],['date','date']],filter:'status'}};

function table(k){
const c=cfg[k],s={q:'',f:'All',sort:'id',dir:1,page:0,sel:new Set()};
app.innerHTML=`<h1>${k[0].toUpperCase()+k.slice(1)}</h1><div class="row">${input(k+'-search','Search','search')}${select(k+'-filter','Filter by '+c.filter,['All',...c.f.find(x=>x[0]==c.filter)[1]])}${btn(k+'-create','Create '+k.slice(0,-1))}${btn(k+'-bulk','Delete selected')}${k=='users'?btn('users-select-page','Select current page')+btn('users-clear-selection','Clear selection')+btn('users-activate','Activate selected')+btn('users-deactivate','Deactivate selected'):''}${btn(k+'-export','Export CSV')}</div><div id="list"></div>`;
const rows=()=>db[k].filter(r=>Object.values(r).join(' ').toLowerCase().includes(s.q)&&(s.f=='All'||r[c.filter]==s.f)).sort((a,b)=>(a[s.sort]>b[s.sort]?1:a[s.sort]<b[s.sort]?-1:0)*s.dir);
const draw=()=>{const all=rows(),pages=Math.max(1,Math.ceil(all.length/8));s.page=Math.min(s.page,pages-1);const cols=['id',...c.f.map(x=>x[0])];
$('#list').innerHTML=`<p data-testid="${k}-count">${all.length} records, ${s.sel.size} selected</p><div class="scroll"><table id="${k}-table"><thead><tr><th>Select</th>${cols.map(h=>`<th>${btn(k+'-sort-'+h,'Sort '+h)}</th>`).join('')}${k=='orders'?'<th>Total with 18% tax</th>':''}<th>Actions</th></tr></thead><tbody>${all.slice(s.page*8,s.page*8+8).map(r=>{const id=`${k}-${r.id}`;return`<tr data-testid="row-${id}"><td><input type="checkbox" id="select-${id}" data-testid="select-${id}" aria-label="Select record ${r.id}" ${s.sel.has(r.id)?'checked':''}></td>${cols.map(h=>`<td>${esc(r[h])}${h=='stock'?(r.stock==0?' (Out of stock)':r.stock<5?' (Low stock)':''):''}</td>`).join('')}${k=='orders'?`<td>${total(r)}</td>`:''}<td>${btn('view-'+id,'View')}${btn('edit-'+id,'Edit')}${btn('delete-'+id,'Delete')}${k=='products'?btn('inc-'+id,'Add stock')+btn('dec-'+id,'Remove stock'):''}</td></tr>`}).join('')||'<tr><td colspan="10">No records found. Change the search or filter.</td></tr>'}</tbody></table></div><div class="row">${btn(k+'-prev','Previous',s.page?'':'disabled')}<span data-testid="${k}-page">Page ${s.page+1} of ${pages}</span>${btn(k+'-next','Next',s.page<pages-1?'':'disabled')}</div>`;
cols.forEach(h=>on(`${k}-sort-${h}`,()=>{s.dir=s.sort==h?-s.dir:1;s.sort=h;draw()}));
on(k+'-prev',()=>{s.page--;draw()});on(k+'-next',()=>{s.page++;draw()});
all.forEach(r=>{const id=`${k}-${r.id}`;on('select-'+id,e=>{e.target.checked?s.sel.add(r.id):s.sel.delete(r.id);draw()},'change');on('edit-'+id,()=>form(r));
on('view-'+id,()=>{dlg.innerHTML=`<h2>Record ${r.id}</h2>${Object.entries(r).map(([a,b])=>`<p>${a}: ${esc(b)}</p>`).join('')}${k=='orders'?`<p>Invoice subtotal: ${r.price*r.qty}, total: ${total(r)}</p>`:''}${btn('close-dialog','Close')}`;dlg.showModal();on('close-dialog',()=>dlg.close())});
on('delete-'+id,()=>ask(`Delete record ${r.id}?`,()=>remove([r.id])));
on('inc-'+id,()=>{r.stock++;save();draw()});on('dec-'+id,()=>{if(!r.stock)return toast('Error: no inventory available');r.stock--;save();draw()})})};

const remove=ids=>{db[k]=db[k].filter(r=>!ids.includes(r.id));ids.forEach(i=>s.sel.delete(i));save();draw();toast(`Deleted ${ids.length} record(s)`)};

const form=r=>{dlg.innerHTML=`<form id="record-form" novalidate><h2>${r?'Edit':'Create'} record</h2>${c.f.map(([n,t])=>Array.isArray(t)?select('f-'+n,n,t,r?.[n]):input('f-'+n,n,t,r?.[n])).join('')}<p class="err" id="form-error" role="alert"></p><div class="row"><button id="save-record" data-testid="save-record">Save record</button>${btn('cancel-record','Cancel')}</div></form>`;dlg.showModal();on('cancel-record',()=>dlg.close());
on('record-form',e=>{e.preventDefault();const o={id:r?r.id:Math.max(0,...db[k].map(x=>x.id))+1};let err='';
c.f.forEach(([n,t])=>{let v=$('#f-'+n).value.trim();if(!v)err=err||n+' is required';if(t=='number'){v=Number(v);if(!(v>=0&&v<=1e9))err=err||n+' must be between 0 and 1000000000'}o[n]=v});
if(k=='users'){
o.name=String(o.name||'').trim();
o.email=String(o.email||'').trim().toLowerCase();
if(o.name.length<2)err=err||'Name must contain at least 2 characters';
if(o.name.length>80)err=err||'Name cannot exceed 80 characters';
if(!/^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i.test(o.email))err=err||'Enter a valid email address';
if(db.users.some(u=>String(u.email).toLowerCase()===o.email&&u.id!==o.id))err=err||'Email already exists';
if(!['Admin','Tester','Viewer'].includes(o.role))err=err||'Select a valid role';
if(!['Active','Inactive'].includes(o.status))err=err||'Select a valid status';
if(o.date&&!/^\d{4}-\d{2}-\d{2}$/.test(o.date))err=err||'Enter a valid date';
}
if(o.discount>100)err=err||'discount cannot exceed 100';if(k=='orders'&&o.qty<1)err=err||'qty must be at least 1';
if(err)return $('#form-error').textContent=err;
r?Object.assign(r,o):db[k].unshift(o);save();dlg.close();draw();toast('Record saved')},'submit')};

on(k+'-search',e=>{s.q=e.target.value.toLowerCase();s.page=0;draw()},'input');on(k+'-filter',e=>{s.f=e.target.value;s.page=0;draw()},'change');
on(k+'-create',()=>form());on(k+'-bulk',()=>s.sel.size?ask(`Delete ${s.sel.size} records?`,()=>remove([...s.sel])):toast('Error: select at least one record'));
on('users-select-page',()=>{const visible=rows().slice(s.page*8,s.page*8+8);const allSelected=visible.length&&visible.every(u=>s.sel.has(u.id));visible.forEach(u=>allSelected?s.sel.delete(u.id):s.sel.add(u.id));draw();toast(allSelected?'Current page selection cleared':'Current page selected')});
on('users-clear-selection',()=>{s.sel.clear();draw();toast('Selection cleared')});
['activate','deactivate'].forEach(a=>on('users-'+a,()=>{const ids=[...s.sel];if(!ids.length)return toast('Error: select at least one user');db.users.forEach(u=>{if(s.sel.has(u.id))u.status=a=='activate'?'Active':'Inactive'});s.sel.clear();save();draw();toast(`${a=='activate'?'Activated':'Deactivated'} ${ids.length} user(s)`)}));
on(k+'-export',()=>{const a=document.createElement('a');a.href='data:text/csv,'+encodeURIComponent([Object.keys(db[k][0]||{}),...rows().map(Object.values)].map(r=>r.join(',')).join('\n'));a.download=k+'.csv';a.click()});draw()}

function dashboard(){app.innerHTML=`<h1>Dashboard</h1>${input('from','From','date')}${input('to','To','date')}${btn('refresh','Refresh dashboard')}<div id="stats" class="row"></div>`;
const draw=()=>{const a=$('#from').value,b=$('#to').value;if(a&&b&&a>b)return $('#stats').innerHTML='<p class="err" role="alert">From date must be before To date</p>';const o=db.orders.filter(x=>(!a||x.date>=a)&&(!b||x.date<=b));
$('#stats').innerHTML=[['Users',db.users.length],['Products',db.products.length],['Orders',o.length],['Revenue',o.filter(x=>x.status!='Cancelled').reduce((n,x)=>n+total(x),0).toFixed(2)]].map(([n,v])=>`<section data-testid="stat-${n.toLowerCase()}">${n}<h2>${v}</h2></section>`).join('')};
on('from',draw,'change');on('to',draw,'change');on('refresh',()=>{draw();toast('Dashboard refreshed')});draw()}

function forms(){let step=1;const d=db.draft;
const draw=()=>{app.innerHTML=`<h1>Multi-step form</h1><progress max="3" value="${step}" aria-label="Form progress"></progress> Step ${step} of 3<section>${step==1?input('fullname','Full name','text',d.fullname)+input('phone','Phone (10 digits)','tel',d.phone):step==2?select('userrole','Role',['Choose','Viewer','Admin'],d.userrole)+`<div id="extra" ${d.userrole=='Admin'?'':'hidden'}>${input('admincode','Admin code (4 digits)','text',d.admincode)}</div>`:`<p>Name: ${esc(d.fullname)}, phone: ${esc(d.phone)}, role: ${esc(d.userrole)}</p><label><input type="checkbox" id="terms" data-testid="terms"> I accept the terms</label>`}<p class="err" id="ferr" role="alert"></p></section><div class="row">${btn('back','Back',step==1?'disabled':'')}${step<3?btn('next','Next step'):btn('submit-app','Submit application','disabled')}${btn('save-draft','Save draft')}${btn('clear-form','Reset form')}</div>`;
app.querySelectorAll('input,select').forEach(e=>e.oninput=()=>{if(e.id=='terms')return $('#submit-app').disabled=!e.checked;d[e.id]=e.value;if(e.id=='userrole')$('#extra').hidden=e.value!='Admin'});
on('back',()=>{step--;draw()});on('next',()=>{const bad=step==1?(!(d.fullname||'').trim()?'Full name is required':!/^\d{10}$/.test(d.phone)?'Phone must be 10 digits':''):(!d.userrole||d.userrole=='Choose'?'Select a role':d.userrole=='Admin'&&!/^\d{4}$/.test(d.admincode)?'Admin code must be 4 digits':'');if(bad)return $('#ferr').textContent=bad;step++;draw()});
on('save-draft',()=>{save();toast('Draft saved')});on('clear-form',()=>{db.draft={};save();forms()});on('submit-app',()=>{db.draft={};save();toast('Application submitted successfully');forms()})};draw()}

function widgets(){app.innerHTML=`<h1>Components</h1><section><h2>Failed request and retry</h2>${btn('load','Load report')} <span id="result" role="status"></span></section><section><h2>Delayed autocomplete</h2>${input('auto','Find product','search')}<ul id="sugg"></ul></section><section><h2>Drag to reorder</h2><ol id="drag">${['Plan','Build','Test','Release'].map(x=>`<li draggable="true" data-testid="drag-${x}">${x}</li>`).join('')}</ol></section><section><h2>Nested modal, stopwatch, accordion</h2>${btn('outer','Open modal')} ${btn('watch','Start stopwatch')} <span data-testid="time">0</span> s<details><summary data-testid="accordion">More information</summary>Accordion content</details></section>`;
let tries=0,t,w,n=0,from;
on('load',()=>{$('#result').textContent='Loading';$('#load').disabled=true;setTimeout(()=>{if(!$('#load'))return;tries++;$('#load').disabled=false;$('#load').textContent=tries<3?'Retry':'Load report';$('#result').textContent=tries<3?`Request failed. Attempts: ${tries}`:`Report loaded. Attempts: ${tries}`},1000)});
on('auto',e=>{clearTimeout(t);const q=e.target.value.toLowerCase();t=setTimeout(()=>{if($('#sugg'))$('#sugg').innerHTML=q?db.products.filter(p=>p.name.toLowerCase().includes(q)).slice(0,5).map(p=>`<li>${esc(p.name)}</li>`).join('')||'<li>No results</li>':''},600)},'input');
app.querySelectorAll('li[draggable]').forEach(li=>{li.ondragstart=e=>{from=li;e.dataTransfer.setData('text',li.textContent)};li.ondragover=e=>e.preventDefault();li.ondrop=e=>{e.preventDefault();if(from)li.before(from)}});
on('outer',()=>{dlg.innerHTML=`<h2>Outer modal</h2>${btn('inner','Open inner modal')} ${btn('close-outer','Close')}<dialog id="dlg2"><p>Inner modal</p>${btn('close-inner','Close inner')}</dialog>`;dlg.showModal();on('inner',()=>$('#dlg2').showModal());on('close-inner',()=>$('#dlg2').close());on('close-outer',()=>dlg.close())});
on('watch',()=>{if(w){clearInterval(w);w=0;$('#watch').textContent='Start stopwatch';return}$('#watch').textContent='Stop stopwatch';w=setInterval(()=>{const e=$('[data-testid=time]');if(!e)return clearInterval(w);e.textContent=++n},1000)})}

const scen=`Beginner|Log in with valid credentials|Login|Dashboard is shown
Beginner|Reject invalid email format|Users > Create user, enter abc, save|Email error is shown
Beginner|Log out|Press Log out|Login form is shown
Beginner|Switch theme and reload|Press Switch theme, reload|Theme persists
Beginner|Search users|Users > search User 05|One record
Beginner|Open record details|Users > View|Details dialog opens
Beginner|Cancel a deletion|Users > Delete, Cancel|Record remains
Intermediate|Create and delete a user|Create, then delete the user|Record is gone
Intermediate|Combine filter, sort and pages|Products > filter, sort, Next|Order and filter are kept
Intermediate|Reject duplicate email|Create user with user1@artf.test|Duplicate error
Intermediate|Bulk deactivate users|Select two, deactivate|Both Inactive
Intermediate|Bulk delete orders|Select two, delete, confirm|Count drops by 2
Intermediate|Empty search result|Products > search zzz|No records message
Intermediate|Invalid date range|Dashboard: From after To|Range error
Intermediate|Out of stock guard|Remove stock at 0|Inventory error
Advanced|Complete multi-step form|Multi-step form, finish all steps|Success message
Advanced|Verify conditional field|Step 2, select Admin|Admin code appears
Advanced|Preserve data on Back|Go to step 2, press Back|Values remain
Advanced|Validate discount total|Order: price 100, qty 2, discount 10|Total 212.4
Advanced|Retry failed request|Components > Load report, retry twice|Loaded on attempt 3
Advanced|Delayed autocomplete|Type Product 1|Suggestions after delay
Expert|Reorder by drag and drop|Drag Test above Plan|Test is first
Expert|Nested modal|Open outer then inner, close both|No modal left
Expert|Full record lifecycle|Create, edit, save, delete a product|Each change is visible
Expert|Draft survives reload|Fill step 1, save draft, reload|Values remain
Expert|Reset restores data|Delete a user, reset|22 users`.split('\n').map((l,i)=>[`QA-${String(i+1).padStart(3,'0')}`,...l.split('|')]);

function lab(){app.innerHTML='<h1>QA Challenge Lab</h1><p>Precondition for all: demo data reset and signed in (QA-001 starts signed out).</p>'+scen.map(([id,g,t,steps,exp])=>`<section data-testid="${id}"><h2>${id}: ${t}</h2><p>${g}. Objective: verify "${t}".</p><p>Steps: ${steps}</p><p>Expected: ${exp}</p>${select(id+'-status','Status',['Not run','Passed','Failed'],db.results[id])}${btn(id+'-reset','Reset status')}</section>`).join('');
scen.forEach(([id])=>{on(id+'-status',e=>{db.results[id]=e.target.value;save()},'change');on(id+'-reset',()=>{delete db.results[id];save();$(`#${id}-status`).value='Not run'})})}

function login(){app.innerHTML=`<h1>Log in to ARTF</h1><p data-testid="demo-account">Demo account: ${ACCOUNT.email} / ${ACCOUNT.password}</p><form id="login-form" novalidate>${input('email','Email','email')}${input('password','Password','password')}<label><input type="checkbox" id="remember" data-testid="remember"> Remember me</label><div class="row"><button id="login-btn" data-testid="login">Log in</button>${btn('show-pass','Show password')}</div><p class="err" id="lerr" role="alert"></p></form>`;
on('show-pass',()=>{const p=$('#password'),h=p.type=='password';p.type=h?'text':'password';$('#show-pass').textContent=h?'Hide password':'Show password'});
on('login-form',e=>{e.preventDefault();if($('#email').value!==ACCOUNT.email||$('#password').value!==ACCOUNT.password)return $('#lerr').textContent='Invalid email or password';($('#remember').checked?localStorage:sessionStorage).artfAuth='1';route()},'submit')}

const pages={dashboard,users:()=>table('users'),products:()=>table('products'),orders:()=>table('orders'),forms,components:widgets,lab};
const names=['Dashboard','Users','Products','Orders','Multi-step form','Components','QA Challenge Lab'];

function route(){const auth=localStorage.artfAuth||sessionStorage.artfAuth,p=pages[location.hash.slice(1)]?location.hash.slice(1):'dashboard';dlg.close();document.documentElement.dataset.theme=db.theme;
$('#nav').innerHTML=auth?Object.keys(pages).map((k,i)=>`<a id="nav-${k}" data-testid="nav-${k}" href="#${k}" ${k==p?'aria-current="page"':''}>${names[i]}</a>`).join(''):'';
$('#who').textContent=auth?ACCOUNT.email:'';$('#logout-btn').hidden=!auth;auth?pages[p]():login()}

on('theme-btn',()=>{db.theme=db.theme=='dark'?'light':'dark';save();document.documentElement.dataset.theme=db.theme});
on('menu-btn',()=>document.body.classList.toggle('closed'));
on('logout-btn',()=>{delete localStorage.artfAuth;delete sessionStorage.artfAuth;route()});
on('reset-btn',()=>ask('Reset all demo data?',()=>{db=seed();save();route();toast('Demo data restored')}));
addEventListener('hashchange',route);route();
