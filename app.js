'use strict';
const $=id=>document.getElementById(id);
const money=n=>'UGX '+Math.round(n).toLocaleString('en-UG');
const isoToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
// Compare calendar dates in UTC so daylight-saving/time-of-day cannot shift the countdown.
const dateObj=s=>new Date(`${s}T00:00:00Z`);
const dayDiff=(a,b)=>Math.round((dateObj(b)-dateObj(a))/86400000);
const defaultState=()=>({plan:{name:'My 14-day plan',start:140000,duration:14,reserve:10,startDate:isoToday()},expenses:[],pinHash:null,ended:false});
let state;try{state=JSON.parse(localStorage.getItem('jmm_state'))||defaultState()}catch{state=defaultState()}
const save=()=>localStorage.setItem('jmm_state',JSON.stringify(state));
const total=()=>state.expenses.reduce((s,e)=>s+e.amount,0);
const balance=()=>state.plan.start-total();
const planEnd=()=>{const d=dateObj(state.plan.startDate);d.setDate(d.getDate()+Number(state.plan.duration));return isoTodayFrom(d)};
function isoTodayFrom(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function remainingDays(){
 const duration=Math.max(0,Number(state.plan.duration)||0);
 const elapsed=Math.max(0,dayDiff(state.plan.startDate,isoToday()));
 return Math.max(0,Math.min(duration,duration-elapsed));
}
function render(){
 const spent=total(),bal=balance(),days=remainingDays(),reserve=state.plan.start*state.plan.reserve/100;
 const available=Math.max(0,bal-reserve),guide=days?available/days:0;
 $('balance').textContent=money(bal);$('spent').textContent=money(spent);
 $('today').textContent=money(state.expenses.filter(e=>e.date===isoToday()).reduce((s,e)=>s+e.amount,0));
 $('daysLeft').textContent=days;$('dailyGuide').textContent=money(guide);
 $('planSummary').textContent=`${state.plan.name} • ${state.plan.duration} days • Started ${state.plan.startDate}`;
 const todaySpent=state.expenses.filter(e=>e.date===isoToday()).reduce((s,e)=>s+e.amount,0);
 let msg=[];
 msg.push(`<p>Your protected reserve is <b>${money(reserve)}</b>. Your available budget after reserve is <b>${money(available)}</b>.</p>`);
 if(bal<0)msg.push('<p class="danger">Your spending is above the starting amount. Review your entries.</p>');
 else if(bal<reserve)msg.push('<p class="danger">You have used money set aside as your reserve. Pause non-essential spending.</p>');
 if(days)msg.push(`<p>Based on your remaining balance, aim for about <b>${money(guide)}</b> per day for the remaining ${days} days.</p>`);
 if(todaySpent>guide&&days)msg.push('<p class="danger">You have spent more than today’s current daily guide. Consider keeping tomorrow lighter.</p>');
 if(!days)msg.push('<p>The plan period has ended. Review your spending before starting another plan.</p>');
 $('advice').innerHTML=msg.join('');
 $('history').innerHTML=state.expenses.length?state.expenses.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).map(e=>`<div class="history-row"><div><b>${escapeHtml(e.item)}</b><small>${e.date} • ${escapeHtml(e.category)}${e.note?' • '+escapeHtml(e.note):''}</small><button class="ghost mini" data-edit="${e.id}">Edit</button><button class="ghost mini danger" data-delete="${e.id}">Delete</button></div><div class="amount">${money(e.amount)}</div></div>`).join(''):'<p class="muted">No expenses recorded yet.</p>';
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
$('date').value=isoToday();
$('expenseForm').addEventListener('submit',e=>{e.preventDefault();const item=$('item').value.trim(),amount=Number($('amount').value);if(!item||!Number.isFinite(amount)||amount<=0)return alert('Enter a valid item and amount.');state.expenses.push({id:Date.now(),item,amount,category:$('category').value,date:$('date').value,note:$('note').value.trim()});save();e.target.reset();$('date').value=isoToday();render()});
$('history').addEventListener('click',e=>{const del=e.target.dataset.delete,edit=e.target.dataset.edit;if(del){if(confirm('Delete this expense?')){state.expenses=state.expenses.filter(x=>x.id!==Number(del));save();render()}}if(edit){const x=state.expenses.find(x=>x.id===Number(edit));if(!x)return;const item=prompt('Item / purpose',x.item);if(item===null)return;const amount=Number(prompt('Amount (UGX)',x.amount));if(!Number.isFinite(amount)||amount<=0)return alert('Invalid amount.');x.item=item.trim()||x.item;x.amount=amount;save();render()}});
function openSettings(){const p=state.plan;$('planName').value=p.name;$('startAmount').value=p.start;$('duration').value=p.duration;$('reserve').value=p.reserve;$('startDate').value=p.startDate;$('settingsDialog').showModal()}
$('settingsBtn').onclick=openSettings;
$('settingsForm').addEventListener('submit',e=>{e.preventDefault();state.plan={name:$('planName').value.trim(),start:Number($('startAmount').value),duration:Number($('duration').value),reserve:Number($('reserve').value),startDate:$('startDate').value};save();$('settingsDialog').close();render()});
$('newPlanBtn').onclick=()=>{if(!confirm('Start a new plan? Your current plan will be downloaded as a backup first.'))return;download('jmm-backup-'+isoToday()+'.json',JSON.stringify(state,null,2),'application/json');state=defaultState();save();openSettings();render()};
$('endPlanBtn').onclick=()=>{if(confirm('End this plan? Your records will remain saved.')){state.ended=true;save();render();alert('Plan marked as ended. Your records are preserved.')}};
async function hash(s){const data=new TextEncoder().encode(s);const digest=await crypto.subtle.digest('SHA-256',data);return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('')}
$('pinSetupBtn').onclick=()=>$('pinDialog').showModal();
$('pinForm').addEventListener('submit',async e=>{e.preventDefault();const a=$('newPin').value,b=$('confirmPin').value;if(a!==b)return alert('PINs do not match.');if(!/^\d{4,8}$/.test(a))return alert('Use 4–8 digits.');state.pinHash=await hash(a);save();$('pinDialog').close();alert('PIN saved.')});
$('lockBtn').onclick=()=>{if(!state.pinHash){$('pinSetupBtn').click();return}lock()};
function lock(){ $('lockScreen').classList.remove('hidden');$('pinInput').value='';$('pinError').textContent='';$('lockMessage').textContent='Enter your PIN to continue';}
$('unlockBtn').onclick=async()=>{if(!state.pinHash){$('lockScreen').classList.add('hidden');return}if(await hash($('pinInput').value)===state.pinHash){$('lockScreen').classList.add('hidden');$('pinInput').value=''}else $('pinError').textContent='Incorrect PIN. Try again.'};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.pinHash)lock()});
function download(name,data,type){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
$('backupBtn').onclick=()=>download('jovanics-money-manager-backup.json',JSON.stringify(state,null,2),'application/json');
$('restoreInput').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const obj=JSON.parse(await f.text());if(!obj.plan||!Array.isArray(obj.expenses))throw Error();state=obj;save();render();alert('Backup restored.')}catch{alert('That backup file is not valid.')}e.target.value=''};
$('exportBtn').onclick=()=>{const rows=[['Date','Item','Category','Amount UGX','Note'],...state.expenses.map(x=>[x.date,x.item,x.category,x.amount,x.note])];const csv=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');download('expenses.csv',csv,'text/csv')};
let deferredPrompt;$('installBtn').onclick=async()=>{if(deferredPrompt){deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$('installBtn').classList.add('hidden')}else alert('In Chrome, open the menu and choose Install app or Add to Home screen.')};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('installBtn').classList.remove('hidden')});
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
if(state.pinHash)lock();render();
