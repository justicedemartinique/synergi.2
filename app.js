const $=i=>document.getElementById(i), db=supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
let me=null,D={events:[],messages:[],moyens:[],profiles:[]},channel;
const say=t=>$('info').textContent=t;
const el=(t,x,c)=>{const e=document.createElement(t);e.textContent=x;if(c)e.className=c;return e};
const btn=(t,f)=>{const b=el('button',t);b.onclick=f;return b};
async function act(q){const{error}=await q;if(error){say('Erreur : '+error.message);return false}say('');await load();return true}
const ev=()=>D.events.find(e=>e.id==$('event').value);
const mine=k=>D[k].filter(x=>x.event_id==$('event').value);
const date=d=>new Date(d).toLocaleString('fr-FR',{timeZone:'America/Martinique',dateStyle:'short',timeStyle:'short'});

async function start(){
  const{data:{session}}=await db.auth.getSession();
  $('auth').hidden=!!session;$('out').hidden=!session;$('app').hidden=true;
  if(!session)return;
  const{data,error}=await db.from('profiles').select().eq('id',session.user.id).single();
  if(error)return say('Profil illisible : '+error.message);
  me=data;
  if(me.role=='attente')return say('Compte en attente de validation. Rechargez la page après accord d’un administrateur.');
  $('app').hidden=false;$('tabAdmin').hidden=me.role!='admin';
  await load();
  channel??=db.channel('cod').on('postgres_changes',{event:'*',schema:'public'},load).subscribe();
}
async function load(){
  for(const k in D){const{data,error}=await db.from(k).select().order('created_at',{ascending:false});if(error)return say('Erreur : '+error.message);D[k]=data}
  draw();
}
function draw(){
  const sel=$('event').value;
  $('event').replaceChildren(...D.events.map(e=>new Option(e.name,e.id)));
  if(D.events.some(e=>e.id==sel))$('event').value=sel;
  const e=ev(),msg=mine('messages'),moy=mine('moyens'),open=e&&e.status!='Clos';
  $('send').disabled=$('madd').disabled=!open;
  if(e)$('status').value=e.status;
  $('stats').replaceChildren(...[['Statut',e?e.status:'Aucun'],['Messages',msg.length],['Urgents',msg.filter(m=>m.priority=='Urgent').length],['Moyens engagés',moy.filter(m=>m.engaged).length+' / '+moy.length]].map(([a,b])=>{const d=el('div',a,'stat');d.append(el('strong',b));return d}));
  $('log').replaceChildren(...msg.map(m=>el('div',`${date(m.created_at)} | ${m.author} | ${m.category} | ${m.priority}\n${m.body}`,'item '+m.priority)));
  $('mlist').replaceChildren(...moy.map(m=>{const d=el('div',`${m.name} : ${m.engaged?'Engagé':'Disponible'} `,'item');if(open)d.append(btn(m.engaged?'Libérer':'Engager',()=>act(db.from('moyens').update({engaged:!m.engaged}).eq('id',m.id))));return d}));
  $('users').replaceChildren(...D.profiles.filter(p=>p.id!=me.id).map(p=>{const d=el('p',`${p.pseudo} (${p.service}) : ${p.role} `);for(const[t,r]of[['Membre COD','membre'],['Administrateur','admin'],['Suspendre','attente']])d.append(btn(t,()=>act(db.from('profiles').update({role:r}).eq('id',p.id))));return d}));
}
const creds=()=>({email:$('email').value.trim(),password:$('pass').value});
$('login').onclick=async()=>{const{error}=await db.auth.signInWithPassword(creds());if(error)return say('Connexion refusée : '+error.message);say('');start()};
$('signup').onclick=async()=>{const pseudo=$('pseudo').value.trim();if(!pseudo)return say('Indiquez un nom de personnage.');const{error}=await db.auth.signUp({...creds(),options:{data:{pseudo,service:$('service').value}}});if(error)return say('Erreur : '+error.message);say('Compte créé. Confirmez votre e-mail si demandé, puis attendez la validation.');start()};
$('out').onclick=async()=>{await db.auth.signOut();location.reload()};
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>document.querySelectorAll('nav button').forEach(x=>{x.classList.toggle('on',x==b);$(x.dataset.v).hidden=x!=b}));
document.querySelector('nav button').classList.add('on');
$('event').onchange=()=>{$('report').value='';draw()};
$('send').onclick=async()=>{const body=$('body').value.trim();if(body&&await act(db.from('messages').insert({event_id:ev().id,priority:$('prio').value,category:$('cat').value,body})))$('body').value=''};
$('madd').onclick=async()=>{const name=$('mname').value.trim();if(name&&await act(db.from('moyens').insert({event_id:ev().id,name})))$('mname').value=''};
$('eadd').onclick=async()=>{const name=$('ename').value.trim();if(name&&await act(db.from('events').insert({name})))$('ename').value=''};
$('status').onchange=()=>ev()&&act(db.from('events').update({status:$('status').value}).eq('id',ev().id));
$('sit').onclick=()=>{const e=ev();if(!e)return;$('report').value=`EXERCICE, JEU DE RÔLE\nPOINT DE SITUATION du ${date(Date.now())}\n${e.name} : ${e.status}\n\n`+mine('messages').reverse().map(m=>`- ${date(m.created_at)} [${m.category}] ${m.author} : ${m.body}`).join('\n')+'\n\nMOYENS\n'+mine('moyens').map(m=>`- ${m.name} : ${m.engaged?'Engagé':'Disponible'}`).join('\n')};
start();
