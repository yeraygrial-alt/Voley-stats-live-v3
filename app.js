const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY='voley_stats_live_v4_data';
let roster=JSON.parse(localStorage.getItem(KEY+'_roster')||'null')||[
 {id:1,name:'Jugador 1',number:1,role:'player'},{id:2,name:'Jugador 2',number:2,role:'player'},
 {id:3,name:'Jugador 3',number:3,role:'player'},{id:4,name:'Jugador 4',number:4,role:'player'},
 {id:5,name:'Jugador 5',number:5,role:'player'},{id:6,name:'Jugador 6',number:6,role:'player'},
 {id:7,name:'Jugador 7',number:7,role:'player'},{id:8,name:'Jugador 8',number:8,role:'player'}
];
let match=null;
const posNames={1:'Zaguero derecho',2:'Delantero derecho',3:'Delantero centro',4:'Delantero izquierdo',5:'Zaguero izquierdo',6:'Zaguero centro'};
const order=[1,6,5,4,3,2];
function persist(){localStorage.setItem(KEY+'_roster',JSON.stringify(roster));if(match)localStorage.setItem(KEY+'_match',JSON.stringify(match));$('#saveState').textContent='Guardado local';}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function rosterSelects(){
 const opts=roster.map(p=>`<option value="${p.id}">#${p.number} ${escapeHtml(p.name)}${p.role==='libero'?' · Líbero':''}</option>`).join('');
 $$('.initial-player').forEach(s=>{let old=s.value;s.innerHTML='<option value="">Elegir jugador</option>'+opts;if(old)s.value=old;});
}
function renderRoster(){
 $('#roster').innerHTML=roster.map(p=>`<div class="player-chip"><span><b>#${p.number}</b> ${escapeHtml(p.name)} ${p.role==='libero'?'· Líbero':''}</span><button aria-label="Eliminar" data-del="${p.id}">×</button></div>`).join('');
 $('#roster').querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(match)return alert('No puedes editar la plantilla durante un partido.');roster=roster.filter(p=>p.id!=b.dataset.del);renderAll();});
 rosterSelects();
}
function renderAll(){renderRoster();persist();}
$('#addPlayer').onclick=()=>{
 const name=$('#playerName').value.trim(),number=Number($('#playerNumber').value),role=$('#playerRole').value;
 if(!name)return alert('Escribe el nombre del jugador.');
 if(roster.length>=14)return alert('La plantilla admite un máximo de 14 jugadores.');
 if(role==='libero'&&roster.filter(p=>p.role==='libero').length>=2)return alert('Puedes registrar hasta 2 líberos.');
 if(roster.some(p=>p.number===number))return alert('Ese dorsal ya está utilizado.');
 roster.push({id:Date.now(),name,number,role});$('#playerName').value='';$('#playerNumber').value='';renderAll();
};
function initialLineup(){
 const lineup={};for(const s of $$('.initial-player')){const p=Number(s.value);const pos=Number(s.dataset.pos);if(!p)return null;if(Object.values(lineup).includes(p))return null;lineup[pos]=p;}return lineup;
}
$('#startMatch').onclick=()=>{
 if(roster.filter(p=>p.role==='player').length<6)return alert('Necesitas al menos 6 jugadores de campo.');
 const lineup=initialLineup();if(!lineup)return alert('Asigna seis jugadores distintos a las seis posiciones.');
 match={team:$('#teamName').value.trim()||'Mi equipo',opponent:$('#opponentName').value.trim()||'Rival',rotationMode:$('#rotationMode').value,startMode:$('#startMode').value,serving:$('#startMode').value==='serve',lineup,bench:roster.filter(p=>!Object.values(lineup).includes(p.id)&&p.role==='player').map(p=>p.id),set:1,home:0,away:0,homeSets:0,awaySets:0,subUsed:0,events:[],stats:{},history:[],finished:false};
 $('#setupPanel').classList.add('hidden');$('#reportPanel').classList.add('hidden');$('#matchPanel').classList.remove('hidden');renderMatch();persist();
};
function player(id){return roster.find(p=>p.id===Number(id));}
function log(msg){match.events.unshift(`Set ${match.set} · ${match.home}-${match.away}: ${msg}`);renderEvents();}
function renderCourt(){
 const make=(pos)=>{const p=player(match.lineup[pos]);return `<label><span class="player-card">#${p?.number??'?'} ${escapeHtml(p?.name??'')}</span><small>${posNames[pos]}</small></label>`;};
 $('#frontRow').innerHTML=[4,3,2].map(make).join('');$('#backRow').innerHTML=[5,6,1].map(make).join('');
 $('#serveBadge').textContent=match.serving?'Saque propio':'Saque rival';
 $('#rotationHint').textContent=match.rotationMode==='auto'?'Rotación automática activada: al recuperar el saque, la aplicación rotará una vez.':'Rotación manual activada: pulsa ROTAR cuando tu equipo deba rotar.';
}
function renderSubs(){
 const oncourt=Object.values(match.lineup).map(id=>player(id)).filter(Boolean);
 const eligible=roster.filter(p=>p.role==='player');
 $('#subOut').innerHTML=oncourt.map(p=>`<option value="${p.id}">#${p.number} ${escapeHtml(p.name)}</option>`).join('');
 $('#subIn').innerHTML=match.bench.map(id=>player(id)).filter(Boolean).map(p=>`<option value="${p.id}">#${p.number} ${escapeHtml(p.name)}</option>`).join('');
 $('#subCount').textContent=`${Math.max(0,6-match.subUsed)} sustituciones disponibles`;
 $('#makeSub').disabled=match.subUsed>=6||!match.bench.length;
}
function renderStats(){
 const ids=Object.values(match.lineup).concat(match.bench);const unique=[...new Set(ids)];
 $('#statPlayer').innerHTML=unique.map(id=>{const p=player(id);return p?`<option value="${id}">#${p.number} ${escapeHtml(p.name)}</option>`:''}).join('');
 const st=match.stats[$('#statPlayer').value]||{ace:0,attack:0,block:0,error:0};
 $('#statsSummary').innerHTML=Object.entries({Aces:st.ace,Ataques:st.attack,Bloqueos:st.block,Errores:st.error}).map(([k,v])=>`<div><strong>${v}</strong><span>${k}</span></div>`).join('');
}
function renderEvents(){$('#eventLog').innerHTML=match.events.slice(0,30).map(e=>`<li>${escapeHtml(e)}</li>`).join('')||'<li>Sin movimientos todavía.</li>';}
function renderMatch(){
 $('#matchTitle').textContent=`${match.team} vs ${match.opponent}`;$('#setLabel').textContent=`Set ${match.set}`;
 $('#homeLabel').textContent=match.team.toUpperCase();$('#awayLabel').textContent=match.opponent.toUpperCase();
 $('#homeScore').textContent=match.home;$('#awayScore').textContent=match.away;$('#homeSets').textContent=`${match.homeSets} sets`;$ ('#awaySets').textContent=`${match.awaySets} sets` ;$('#setScore').textContent=`SET ${match.set}`;
 renderCourt();renderSubs();renderStats();renderEvents();
}
function rotate(reason='Rotación manual'){
 const old={...match.lineup};match.lineup[1]=old[2];match.lineup[6]=old[1];match.lineup[5]=old[6];match.lineup[4]=old[5];match.lineup[3]=old[4];match.lineup[2]=old[3];
 log(reason);renderMatch();persist();
}
$('#rotateBtn').onclick=()=>rotate('Rotación manual');
$('#toggleServe').onclick=()=>{
 const was=match.serving;match.serving=!match.serving;
 if(!was&&match.serving&&match.rotationMode==='auto')rotate('Rotación automática al recuperar el saque');
 else{log(match.serving?'Mi equipo obtiene el saque':'El rival obtiene el saque');renderMatch();persist();}
};
function point(side){
 const previous={home:match.home,away:match.away,serving:match.serving};
 if(side==='home')match.home++;else match.away++;
 // Possession is toggled when point winner differs from current serving team.
 const winnerServing=side==='home';
 if(winnerServing!==match.serving){const old=match.serving;match.serving=winnerServing;if(!old&&winnerServing&&match.rotationMode==='auto')rotate('Rotación automática al recuperar el saque');}
 match.history.push({previous,side});renderMatch();persist();
}
$('#homePlus').onclick=()=>point('home');$('#awayPlus').onclick=()=>point('away');
$('#undoPoint').onclick=()=>{const h=match.history.pop();if(!h)return;match.home=h.previous.home;match.away=h.previous.away;match.serving=h.previous.serving;renderMatch();persist();};
$('#makeSub').onclick=()=>{
 const out=Number($('#subOut').value),into=Number($('#subIn').value);if(!out||!into)return alert('Selecciona quién sale y quién entra.');
 const pos=Number(Object.keys(match.lineup).find(k=>match.lineup[k]===out));if(!pos)return;
 const incoming=player(into),outgoing=player(out);
 if(!incoming||incoming.role==='libero')return alert('Los líberos se gestionan por separado; selecciona un jugador de campo.');
 match.lineup[pos]=into;match.bench=match.bench.filter(id=>id!==into);match.bench.push(out);match.subUsed++;
 log(`Sustitución en posición ${pos}: sale #${outgoing.number} ${outgoing.name}, entra #${incoming.number} ${incoming.name}`);
 renderMatch();persist();
};
$$('.stat-btn').forEach(b=>b.onclick=()=>{const id=$('#statPlayer').value;if(!id)return;match.stats[id]??={ace:0,attack:0,block:0,error:0};match.stats[id][b.dataset.stat]++;renderStats();persist();});
$('#statPlayer').onchange=renderStats;
$('#nextSet').onclick=()=>{
 if(!confirm(`¿Cerrar el set ${match.set} y comenzar el siguiente?`))return;
 if(match.home>=25&&match.home-match.away>=2)match.homeSets++;else if(match.away>=25&&match.away-match.home>=2)match.awaySets++;
 match.set++;match.home=0;match.away=0;match.subUsed=0;match.history=[];match.events.unshift(`Comienza el set ${match.set}`);renderMatch();persist();
};
$('#finishMatch').onclick=()=>finish();
function finish(){match.finished=true;$('#matchPanel').classList.add('hidden');$('#reportPanel').classList.remove('hidden');$('#finalReport').innerHTML=`<h2>${escapeHtml(match.team)} ${match.homeSets} — ${match.awaySets} ${escapeHtml(match.opponent)}</h2><p class="muted">Partido finalizado en el set ${match.set}. La plantilla y las estadísticas permanecen guardadas en este dispositivo.</p><h3>Movimientos registrados</h3><ol>${match.events.map(e=>`<li>${escapeHtml(e)}</li>`).join('')}</ol>`;localStorage.setItem(KEY+'_last',JSON.stringify(match));localStorage.removeItem(KEY+'_match');}
$('#backSetup').onclick=()=>{if(confirm('¿Volver a la configuración? El partido en curso se conservará en este dispositivo.')){match=null;$('#matchPanel').classList.add('hidden');$('#setupPanel').classList.remove('hidden');}};
$('#newMatch').onclick=()=>{match=null;$('#reportPanel').classList.add('hidden');$('#setupPanel').classList.remove('hidden');};
const saved=localStorage.getItem(KEY+'_match');
if(saved){try{match=JSON.parse(saved);if(match&&!match.finished){$('#setupPanel').classList.add('hidden');$('#matchPanel').classList.remove('hidden');renderMatch();}}catch(e){}}
renderAll();
if('serviceWorker' in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
