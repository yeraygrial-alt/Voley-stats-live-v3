const STORE="voley-stats-live-v3";
const FUNDAMENTALS={
 "Saque":["Punto directo","Saque difícil","Positivo","Error"],
 "Recepción":["Perfecta","Positiva","Negativa","Error"],
 "Colocación":["Perfecta","Positiva","Forzada","Error"],
 "Ataque":["Punto directo","Ventaja","Continuidad rival","Error"],
 "Bloqueo":["Punto directo","Toque positivo","Continuidad","Error"],
 "Defensa":["Perfecta","Positiva","Difícil","Error"],
 "Free":["Perfecta","Positiva","Negativa","Error"]
};
const GOOD=["Punto directo","Saque difícil","Positivo","Perfecta","Positiva","Ventaja","Toque positivo"];
let db=load(),tab="home",selectedPlayer=null,selectedFund=null,showRatings=false;
function ensurePlayerRegistry(){db.players=Array.isArray(db.players)?db.players:[];db.teams=db.teams||[];db.matches=db.matches||[];db.teams.forEach(t=>{t.players=t.players||[];t.players.forEach(p=>{let saved=db.players.find(x=>x.id===p.id);if(!saved)db.players.push({...p});else{if(!saved.photo&&p.photo)saved.photo=p.photo;if(!saved.name)saved.name=p.name;if(!saved.number)saved.number=p.number;}})});db.players.forEach(p=>{db.teams.forEach(t=>{let local=t.players.find(x=>x.id===p.id);if(local){local.name=p.name;local.number=p.number;local.photo=p.photo||local.photo;local.position=p.position??local.position;local.libero=!!p.libero;}})});}
ensurePlayerRegistry();
function fresh(){return {teams:[],matches:[],players:[]}}
function load(){try{return JSON.parse(localStorage.getItem(STORE))||fresh()}catch(e){return fresh()}}
function save(){localStorage.setItem(STORE,JSON.stringify(db))}
function id(){return Math.random().toString(36).slice(2,10)}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function team(idv){return db.teams.find(t=>t.id===idv)}
function active(){return db.matches.find(m=>m.id===activeMatchId)}
let activeMatchId=null;
function notify(msg){let n=document.createElement("div");n.className="toast";n.textContent=msg;document.body.append(n);setTimeout(()=>n.remove(),1800)}
function setTab(t){tab=t;document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.tab===t));render()}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>setTab(b.dataset.tab)));
function render(){
 const root=document.getElementById("app");
 if(tab==="home")root.innerHTML=homeView();
 if(tab==="teams")root.innerHTML=teamsView();
 if(tab==="matches")root.innerHTML=matchesView();
 if(tab==="live")root.innerHTML=liveView();
 if(tab==="stats")root.innerHTML=statsLiveView();
 if(tab==="library")root.innerHTML=libraryView();
}
function statsLiveView(){
 let live=db.matches.filter(m=>m.status==="live");
 let m=active();
 if(!m||m.status!=="live")m=live[0]||null;
 if(!m)return `<div class="page-head"><div><div class="eyebrow">ANÁLISIS EN TIEMPO REAL</div><h1>Estadísticas</h1><p>Consulta las estadísticas del partido mientras se juega.</p></div></div><div class="card empty"><div class="big">▥</div><b>No hay partidos en directo</b><p>Cuando abras un partido, sus estadísticas aparecerán aquí.</p><button class="btn" onclick="setTab('matches')">Ver partidos</button></div>`;
 let t=team(m.teamId),s=statsFor(m),acts=m.actions||[];
 let points=acts.filter(a=>a.pointFor==="us").length, rivalPoints=acts.filter(a=>a.pointFor==="them").length;
 let byPlayer=s.byPlayer.filter(x=>x.count>0).sort((a,b)=>b.count-a.count);
 return `<div class="page-head"><div><div class="eyebrow">ANÁLISIS EN TIEMPO REAL</div><h1>Estadísticas</h1><p>${esc(t?.name||"Equipo")} vs ${esc(m.opponent)} · Set ${m.currentSet}</p></div><span class="pill yellow">EN DIRECTO</span></div>
 <div class="card"><div class="section-title" style="margin-top:0"><h2>Marcador actual</h2><button class="btn small secondary" onclick="openMatch('${m.id}',true)">Volver al partido</button></div><div class="scoreboard"><div class="score-side"><div class="teamname">${esc(t?.name||"Equipo")}</div><div class="score">${m.score.us}</div></div><div class="score-side"><div class="teamname">${esc(m.opponent)}</div><div class="score">${m.score.them}</div></div></div></div>
 <div class="metric-grid"><div class="metric"><strong>${s.total}</strong><small>Acciones</small></div><div class="metric"><strong>${s.positive}</strong><small>Positivas</small></div><div class="metric"><strong>${s.errors}</strong><small>Errores</small></div></div>
 <div class="metric-grid" style="margin-top:10px"><div class="metric"><strong>${points}</strong><small>Puntos por acciones</small></div><div class="metric"><strong>${rivalPoints}</strong><small>Puntos concedidos</small></div><div class="metric"><strong>${acts.filter(a=>a.set===m.currentSet).length}</strong><small>Acciones del set</small></div></div>
 <div class="card" style="margin-top:14px"><div class="section-title" style="margin-top:0"><h2>Acciones por fundamento</h2><span class="muted">Total partido</span></div>${bars(s.byFund)}<p class="hint" style="font-size:10px">Positivas según la clasificación de valoraciones de CYLSTATS.</p></div>
 <div class="card"><div class="section-title" style="margin-top:0"><h2>Rendimiento individual</h2><span class="muted">Jugadores con acciones</span></div>${byPlayer.length?byPlayer.map(x=>`<div class="list-row"><div><b>#${esc(x.player.number)} ${esc(x.player.name)}</b><small class="muted">${x.count} acciones · ${x.good} positivas · ${x.error} errores</small></div><span class="pill">${x.count}</span></div>`).join(""):`<p class="muted">Todavía no hay acciones registradas.</p>`}</div>
 <div class="card"><div class="section-title" style="margin-top:0"><h2>Últimas acciones</h2><span class="pill">${acts.length}</span></div><div class="action-feed">${acts.slice(-12).reverse().map(a=>{let pl=t?.players.find(p=>p.id===a.playerId);return `<div class="feed-item"><span><b>#${esc(pl?.number||"?")} ${esc(pl?.name||"Jugador")}</b> · ${esc(a.fund)}</span><span class="${a.pointFor?"point-tag":a.rating==="Error"?"error-text":"muted"}">${a.pointFor==="us"?"PUNTO +1":a.pointFor==="them"?"PUNTO RIVAL +1":esc(a.rating)}</span></div>`}).join("")||`<p class="muted">Sin acciones todavía.</p>`}</div></div>
 ${live.length>1?`<div class="card"><h3>Otros partidos en directo</h3>${live.filter(x=>x.id!==m.id).map(x=>{let xt=team(x.teamId);return `<div class="list-row"><b>${esc(xt?.name||"Equipo")} vs ${esc(x.opponent)}</b><button class="btn small secondary" onclick="openStats('${x.id}')">Consultar</button></div>`}).join("")}</div>`:""}`;
}
function openStats(mid){activeMatchId=mid;setTab("stats")}
function homeView(){
 let ongoing=db.matches.filter(m=>m.status==="live"),done=db.matches.filter(m=>m.status==="done");
 return `<div class="page-head"><div><div class="eyebrow">CENTRO DE CONTROL</div><h1>Hola, entrenador</h1><p>Prepara tu equipo y analiza cada acción.</p></div><span class="pill yellow">CYLSTATS · OFFLINE READY</span></div>
 <div class="card hero"><div class="eyebrow">CYLSTATS</div><h1>El partido, dato a dato.</h1><p>Registra acciones desde el banquillo con dos toques, consulta el rendimiento y conserva tus informes.</p><div class="actions"><button class="btn yellow" onclick="setTab('matches')">＋ Nuevo partido</button><button class="btn secondary" onclick="setTab('live')">Ir al directo →</button></div></div>
 <div class="metric-grid"><div class="metric"><strong>${db.teams.length}</strong><small>Equipos</small></div><div class="metric"><strong>${db.matches.length}</strong><small>Partidos</small></div><div class="metric"><strong>${done.length}</strong><small>Finalizados</small></div></div>
 <div class="section-title"><h2>Continuar partido</h2><span class="muted">${ongoing.length} en directo</span></div>
 ${ongoing.length?ongoing.map(matchCard).join(""):`<div class="card empty"><div class="big">🏐</div><b>No hay partidos en directo</b><p>Crea un partido para comenzar a registrar estadísticas.</p><button class="btn small" onclick="setTab('matches')">Crear partido</button></div>`}
 <div class="section-title"><h2>Acceso rápido</h2></div><div class="grid2"><button class="card" onclick="setTab('teams')" style="text-align:left"><h3>♟ Equipos</h3><span class="muted">Gestiona plantillas y líberos</span></button><button class="card" onclick="setTab('library')" style="text-align:left"><h3>▤ Biblioteca</h3><span class="muted">Informes y exportaciones</span></button></div>`;
}
function teamsView(){
 return `<div class="page-head"><div><div class="eyebrow">PLANTILLAS</div><h1>Equipos</h1><p>Hasta 14 jugadores por equipo · 1 o 2 líberos.</p></div><button class="btn" onclick="teamForm()">＋ Crear</button></div>
 ${db.teams.length?db.teams.map(t=>`<div class="card team-management-card"><div class="list-row"><div class="row-main">${photoMarkup(t.photo,t.name,"team-thumb")}<div><strong>${esc(t.name)}</strong><small>${t.players.length} jugadores · ${t.players.filter(p=>p.libero).length} líberos</small></div></div><div class="actions"><button class="btn small secondary" onclick="teamForm('${t.id}')">Editar</button><button class="btn small ghost" onclick="deleteTeam('${t.id}')">×</button></div></div><div class="muted" style="font-size:11px;margin-top:10px">${t.players.map(p=>`#${esc(p.number)} ${esc(p.name)}${p.libero?' · L':''}`).join("　·　")||"Sin jugadores"}</div></div>`).join(""):`<div class="card empty"><div class="big">♟</div><b>Aún no hay equipos</b><p>Crea tu primera plantilla para configurar un partido.</p></div>`}`;
}
function matchesView(){
 return `<div class="page-head"><div><div class="eyebrow">CALENDARIO Y PARTIDOS</div><h1>Partidos</h1><p>Configura el encuentro y entra en modo directo.</p></div><button class="btn" onclick="matchForm()">＋ Crear</button></div>
 ${db.matches.filter(m=>m.status!=="done").length?db.matches.filter(m=>m.status!=="done").map(matchCard).join(""):`<div class="card empty"><div class="big">🏐</div><b>Prepara el próximo encuentro</b><p>Selecciona equipo, rival y competición.</p><button class="btn" onclick="matchForm()">Crear partido</button></div>`}
 <div class="section-title"><h2>Finalizados recientes</h2></div>${db.matches.filter(m=>m.status==="done").slice().reverse().map(matchCard).join("")||`<p class="muted">Todavía no hay partidos finalizados.</p>`}`;
}
function matchCard(m){let t=team(m.teamId);return `<div class="card"><div class="list-row"><div><div class="eyebrow">${m.status==="live"?"● EN DIRECTO":"PARTIDO"}</div><strong>${esc(t?.name||"Equipo eliminado")} <span class="muted">vs</span> ${esc(m.opponent)}</strong><small class="muted">${esc(m.date||"")} · ${esc(m.competition||"Amistoso")}</small></div><span class="pill">${m.status==="live"?"SET "+m.currentSet:""+m.sets.length+" sets"}</span></div><div class="actions" style="margin-top:12px"><button class="btn small" onclick="openMatch('${m.id}')">${m.status==="done"?"Ver informe":"Abrir partido"}</button>${m.status==="live"?`<button class="btn small secondary" onclick="openMatch('${m.id}',true)">Directo</button>`:""}<button class="btn small danger" onclick="deleteMatch('${m.id}')">Borrar partido</button></div></div>`}
function deleteMatch(mid){
 const m=db.matches.find(x=>x.id===mid);
 if(!m)return;
 const t=team(m.teamId);
 const label=`${t?.name||"Equipo"} vs ${m.opponent||"Rival"}`;
 const actions=(m.actions||[]).length;
 const sets=(m.sets||[]).length;
 if(!confirm(`¿Borrar definitivamente ${label}?\n\nSe eliminarán también sus ${sets} sets, ${actions} acciones, marcador, cronología, gráficos e informes. Esta operación no se puede deshacer. Los equipos y las fichas de jugadores se conservarán.`))return;
 db.matches=db.matches.filter(x=>x.id!==mid);
 if(activeMatchId===mid){activeMatchId=null;selectedPlayer=null;selectedFund=null;}
 save();
 render();
 notify("Partido y todos sus datos eliminados");
}
function liveView(){
 let m=active();
 if(!m||m.status!=="live")return `<div class="page-head"><div><div class="eyebrow">REGISTRO EN TIEMPO REAL</div><h1>Directo</h1><p>Elige un partido activo para comenzar.</p></div></div><div class="card empty"><div class="big">●</div><b>Sin partido activo</b><p>Abre un partido en la sección Partidos.</p><button class="btn" onclick="setTab('matches')">Ver partidos</button></div>`;
 let t=team(m.teamId),players=t?.players||[];
 // Compatibilidad con partidos antiguos de CYLSTATS: usar las posiciones guardadas en la plantilla.
 if(!Array.isArray(m.lineup)||m.lineup.length!==6){m.lineup=[1,2,3,4,5,6].map(pos=>(players.find(x=>x.position===pos&&!x.libero)||players.filter(x=>!x.libero)[pos-1])?.id).filter(Boolean);m.rotationMode=m.rotationMode||"manual";m.serving=typeof m.serving==="boolean"?m.serving:false;m.substitutions=m.substitutions||[];m.subCount=m.subCount||0;save()}
 if(!Array.isArray(m.liberoSlots))m.liberoSlots=[null,null];
 if(m.rotationPending){
  let opts=players.filter(x=>!x.libero).map(x=>`<option value="${x.id}">#${esc(x.number)} ${esc(x.name)}</option>`).join("");
  return `<div class="page-head"><div><div class="eyebrow">SET ${m.currentSet} · NUEVA ROTACIÓN</div><h1>Coloca el equipo</h1><p>Antes de empezar el siguiente set, asigna de nuevo las seis posiciones.</p></div></div><div class="card"><div class="section-title"><h2>Nueva rotación obligatoria</h2><span class="pill yellow">6 posiciones</span></div><form onsubmit="saveNextRotation(event,'${m.id}')"><div class="rotation-form-grid">${[1,2,3,4,5,6].map(pos=>`<div class="field"><label>Posición ${pos}</label><select name="pos${pos}" required><option value="">Elige jugador</option>${opts}</select></div>`).join("")}</div><p class="hint">Cada jugador solo puede ocupar una posición. Los líberos se asignan en sus huecos separados dentro del campo.</p><button class="btn yellow full" type="submit">Confirmar rotación y empezar set ${m.currentSet}</button></form></div>`;
 }
 let p=players.find(x=>x.id===selectedPlayer);
 // Orden visual real del campo visto desde nuestro lado: red arriba; zonas delanteras 4-3-2 y zagueras 5-6-1.
 let slots=[4,3,2,5,6,1].map(pos=>{let pl=players.find(x=>x.id===m.lineup[pos-1]);return `<button class="player-slot zone-${pos} ${selectedPlayer===pl?.id?'selected':''}" onclick="selectPlayer('${pl?.id||""}')" ${pl?"":"disabled"} aria-label="Zona ${pos}${pl?`, ${esc(pl.name)}`:", vacía"}"><span class="zone-label">ZONA ${pos}</span><span class="number">${pl?`#${esc(pl.number)}`:"—"}</span><small>${pl?esc(pl.name):"Sin jugador"}</small>${pl?.id===m.setterId?`<span class="setter-tag">COLOCADOR</span>`:""}</button>`}).join("");
 let liberoCourt=[0,1].map(i=>{let lp=players.find(x=>x.id===m.liberoSlots?.[i]);return `<button class="court-libero ${selectedPlayer===lp?.id?'selected':''}" ${lp?`onclick="selectPlayer('${lp.id}')"`:'disabled'}><span>LÍBERO ${i+1}</span><b>${lp?`#${esc(lp.number)} ${esc(lp.name)}`:'Hueco libre'}</b><small>${lp?'Toca para registrar estadísticas':'Asigna debajo'}</small></button>`}).join("");
 let subCount=(m.substitutions||[]).filter(x=>x.set===m.currentSet).length;
 return `<div class="live-layout"><div class="page-head"><div><div class="eyebrow">SET ${m.currentSet} · EN DIRECTO</div><h1>${esc(t?.name||"Equipo")} <span class="muted">vs</span> ${esc(m.opponent)}</h1><p>${esc(m.competition||"Partido")} · ${m.actions.length} acciones registradas</p></div><div class="live-head-buttons"><button class="btn small secondary fullscreen-toggle" onclick="toggleLiveFullscreen()">⛶ Pantalla completa</button><button class="btn small secondary" onclick="finishMatch('${m.id}')">Finalizar</button></div></div>
 <div class="card live-score-card"><div class="scoreboard"><div class="score-side"><div class="teamname">${esc(t?.name||"MI EQUIPO")}</div><div class="score">${m.score.us}</div><div class="score-controls"><button onclick="score('us',-1)">−</button><button onclick="score('us',1)">+</button></div></div><div class="score-side"><div class="teamname">${esc(m.opponent)}</div><div class="score">${m.score.them}</div><div class="score-controls"><button onclick="score('them',-1)">−</button><button onclick="score('them',1)">+</button></div></div></div><div class="actions" style="justify-content:space-between;margin-top:13px"><span class="pill yellow">SET ${m.currentSet}</span><button class="btn small secondary" onclick="finishSet('${m.id}')">Finalizar set ✓</button></div><div class="match-config-strip"><span>🏐 ${m.serving?"Mi equipo saca":"Mi equipo recibe"}</span><span>Colocador: ${currentSetterRotation(m)||"sin asignar"}</span><span>Rotación ${m.rotationMode==="auto"?"automática":"manual"}</span></div></div>
 <div class="card live-court-card"><div class="section-title" style="margin-top:0"><h2>Pista · Rotación actual</h2><span class="muted">Toca un jugador</span></div><div class="court"><div class="court-net"><span>CAMPO RIVAL</span><b>RED</b></div><div class="court-grid">${slots}</div><div class="court-liberos">${liberoCourt}</div><div class="court-baseline">LÍNEA DE FONDO · NUESTRO CAMPO</div></div><div class="actions"><button class="btn small secondary" onclick="rotateLineup('${m.id}')">↻ Rotar posiciones</button><button class="btn small secondary" onclick="substituteForm('${m.id}')">⇄ Cambios (${subCount}/6)</button></div><div class="hint" style="text-align:center;font-size:11px">Rotación automática: al ganar el punto cuando recibías. En modo manual, usa «Rotar posiciones».</div></div>
 <div class="card live-libero-card"><div class="section-title" style="margin-top:0"><h3>Líberos disponibles</h3><span class="muted">Opcional · hasta 2</span></div><p class="hint" style="font-size:11px">Asigna aquí los líberos de tu plantilla para tenerlos visibles durante el partido. No es obligatorio.</p><div class="libero-slots">${[0,1].map(i=>{let lp=players.find(x=>x.id===m.liberoSlots?.[i]);return `<div class="libero-slot"><span>🟡 LÍBERO ${i+1}</span><select onchange="assignLibero('${m.id}',${i},this.value)"><option value="">Sin asignar</option>${players.filter(x=>x.libero).map(x=>`<option value="${x.id}" ${m.liberoSlots?.[i]===x.id?"selected":""}>#${esc(x.number)} ${esc(x.name)}</option>`).join("")}</select>${lp?`<button class="libero-pick ${selectedPlayer===lp.id?"selected":""}" onclick="selectPlayer('${lp.id}')">📊 Registrar acciones de #${esc(lp.number)} ${esc(lp.name)}</button>`:`<small class="muted">Asigna un líbero para registrar sus estadísticas</small>`}</div>`}).join("")}</div><p class="hint" style="font-size:10px;margin-bottom:0">Los dos huecos son para identificar los líberos de la plantilla; según el reglamento, solo uno puede estar en pista a la vez.</p></div>
 <div class="card live-action-card"><div class="section-title" style="margin-top:0"><h2>${p?`#${esc(p.number)} ${esc(p.name)}${m.setterId===p.id?` <span class="setter-tag">COLOCADOR</span>`:""}`:"Selecciona un jugador"}</h2>${p?`<button class="btn small ghost" onclick="selectedPlayer=null;selectedFund=null;render()">Cambiar</button>`:""}</div>
 ${p?`<div class="actions" style="margin:8px 0 12px"><button class="btn small ${m.setterId===p.id?"secondary":"ghost"}" onclick="setSetter('${p.id}')">${m.setterId===p.id?"✓ Colocador asignado":"Marcar como colocador"}</button></div>`:""}
 ${p?(!selectedFund?`<p class="muted" style="font-size:12px">Selecciona el fundamento para registrar una acción.</p><div class="fund-grid">${Object.keys(FUNDAMENTALS).map(f=>`<button class="fund-btn" onclick="chooseFund('${f}')">${fundIcon(f)}<br>${f}</button>`).join("")}</div>`:`<div class="list-row"><strong>${selectedFund}</strong><button class="btn small ghost" onclick="selectedFund=null;render()">← Fundamentos</button></div><div class="rating-list">${FUNDAMENTALS[selectedFund].map(v=>`<button class="rating-btn ${v==="Error"?"error":GOOD.includes(v)?"good":""}" onclick="recordAction('${selectedFund}','${v}')">${v}</button>`).join("")}</div>`):`<p class="muted">Pulsa sobre uno de los seis jugadores de la pista.</p>`}</div>
 <div class="card live-feed-card"><div class="section-title" style="margin-top:0"><h3>Últimas acciones</h3><span class="pill">${m.actions.length} total</span></div><div class="action-feed">${m.actions.slice(-8).reverse().map(a=>{let pl=players.find(x=>x.id===a.playerId);return `<div class="feed-item"><span><b>#${esc(pl?.number||"?")} ${esc(pl?.name||"Jugador")}</b> · ${esc(a.fund)}</span><span class="${a.pointFor?"point-tag":a.rating==="Error"?"error-text":"muted"}">${a.pointFor==="us"?"PUNTO +1":a.pointFor==="them"?"PUNTO RIVAL +1":esc(a.rating)}</span></div>`}).join("")||`<p class="muted">Las acciones registradas aparecerán aquí.</p>`}</div></div></div>`;
}
function assignLibero(mid,index,pid){
 let m=db.matches.find(x=>x.id===mid),t=team(m?.teamId);if(!m||!t)return;
 m.liberoSlots=Array.isArray(m.liberoSlots)?m.liberoSlots:[null,null];
 if(pid&&m.liberoSlots.some((v,i)=>i!==index&&v===pid)){notify("Ese líbero ya está asignado en el otro hueco");render();return}
 m.liberoSlots[index]=pid||null;save();render();notify(pid?"Líbero asignado":"Hueco de líbero vacío");
}
function rotateLineup(mid){
 let m=db.matches.find(x=>x.id===mid);if(!m)return;
 m.lineup=[m.lineup[1],m.lineup[2],m.lineup[3],m.lineup[4],m.lineup[5],m.lineup[0]];
 save();render();notify("Rotación horaria realizada");
}
function substituteForm(mid){
 let m=db.matches.find(x=>x.id===mid),t=team(m?.teamId);if(!m||!t)return;
 let used=new Set(m.lineup),bench=t.players.filter(p=>!p.libero&&!used.has(p.id));
 let onCourt=m.lineup.map((pid,i)=>{let p=t.players.find(x=>x.id===pid);return `<option value="${i}">Posición ${i+1}: #${esc(p?.number||"")} ${esc(p?.name||"")}</option>`}).join("");
 modal(`<div class="modal-head"><h2>Cambio de jugador</h2><button class="close" onclick="closeModal()">×</button></div><p class="muted">Cambios registrados en este set: ${(m.substitutions||[]).filter(x=>x.set===m.currentSet).length}/6.</p><form id="sub-form"><div class="field"><label>Sale de la pista</label><select name="slot">${onCourt}</select></div><div class="field"><label>Entra desde el banquillo</label><select name="player">${bench.map(p=>`<option value="${p.id}">#${esc(p.number)} ${esc(p.name)}</option>`).join("")}</select></div><button class="btn full" ${!bench.length?"disabled":""}>Confirmar cambio</button></form>`);
 document.getElementById("sub-form").onsubmit=e=>{e.preventDefault();let slot=Number(e.target.slot.value),incoming=e.target.player.value;if((m.substitutions||[]).filter(x=>x.set===m.currentSet).length>=6)return notify("Límite de seis cambios alcanzado en este set");if(!incoming||m.lineup.includes(incoming))return notify("Selecciona un suplente válido");let outgoing=m.lineup[slot];m.lineup[slot]=incoming;m.substitutions=m.substitutions||[];m.substitutions.push({set:m.currentSet,position:slot+1,outgoing,incoming,at:new Date().toISOString()});save();closeModal();selectedPlayer=null;render();notify("Cambio realizado")};
}
function fundIcon(f){return {"Saque":"↗","Recepción":"◉","Colocación":"✣","Ataque":"⚡","Bloqueo":"▥","Defensa":"◆","Free":"🏐"}[f]||"•"}
function photoMarkup(src,alt,cls="profile-photo"){
 return src?`<img class="${cls}" src="${src}" alt="${esc(alt)}">`:`<div class="${cls} photo-placeholder">${cls.includes("team")?"♟":"🏐"}</div>`;
}
function allPlayerIds(){return [...new Set(db.teams.flatMap(t=>(t.players||[]).map(p=>p.id)))];}
function playerRecord(pid){return db.players.find(p=>p.id===pid)||db.teams.flatMap(t=>t.players||[]).find(p=>p.id===pid);}
function playerCareer(pid,teamId=null){
 let matches=db.matches.filter(m=>(!teamId||m.teamId===teamId)&&((m.actions||[]).some(a=>a.playerId===pid)||(m.lineup||[]).includes(pid)||(m.substitutions||[]).some(x=>x.incoming===pid||x.outgoing===pid)));
 let acts=matches.flatMap(m=>(m.actions||[]).filter(a=>a.playerId===pid));
 return {matches:matches.length,actions:acts.length,good:acts.filter(a=>GOOD.includes(a.rating)).length,errors:acts.filter(a=>a.rating==="Error").length,points:acts.filter(a=>a.pointFor==="us").length,byFund:Object.keys(FUNDAMENTALS).map(f=>({name:f==="Free"?"Free ball":f,count:acts.filter(a=>a.fund===f||(f==="Free"&&a.fund==="Free ball")).length})),seasons:[...new Set(matches.map(m=>(m.date||"").slice(0,4)).filter(Boolean))].sort().reverse()};
}
function teamCareer(tid){let ms=db.matches.filter(m=>m.teamId===tid),acts=ms.flatMap(m=>m.actions||[]);return {matches:ms.length,done:ms.filter(m=>m.status==="done").length,wins:ms.filter(m=>m.status==="done"&&m.sets.filter(s=>s.us>s.them).length>m.sets.filter(s=>s.us<s.them).length).length,setsFor:ms.reduce((n,m)=>n+(m.sets||[]).filter(s=>s.us>s.them).length,0),setsAgainst:ms.reduce((n,m)=>n+(m.sets||[]).filter(s=>s.us<s.them).length,0),actions:acts.length,good:acts.filter(a=>GOOD.includes(a.rating)).length,errors:acts.filter(a=>a.rating==="Error").length,points:acts.filter(a=>a.pointFor==="us").length,seasons:[...new Set(ms.map(m=>(m.date||"").slice(0,4)).filter(Boolean))].sort().reverse()};}
function teamSeasonRows(tid){let years=teamCareer(tid).seasons;return years.map(y=>{let ms=db.matches.filter(m=>m.teamId===tid&&(m.date||"").startsWith(y));let sets=ms.flatMap(m=>m.sets||[]),acts=ms.flatMap(m=>m.actions||[]);let wins=ms.filter(m=>m.status==="done"&&m.sets.filter(s=>s.us>s.them).length>m.sets.filter(s=>s.us<s.them).length).length;return `<div class="list-row"><span><b>${y}</b><small>${ms.length} partidos · ${wins} victorias</small></span><b>${sets.filter(s=>s.us>s.them).length}–${sets.filter(s=>s.us<s.them).length} sets · ${acts.length} acciones</b></div>`;}).join("");}
function libraryView(){
 let done=db.matches.filter(m=>m.status==="done").slice().reverse();
 let players=allPlayerIds().map(playerRecord).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name));
 return `<div class="library-shell">
  <div class="page-head library-heading"><div><div class="eyebrow">CENTRO DE DATOS · CYLSTATS</div><h1>Biblioteca deportiva</h1><p>Equipos, jugadores, temporadas y rendimiento acumulado.</p></div><button class="btn" onclick="teamForm()">＋ Nuevo equipo</button></div>
  <div class="library-overview"><div class="library-stat"><span>Equipos</span><strong>${db.teams.length}</strong><small>Plantillas registradas</small></div><div class="library-stat"><span>Jugadores</span><strong>${players.length}</strong><small>Fichas únicas compartidas</small></div><div class="library-stat"><span>Partidos</span><strong>${db.matches.length}</strong><small>${done.length} finalizados</small></div></div>
  <section class="library-section"><div class="section-title"><div><div class="eyebrow">01 · PLANTILLAS</div><h2>Equipos</h2></div><button class="btn small secondary" onclick="setTab('teams')">Gestionar equipos</button></div>
   ${db.teams.length?`<div class="library-team-grid">${db.teams.map(t=>{let s=teamCareer(t.id);return `<article class="library-team-card">${photoMarkup(t.photo,t.name,"team-photo") }<div class="library-team-content"><div class="team-card-top"><div><h3>${esc(t.name)}</h3><span>${(t.players||[]).length} jugadores · ${(t.players||[]).filter(p=>p.libero).length} líberos</span></div><span class="team-count">${s.matches} <small>partidos</small></span></div><div class="team-mini-stats"><div><b>${s.wins}</b><small>Victorias</small></div><div><b>${s.setsFor}–${s.setsAgainst}</b><small>Sets</small></div><div><b>${s.actions}</b><small>Acciones</small></div></div><div class="actions"><button class="btn small" onclick="openTeamLibrary('${t.id}')">Ver ficha</button><button class="btn small secondary" onclick="teamForm('${t.id}')">Editar</button></div></div></article>`}).join("")}</div>`:`<div class="card empty"><div class="big">♟</div><b>Aún no hay equipos</b><p>Crea una plantilla para empezar tu biblioteca.</p><button class="btn" onclick="teamForm()">Crear equipo</button></div>`}
  </section>
  <section class="library-section"><div class="section-title"><div><div class="eyebrow">02 · FICHAS PERSONALES</div><h2>Jugadores</h2></div><span class="muted">Una ficha por jugador, compartida entre equipos</span></div>
   <div class="library-search"><span>⌕</span><input id="library-player-search" placeholder="Buscar jugador, dorsal o equipo…" oninput="filterLibraryPlayers(this.value)"></div>
   ${players.length?`<div class="library-player-grid" id="library-player-grid">${players.map(p=>{let teams=db.teams.filter(t=>(t.players||[]).some(x=>x.id===p.id));let s=playerCareer(p.id);return `<article class="library-player-card" data-search="${esc((p.name+" "+p.number+" "+teams.map(t=>t.name).join(" ")).toLowerCase())}" onclick="openPlayerLibrary('${p.id}')">${photoMarkup(p.photo,p.name)}<div class="player-card-info"><div class="player-card-number">#${esc(p.number||"—")}</div><h3>${esc(p.name)}</h3><span>${esc(teams.map(t=>t.name).join(" · ")||"Sin equipo")}</span><div class="player-card-foot"><b>${s.actions} <small>acciones</small></b><b>${s.matches} <small>partidos</small></b></div></div></article>`}).join("")}</div>`:`<div class="card empty"><div class="big">🏐</div><b>Aún no hay jugadores</b><p>Al crear plantillas podrás añadir jugadores nuevos o reutilizar fichas existentes.</p></div>`}
  </section>
  <section class="library-section"><div class="section-title"><div><div class="eyebrow">03 · ARCHIVO</div><h2>Partidos finalizados</h2></div><span class="muted">Informes conservados</span></div>
   ${done.length?done.map(m=>{let t=team(m.teamId);return `<div class="card archive-match"><div class="list-row"><div><strong>${esc(t?.name||"Equipo")} <span class="muted">vs</span> ${esc(m.opponent)}</strong><small>${esc(m.date||"")} · ${esc(m.competition||"")}</small></div><span class="pill yellow">${m.sets.length} sets</span></div><div class="muted archive-scores">${m.sets.map((s,i)=>`S${i+1}: ${s.us}-${s.them}`).join("　·　")}</div><div class="actions"><button class="btn small" onclick="report('${m.id}')">Ver informe</button><button class="btn small secondary" onclick="exportCSV('${m.id}')">Exportar CSV</button></div></div>`}).join(""):`<div class="card empty"><b>No hay partidos finalizados</b><p>Los informes aparecerán aquí al terminar un encuentro.</p></div>`}
  </section>
  <div class="card library-privacy"><div class="section-title"><h3>Copias de seguridad</h3><span class="pill">Datos locales</span></div><p class="muted">Los datos y las fotografías se guardan en este dispositivo. Descarga una copia JSON periódicamente para conservarlos o trasladarlos a otro dispositivo.</p><button class="btn small secondary" onclick="backupJSON()">Descargar copia completa (JSON)</button></div>
 </div>`;
}
function filterLibraryPlayers(q){let term=(q||"").toLowerCase().trim();document.querySelectorAll(".library-player-card").forEach(card=>card.hidden=!card.dataset.search.includes(term));}
function openTeamLibrary(tid){let t=team(tid);if(!t)return;let s=teamCareer(tid);let ms=db.matches.filter(m=>m.teamId===tid).slice().reverse();let roster=(t.players||[]).map(p=>{let ps=playerCareer(p.id,tid);return `<button class="roster-player" onclick="openPlayerLibrary('${p.id}')">${photoMarkup(p.photo,p.name)}<span><b>#${esc(p.number)} ${esc(p.name)}</b><small>${p.libero?"Líbero":"Jugador"} · ${ps.actions} acciones · ${ps.matches} partidos</small></span><span class="roster-arrow">›</span></button>`}).join("");modal(`<div class="modal-head"><div><div class="eyebrow">FICHA DE EQUIPO</div><h2>${esc(t.name)}</h2></div><button class="close" onclick="closeModal()">×</button></div><div class="team-profile-hero">${photoMarkup(t.photo,t.name,"team-photo") }<div><h2>${esc(t.name)}</h2><p>${(t.players||[]).length} jugadores · ${(t.players||[]).filter(p=>p.libero).length} líberos</p><button class="btn small secondary" onclick="closeModal();teamForm('${t.id}')">Editar equipo</button></div></div><div class="metric-grid"><div class="metric"><strong>${s.matches}</strong><small>Partidos</small></div><div class="metric"><strong>${s.wins}</strong><small>Victorias</small></div><div class="metric"><strong>${s.setsFor}–${s.setsAgainst}</strong><small>Sets a favor/en contra</small></div></div><div class="section-title"><h3>Rendimiento colectivo</h3></div>${bars([{name:"Acciones positivas",count:s.good},{name:"Errores",count:s.errors},{name:"Puntos por acciones",count:s.points}])}<div class="section-title"><h3>Historial por temporada</h3></div>${teamSeasonRows(tid)||`<p class="hint">Sin partidos fechados todavía.</p>`}<div class="section-title"><h3>Plantilla</h3><span class="muted">Pulsa un jugador para ver su ficha</span></div><div class="roster-list">${roster||"<p class='muted'>Sin jugadores registrados.</p>"}</div><div class="section-title"><h3>Historial de partidos</h3></div>${ms.map(m=>`<div class="list-row"><span>${esc(m.date||"")} · vs ${esc(m.opponent)}</span><b>${m.sets.map(x=>`${x.us}-${x.them}`).join(" / ")||"En curso"}</b></div>`).join("")||`<p class="muted">Sin partidos todavía.</p>`}`);}
function openPlayerLibrary(pid){let p=playerRecord(pid);if(!p)return;let s=playerCareer(pid);let teams=db.teams.filter(t=>(t.players||[]).some(x=>x.id===pid));let perSeason=s.seasons.map(y=>{let ms=db.matches.filter(m=>(m.date||"").startsWith(y)&&(m.actions||[]).some(a=>a.playerId===pid));let aa=ms.flatMap(m=>m.actions.filter(a=>a.playerId===pid));return `<div class="list-row"><span><b>${y}</b><small>${ms.length} partidos</small></span><b>${aa.length} acciones · ${aa.filter(a=>a.rating==="Error").length} errores</b></div>`}).join("");modal(`<div class="modal-head"><div><div class="eyebrow">FICHA INDIVIDUAL</div><h2>${esc(p.name)}</h2></div><button class="close" onclick="closeModal()">×</button></div><div class="player-profile-hero">${photoMarkup(p.photo,p.name)}<div><div class="player-card-number">#${esc(p.number||"—")}</div><h2>${esc(p.name)}</h2><p>${p.libero?"Líbero":"Jugador"}</p></div></div><div class="metric-grid"><div class="metric"><strong>${s.matches}</strong><small>Partidos</small></div><div class="metric"><strong>${s.actions}</strong><small>Acciones</small></div><div class="metric"><strong>${s.points}</strong><small>Puntos</small></div></div><div class="section-title"><h3>Rendimiento acumulado</h3></div>${bars([{name:"Positivas",count:s.good},{name:"Errores",count:s.errors},{name:"Puntos",count:s.points}])}<div class="section-title"><h3>Fundamentos registrados</h3></div>${bars(s.byFund)}<div class="section-title"><h3>Equipos</h3></div>${teams.map(t=>`<div class="list-row"><b>${esc(t.name)}</b><button class="btn small secondary" onclick="openTeamLibrary('${t.id}')">Ver equipo</button></div>`).join("")||"Sin equipo"}<div class="section-title"><h3>Historial por temporada</h3></div>${perSeason||`<p class="muted">Todavía no hay estadísticas de partidos.</p>`}</div>`);}
function teamForm(teamId){
 let t=teamId?team(teamId):{name:"",players:[],photo:""};
 modal(`<div class="modal-head"><h2>${teamId?"Editar equipo":"Nuevo equipo"}</h2><button class="close" onclick="closeModal()">×</button></div><form id="team-form"><div class="field"><label>Nombre del equipo</label><input name="name" required maxlength="45" value="${esc(t.name)}" placeholder="Ej. Senior femenino"></div><div class="photo-upload-row">${photoMarkup(t.photo,t.name,"team-photo")}<div><label for="team-photo-file">Fotografía o escudo del equipo</label><input id="team-photo-file" type="file" accept="image/*"><small class="muted">Se ajustará automáticamente para ocupar menos espacio.</small></div></div><div class="section-title"><h3>Plantilla (máximo 14)</h3><button type="button" class="btn small secondary" onclick="addPlayerRow()">＋ Nuevo jugador</button></div><div class="link-existing-player"><select id="existing-player-select"><option value="">Añadir jugador ya registrado…</option>${db.players.filter(p=>!(t.players||[]).some(x=>x.id===p.id)).map(p=>`<option value="${p.id}">#${esc(p.number)} ${esc(p.name)}</option>`).join("")}</select><button type="button" class="btn small secondary" onclick="addExistingPlayerRow()">Añadir</button></div><div id="player-rows">${(t.players||[]).map(playerRow).join("")}</div><p class="hint" style="font-size:11px">Puedes reutilizar una ficha existente en varios equipos. Las estadísticas de cada equipo seguirán separadas y la trayectoria del jugador se acumulará.</p><button class="btn full" type="submit">Guardar equipo</button></form>`);
 document.getElementById("team-form").onsubmit=async e=>{e.preventDefault();let form=e.target;let oldPlayers=t.players||[];let rows=[];for(let r of [...document.querySelectorAll(".player-row")]){let pid=r.dataset.id||id(),existing=db.players.find(p=>p.id===pid);let photoFile=r.querySelector('[name="player-photo"]')?.files?.[0];let photo=photoFile?await imageToData(photoFile):(r.dataset.photo||existing?.photo||"");rows.push({id:pid,name:r.querySelector('[name="pname"]').value.trim(),number:r.querySelector('[name="number"]').value.trim(),libero:r.querySelector('[name="libero"]').checked,position:Number(r.querySelector('[name="position"]').value)||null,photo});}
 rows=rows.filter(p=>p.name);if(rows.length>14)return notify("Máximo 14 jugadores");if(rows.filter(p=>p.libero).length>2)return notify("Máximo dos líberos");if(new Set(rows.map(p=>p.number)).size!==rows.length)return notify("No repitas dorsales en el equipo");
 rows.forEach(p=>{let ix=db.players.findIndex(x=>x.id===p.id);if(ix>=0)db.players[ix]={...db.players[ix],...p};else db.players.push({...p});});
 let teamPhotoFile=form.querySelector('#team-photo-file').files[0];let teamPhoto=teamPhotoFile?await imageToData(teamPhotoFile):(t.photo||"");
 if(teamId){t.name=form.name.value.trim();t.players=rows;t.photo=teamPhoto;}else db.teams.push({id:id(),name:form.name.value.trim(),players:rows,photo:teamPhoto});
 // Keep every team's embedded player snapshots synchronized with the shared profile.
 db.teams.forEach(tm=>tm.players=(tm.players||[]).map(p=>{let canonical=db.players.find(x=>x.id===p.id);return canonical?{...p,...canonical}:p;}));
 save();closeModal();render();notify("Equipo y biblioteca guardados");
 };
}
function playerRow(p={}){return `<div class="player-row" data-id="${p.id||""}" data-photo="${esc(p.photo||"")}"><div class="player-row-main"><div class="player-row-avatar">${p.photo?`<img src="${p.photo}" alt="">`:`<span>🏐</span>`}</div><div class="player-row-fields"><input name="pname" aria-label="Nombre" placeholder="Nombre" value="${esc(p.name||"")}" required><div class="player-row-subfields"><input name="number" aria-label="Dorsal" placeholder="Dorsal" value="${esc(p.number||"")}"><select name="position" aria-label="Posición"><option value="">Pos.</option>${[1,2,3,4,5,6].map(n=>`<option value="${n}" ${p.position===n?"selected":""}>Pos. ${n}</option>`).join("")}</select></div></div><button type="button" class="close player-remove" aria-label="Eliminar jugador" onclick="this.closest('.player-row').remove()">×</button></div><div class="player-row-options"><label class="check-label"><input type="checkbox" name="libero" ${p.libero?"checked":""}> Líbero</label><label class="photo-file-label">${p.photo?"Cambiar foto":"Añadir foto"}<input type="file" name="player-photo" accept="image/*" onchange="previewPlayerPhoto(this)"></label></div></div>`}
function addPlayerRow(){let c=document.getElementById("player-rows");if(c.querySelectorAll(".player-row").length>=14)return notify("Máximo 14 jugadores");c.insertAdjacentHTML("beforeend",playerRow());}
function addExistingPlayerRow(){let sel=document.getElementById("existing-player-select"),p=playerRecord(sel.value);if(!p)return notify("Selecciona un jugador");let c=document.getElementById("player-rows");if(c.querySelectorAll(".player-row").length>=14)return notify("Máximo 14 jugadores");if([...c.querySelectorAll(".player-row")].some(r=>r.dataset.id===p.id))return notify("Ese jugador ya está en la plantilla");c.insertAdjacentHTML("beforeend",playerRow(p));sel.querySelector(`option[value="${p.id}"]`)?.remove();sel.value="";}
function previewPlayerPhoto(input){let file=input.files?.[0];if(!file)return;let row=input.closest('.player-row');let reader=new FileReader();reader.onload=()=>{row.dataset.photo=reader.result;row.querySelector('.player-row-avatar').innerHTML=`<img src="${reader.result}" alt="">`;};reader.readAsDataURL(file);}
function imageToData(file){return new Promise((resolve,reject)=>{if(!file)return resolve("");let reader=new FileReader();reader.onerror=reject;reader.onload=()=>{let img=new Image();img.onerror=()=>resolve(reader.result);img.onload=()=>{let max=480,scale=Math.min(1,max/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);let ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',.76));};img.src=reader.result;};reader.readAsDataURL(file);});}
function startingChoices(teamId){
 let t=team(teamId),players=t?.players||[];
 return [1,2,3,4,5,6].map(pos=>`<div class="field"><label>Posición ${pos} · ${({1:"Zaguero derecha",2:"Delantero derecha",3:"Delantero centro",4:"Delantero izquierda",5:"Zaguero izquierda",6:"Zaguero centro"})[pos]}</label><select name="start${pos}" required><option value="">Elige jugador</option>${players.filter(p=>!p.libero).map(p=>`<option value="${p.id}">#${esc(p.number)} ${esc(p.name)}</option>`).join("")}</select></div>`).join("");
}
function matchForm(){
 if(!db.teams.length)return notify("Primero crea un equipo");
 let first=db.teams[0];
 modal(`<div class="modal-head"><h2>Nuevo partido</h2><button class="close" onclick="closeModal()">×</button></div><form id="match-form"><div class="field"><label>Mi equipo</label><select name="team" id="match-team" required>${db.teams.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join("")}</select></div><div class="field"><label>Rival</label><input name="opponent" required placeholder="Nombre del rival"></div><div class="field"><label>Fecha</label><input name="date" type="date" value="${new Date().toISOString().slice(0,10)}"></div><div class="field"><label>Competición</label><input name="competition" placeholder="Liga, torneo, amistoso..."></div><div class="section-title"><h3>Seis titulares y posiciones</h3></div><div id="starting-players">${startingChoices(first.id)}</div><div class="field"><label>Rotación durante el partido</label><select name="rotation"><option value="auto">Automática</option><option value="manual">Manual</option></select></div><div class="field"><label>Inicio del partido</label><select name="serve"><option value="true">Mi equipo empieza sacando</option><option value="false">Mi equipo empieza recibiendo</option></select></div><button class="btn full">Crear y abrir partido</button></form>`);
 let form=document.getElementById("match-form");
 form.querySelector("#match-team").onchange=e=>{document.getElementById("starting-players").innerHTML=startingChoices(e.target.value)};
 form.onsubmit=e=>{
  e.preventDefault();let f=e.target,t=team(f.team.value),lineup=[1,2,3,4,5,6].map(pos=>f["start"+pos].value);
  if(lineup.some(x=>!x)||new Set(lineup).size!==6)return notify("Selecciona seis jugadores diferentes");
  let m={id:id(),teamId:f.team.value,opponent:f.opponent.value.trim(),date:f.date.value,competition:f.competition.value.trim(),status:"live",currentSet:1,score:{us:0,them:0},sets:[],actions:[],lineup,rotationMode:f.rotation.value,serving:f.serve.value==="true",substitutions:[],subCount:0,created:new Date().toISOString()};
  db.matches.push(m);save();closeModal();openMatch(m.id,true);notify("Partido creado");
 };
}
function openMatch(mid,goLive=false){activeMatchId=mid;let m=db.matches.find(x=>x.id===mid);if(m?.status==="done"){report(mid);return}selectedPlayer=null;selectedFund=null;setTab(goLive?"live":"live")}
function selectPlayer(pid){if(!pid)return notify("Asigna jugadores a las seis posiciones");selectedPlayer=pid;selectedFund=null;render()}
function chooseFund(f){selectedFund=f;render()}
function setSetter(pid){
 let m=active();if(!m||!pid)return;
 m.setterId=m.setterId===pid?null:pid;
 save();render();
 notify(m.setterId?"Colocador asignado":"Colocador desmarcado");
}
function awardPoint(m,side,actionId=null){
 if(!m)return;
 m.score[side]++;
 // Guarda cada cambio de marcador para reconstruir la evolución exacta del set.
 if(!Array.isArray(m.scoreEvents))m.scoreEvents=[];
 m.scoreEvents.push({id:id(),actionId,side,set:m.currentSet,us:m.score.us,them:m.score.them,at:new Date().toISOString()});
 if(side==="us"){
  // Rotación oficial en sentido horario: 2→1, 1→6, 6→5, 5→4, 4→3, 3→2.
  if(!m.serving&&m.rotationMode==="auto")m.lineup=[m.lineup[1],m.lineup[2],m.lineup[3],m.lineup[4],m.lineup[5],m.lineup[0]];
  m.serving=true;
 }else{
  m.serving=false;
 }
}
function currentSetterRotation(m){
 if(!m?.setterId||!Array.isArray(m.lineup))return null;
 const pos=m.lineup.indexOf(m.setterId)+1;
 return pos>0?`R${pos}`:null;
}
function rotationStats(actions){
 return [1,2,3,4,5,6].map(n=>{
  const label=`R${n}`,items=actions.filter(a=>a.rotation===label);
  return {name:label,count:items.length,good:items.filter(a=>GOOD.includes(a.rating)).length,
   errors:items.filter(a=>a.rating==="Error").length,for:items.filter(a=>a.pointFor==="us").length,
   against:items.filter(a=>a.pointFor==="them").length};
 });
}
function rotationReport(actions){
 const data=rotationStats(actions),max=Math.max(1,...data.map(x=>x.count));
 return `<div class="rotation-report-grid">${data.map(x=>`<div class="rotation-report-card"><b>${x.name}</b><strong>${x.count}</strong><small>acciones</small><div class="rotation-mini-track"><i style="width:${x.count/max*100}%"></i></div><small>+${x.for} puntos · −${x.against} recibidos</small><small>${x.good} positivas · ${x.errors} errores</small></div>`).join("")}</div>
 <div class="section-title"><h3>Actividad por rotación</h3></div>${bars(data)}<div class="table-wrap"><table class="rotation-table"><thead><tr><th>Rotación</th><th>Acciones</th><th>Positivas</th><th>Errores</th><th>Puntos</th><th>Recibidos</th></tr></thead><tbody>${data.map(x=>`<tr><td><b>${x.name}</b></td><td>${x.count}</td><td>${x.good}</td><td>${x.errors}</td><td>${x.for}</td><td>${x.against}</td></tr>`).join("")}</tbody></table></div>`;
}
function recordAction(f,r){
 let m=active();if(!m||!selectedPlayer)return;
 let side=null;
 if((f==="Saque"||f==="Ataque"||f==="Bloqueo")&&r==="Punto directo")side="us";
 else if(r==="Error")side="them";
 const rotation=currentSetterRotation(m);
 let a={id:id(),playerId:selectedPlayer,fund:f,rating:r,set:m.currentSet,pointFor:side,
  rotation, setterPosition:rotation?Number(rotation.slice(1)):null,at:new Date().toISOString()};
 m.actions.push(a);
 if(side)awardPoint(m,side,a.id);
 save();selectedFund=null;render();
 notify(side==="us"?"¡Punto para nuestro equipo! Marcador actualizado":side==="them"?"Punto para el rival · Marcador actualizado":"Acción guardada");
}
function score(side,delta){
 let m=active();if(!m)return;
 if(delta<0){m.score[side]=Math.max(0,m.score[side]+delta);save();render();return}
 awardPoint(m,side);save();render();
}
function finishSet(mid){
 let m=db.matches.find(x=>x.id===mid);if(!m)return;
 const setNo=m.currentSet;
 if(!confirm(`¿Finalizar el set ${setNo} con resultado ${m.score.us}-${m.score.them}?`))return;
 m.sets.push({number:setNo,us:m.score.us,them:m.score.them,actions:m.actions.filter(a=>a.set===setNo).length});
 m.currentSet++;m.score={us:0,them:0};m.rotationPending=true;
 save();selectedPlayer=null;selectedFund=null;render();
 reportSet(mid,setNo);
 notify("Set cerrado. Consulta el informe y después configura la nueva rotación.");
}
function saveNextRotation(event,mid){event.preventDefault();let m=db.matches.find(x=>x.id===mid),t=team(m?.teamId);if(!m||!t)return;let f=event.target;let lineup=[1,2,3,4,5,6].map(pos=>f.elements[`pos${pos}`].value);if(lineup.some(x=>!x)||new Set(lineup).size!==6){notify("Elige seis jugadores distintos");return}if(lineup.some(pid=>!t.players.some(p=>p.id===pid&&!p.libero))){notify("Los líberos no ocupan estas seis posiciones");return}m.lineup=lineup;m.rotationPending=false;m.serving=false;m.setterId=null;save();render();notify(`Rotación del set ${m.currentSet} confirmada`)}
function finishMatch(mid){let m=db.matches.find(x=>x.id===mid);if(!m)return;if(!confirm("¿Finalizar el partido y guardarlo en la biblioteca?"))return;if(m.score.us||m.score.them||m.actions.some(a=>a.set===m.currentSet))m.sets.push({number:m.currentSet,us:m.score.us,them:m.score.them,actions:m.actions.filter(a=>a.set===m.currentSet).length});m.status="done";m.finished=new Date().toISOString();save();activeMatchId=null;selectedPlayer=null;setTab("library");report(mid)}
function statsFor(m){let t=team(m.teamId),players=t?.players||[],fundOf=a=>(a.fund==="Free ball"?"Free":a.fund);let total=m.actions.length,errors=m.actions.filter(a=>a.rating==="Error").length,positive=m.actions.filter(a=>GOOD.includes(a.rating)).length;let byFund=Object.keys(FUNDAMENTALS).map(f=>({name:f==="Free"?"Free (balón gratis)":f,count:m.actions.filter(a=>fundOf(a)===f).length,good:m.actions.filter(a=>fundOf(a)===f&&GOOD.includes(a.rating)).length,error:m.actions.filter(a=>fundOf(a)===f&&a.rating==="Error").length}));let byPlayer=players.map(p=>({player:p,count:m.actions.filter(a=>a.playerId===p.id).length,good:m.actions.filter(a=>a.playerId===p.id&&GOOD.includes(a.rating)).length,error:m.actions.filter(a=>a.playerId===p.id&&a.rating==="Error").length}));return {total,errors,positive,byFund,byPlayer}}
function bars(data,key="count",max=null){let mx=max||Math.max(1,...data.map(x=>x[key]));return data.map(x=>`<div class="bar-row"><span>${esc(x.name)}</span><div class="bar-track"><div class="bar-fill" style="width:${x[key]/mx*100}%"></div></div><b>${x[key]}</b></div>`).join("")}

function chartSvg(series,labels,maxValue,colors){
 const W=320,H=150,L=30,R=8,T=12,B=24,iw=W-L-R,ih=H-T-B;
 const max=Math.max(1,maxValue||1),x=i=>L+(labels.length<=1?iw/2:i*iw/(labels.length-1)),y=v=>T+ih-(v/max)*ih;
 let grid=[0,.5,1].map(q=>`<line x1="${L}" y1="${T+ih*q}" x2="${W-R}" y2="${T+ih*q}" stroke="currentColor" opacity=".14" stroke-dasharray="3 3"/>`).join("");
 let paths=series.map((s,k)=>{let pts=s.values.map((v,i)=>`${x(i)},${y(v)}`).join(" ");return `<polyline points="${pts}" fill="none" stroke="${colors[k]}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`+s.values.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="${colors[k]}"/>`).join("")}).join("");
 let ticks=labels.map((v,i)=>labels.length<7||i===0||i===labels.length-1||i%Math.ceil(labels.length/5)===0?`<text x="${x(i)}" y="${H-6}" text-anchor="middle" fill="currentColor" opacity=".65" font-size="8">${esc(v)}</text>`:"").join("");
 return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de evolución" style="width:100%;height:auto;display:block">${grid}${paths}${ticks}</svg>`;
}
function setAnalysis(m,setNo){
 const acts=(m.actions||[]).filter(a=>a.set===setNo).slice().sort((a,b)=>String(a.at||"").localeCompare(String(b.at||"")));
 let ev=(m.scoreEvents||[]).filter(e=>e.set===setNo).slice().sort((a,b)=>String(a.at||"").localeCompare(String(b.at||"")));
 if(!ev.length){
  let us=0,them=0;
  ev=acts.filter(a=>a.pointFor).map(a=>{if(a.pointFor==="us")us++;else them++;return {side:a.pointFor,us,them,at:a.at}});
 }
 let scoreLabels=ev.map((e,i)=>String(i+1));
 let scoreUs=ev.map(e=>e.us),scoreThem=ev.map(e=>e.them);
 // Compatibilidad con partidos antiguos: reconstruye los puntos a partir de acciones registradas.
 if(ev.length&&ev.some(e=>typeof e.us!=="number")){
  let u=0,v=0;ev=ev.map(e=>{e.side==="us"?u++:v++;return {...e,us:u,them:v}});
  scoreUs=ev.map(e=>e.us);scoreThem=ev.map(e=>e.them);
 }
 const technical=[];
 for(let i=0;i<acts.length;i+=5){
  const chunk=acts.slice(i,i+5),values=chunk.map(a=>a.rating);
  const score=values.length?Math.round(values.reduce((sum,r)=>sum+({ "Punto directo":100,"Perfecta":100,"Saque difícil":85,"Positivo":75,"Positiva":75,"Ventaja":85,"Toque positivo":75,"Negativa":35,"Forzada":45,"Continuidad rival":35,"Continuidad":55,"Difícil":55,"Error":0}[r]??50),0)/values.length):0;
  technical.push({label:`${i+1}-${i+chunk.length}`,value:score,chunk});
 }
 const techLabels=technical.map(x=>x.label),techValues=technical.map(x=>x.value);
 const strong=technical.filter(x=>x.value>=75).length,weak=technical.filter(x=>x.value<45).length;
 const t=team(m.teamId);
 return `<div class="card timeline-analysis">
 <div class="section-title" style="margin-top:0"><h3>📈 Evolución del marcador</h3><span class="muted">${ev.length} puntos registrados</span></div>
 ${ev.length?chartSvg([{values:scoreUs},{values:scoreThem}],scoreLabels,Math.max(1,...scoreUs,...scoreThem),["#32c995","#ff6677"]):`<p class="muted">Todavía no hay puntos registrados en este set.</p>`}
 <div class="chart-legend"><span><i style="background:#32c995"></i>${esc(t?.name||"Nuestro equipo")}</span><span><i style="background:#ff6677"></i>${esc(m.opponent)}</span></div>
 <div class="section-title"><h3>⚡ Rendimiento técnico por tramos</h3><span class="muted">Cada tramo = 5 acciones</span></div>
 ${technical.length?chartSvg([{values:techValues}],techLabels,100,["#ffd447"]):`<p class="muted">Registra acciones para generar el gráfico técnico.</p>`}
 <div class="metric-grid"><div class="metric"><strong>${strong}</strong><small>Tramos fuertes</small></div><div class="metric"><strong>${weak}</strong><small>Tramos flojos</small></div><div class="metric"><strong>${acts.length}</strong><small>Acciones analizadas</small></div></div>
 <p class="hint" style="font-size:10px">Índice orientativo calculado a partir de las valoraciones de CYLSTATS (0-100). No es una estadística oficial. Los gráficos se basan en los registros disponibles.</p>
 <div class="section-title"><h3>Jugadas del set</h3><span class="muted">${acts.length} acciones</span></div>
 <div class="action-feed">${acts.map((a,i)=>{let p=t?.players.find(x=>x.id===a.playerId);return `<div class="feed-item"><span><b>${i+1}. #${esc(p?.number||"?")} ${esc(p?.name||"Jugador")}</b> · ${esc(a.fund)}</span><span class="${a.rating==="Error"?"error-text":"muted"}">${esc(a.rating)}</span></div>`}).join("")||`<p class="muted">Sin acciones registradas.</p>`}</div>
 </div>`;
}

function reportSet(mid,setNo){
 let m=db.matches.find(x=>x.id===mid);if(!m)return;
 let acts=m.actions.filter(a=>a.set===setNo),tmp={...m,actions:acts},s=statsFor(tmp);
 modal(`<div class="modal-head"><div><div class="eyebrow">RESUMEN DE SET</div><h2>Set ${setNo}</h2></div><button class="close" onclick="closeModal()">×</button></div>
 <div class="metric-grid"><div class="metric"><strong>${s.total}</strong><small>Acciones</small></div><div class="metric"><strong>${s.positive}</strong><small>Positivas*</small></div><div class="metric"><strong>${s.errors}</strong><small>Errores</small></div></div>
 <div class="section-title"><h3>Acciones por fundamento</h3></div>${bars(s.byFund)}${setAnalysis(m,setNo)}
 <div class="section-title"><h3>Estadísticas por rotación del colocador</h3></div>
 <p class="hint">Cada acción se asigna a la posición que ocupaba el colocador en ese instante. Incluye saque y recepción.</p>${rotationReport(acts)}
 <p class="hint" style="font-size:10px">* Positivas según la clasificación inicial de valoraciones. Las acciones anteriores a asignar colocador aparecen como «Sin rotación» y no se incluyen en R1–R6.</p>
 <button class="btn full" onclick="closeModal()">Continuar y configurar el siguiente set</button>`);
}
function matchAwards(m){
 const t=team(m.teamId),players=t?.players||[],actions=m.actions||[];
 const weights={"Punto directo":5,"Saque difícil":3,"Perfecta":3,"Positiva":2,"Ventaja":3,"Toque positivo":2,"Continuidad":1,"Difícil":1,"Forzada":-1,"Negativa":-2,"Continuidad rival":-1,"Error":-3};
 const ids=[...new Set(actions.map(a=>a.playerId).filter(Boolean))];
 const ranked=ids.map(pid=>{
  const p=players.find(x=>x.id===pid)||playerRecord(pid);if(!p)return null;
  const aa=actions.filter(a=>a.playerId===pid),positive=aa.filter(a=>GOOD.includes(a.rating)).length,errors=aa.filter(a=>a.rating==="Error").length,points=aa.filter(a=>a.pointFor==="us").length;
  const total=aa.reduce((sum,a)=>sum+(weights[a.rating]??0)+(a.pointFor==="us"?2:a.pointFor==="them"?-1:0),0);
  const index=Math.max(0,Math.min(100,Math.round(50+(total/Math.max(1,aa.length))*10)));
  return {player:p,count:aa.length,positive,errors,points,index,total};
 }).filter(Boolean).sort((a,b)=>b.index-a.index||b.points-a.points||b.positive-a.positive||a.errors-b.errors||b.count-a.count);
 const mvp=ranked[0]||null,top=ranked.slice(0,6);
 const card=x=>`<div class="award-player"><div class="award-avatar">${x.player.photo?`<img src="${x.player.photo}" alt="">`:`<span>#${esc(x.player.number||"—")}</span>`}</div><div class="award-info"><b>#${esc(x.player.number||"—")} ${esc(x.player.name)}</b><small>${x.count} acciones · ${x.positive} positivas · ${x.errors} errores · ${x.points} puntos</small></div><strong class="award-score">${x.index}<small>/100</small></strong></div>`;
 return `<section class="match-awards"><div class="award-heading"><span>🏆</span><div><div class="eyebrow">DISTINCIONES DEL PARTIDO</div><h3>6 de la jornada y MVP</h3></div></div>${mvp?`<div class="mvp-card"><div class="mvp-crown">🏆 MVP DEL PARTIDO</div>${card(mvp)}<p>Mejor índice de rendimiento según las acciones registradas.</p></div>`:`<p class="hint">No hay acciones individuales registradas suficientes para elegir un MVP.</p>`}<div class="section-title"><h3>El 6 de la jornada</h3></div>${top.length?`<div class="award-list">${top.map((x,i)=>`<div class="award-rank"><span class="rank-number">${i+1}</span>${card(x)}</div>`).join("")}</div>`:`<p class="hint">No hay jugadores con acciones registradas.</p>`}${ranked.length<6?`<p class="hint">Solo hay ${ranked.length} jugador(es) con acciones individuales registradas; por eso no se puede completar un seis de seis.</p>`:""}<p class="hint award-note">Valoración orientativa de 0 a 100 basada en la calidad de las acciones, puntos directos/conseguidos, errores y volumen de participación. No es una estadística oficial ni sustituye la valoración del entrenador. Los empates se resuelven por puntos, acciones positivas, menos errores y participación.</p></section>`;
}

function report(mid){let m=db.matches.find(x=>x.id===mid);if(!m)return;let s=statsFor(m),t=team(m.teamId),players=t?.players||[];modal(`<div class="modal-head"><div><div class="eyebrow">INFORME FINAL</div><h2>${esc(t?.name||"Equipo")} vs ${esc(m.opponent)}</h2></div><button class="close" onclick="closeModal()">×</button></div>${matchAwards(m)}<div class="metric-grid"><div class="metric"><strong>${s.total}</strong><small>Acciones</small></div><div class="metric"><strong>${s.positive}</strong><small>Positivas*</small></div><div class="metric"><strong>${s.errors}</strong><small>Errores</small></div></div><div class="section-title"><h3>Resultados por sets</h3></div><div class="card">${m.sets.map(x=>`<div class="list-row"><b>Set ${x.number}</b><strong>${x.us} — ${x.them}</strong></div>`).join("")||"Sin sets cerrados"}</div><div class="section-title"><h3>Evolución visual por set</h3></div>${m.sets.map(x=>setAnalysis(m,x.number)).join("")}<div class="section-title"><h3>Rendimiento por fundamento</h3></div>${bars(s.byFund)}<div class="section-title"><h3>Estadísticas por rotación del colocador</h3></div><p class="hint">Todas las acciones de cada rotación, tanto en saque como en recepción.</p>${rotationReport(m.actions)}<div class="section-title"><h3>Estadísticas individuales</h3></div>${s.byPlayer.map(x=>`<div class="list-row"><div><b>#${esc(x.player.number)} ${esc(x.player.name)}</b><small class="muted">${x.count} acciones · ${x.good} positivas · ${x.error} errores</small></div><span class="pill">${x.count}</span></div>`).join("")}<div class="section-title"><h3>Comparativa de acciones por jugador</h3></div>${bars(s.byPlayer.map(x=>({name:x.player.name,count:x.count})))}<div class="section-title"><h3>Cambios realizados</h3></div>${(m.substitutions||[]).map(x=>{let a=players.find(p=>p.id===x.outgoing),b=players.find(p=>p.id===x.incoming);return `<div class="list-row"><span>Set ${x.set} · Pos. ${x.position}</span><small>#${esc(a?.number||"")} ${esc(a?.name||"")} → #${esc(b?.number||"")} ${esc(b?.name||"")}</small></div>`}).join("")||`<p class="muted">No hay cambios registrados.</p>`}<p class="hint" style="font-size:10px">* Positivas calculadas con la lista inicial de valoraciones; son indicadores técnicos y no equivalen a puntos de marcador.</p><div class="actions"><button class="btn full" onclick="exportCSV('${m.id}')">Exportar CSV</button></div>`)}
function exportCSV(mid){let m=db.matches.find(x=>x.id===mid);if(!m)return;let t=team(m.teamId),players=t?.players||[];let rows=[["Partido",`${t?.name||""} vs ${m.opponent}`],["Fecha",m.date],["Competición",m.competition],[],["Set","Marcador propio","Marcador rival"],...m.sets.map(s=>[s.number,s.us,s.them]),[],["Set","Rotación colocador","Posición colocador","Jugador","Dorsal","Fundamento","Valoración","Fecha/hora"],...m.actions.map(a=>{let p=players.find(x=>x.id===a.playerId);return [a.set,a.rotation||"Sin asignar",a.setterPosition||"",p?.name||"",p?.number||"",a.fund,a.rating,a.at]}),[],["Cambios","Set","Posición","Sale","Entra"],...(m.substitutions||[]).map(x=>[x.set,x.position,players.find(p=>p.id===x.outgoing)?.name||"",players.find(p=>p.id===x.incoming)?.name||""])];let csv=rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(";")).join("\r\n");download(`voley-${slug(m.opponent)}-${m.date||"partido"}.csv`,"\ufeff"+csv,"text/csv;charset=utf-8");}
function backupJSON(){download("voley-stats-backup.json",JSON.stringify(db,null,2),"application/json")}
function slug(s){return String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
function download(name,data,type){let blob=new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
function deleteTeam(tid){let t=team(tid);if(!confirm(`¿Eliminar ${t.name}? Los partidos guardados conservarán sus estadísticas, pero no la ficha del equipo.`))return;db.teams=db.teams.filter(x=>x.id!==tid);save();render()}
function modal(html){document.getElementById("modal-root").innerHTML=`<div class="modal-backdrop" onclick="if(event.target===this)closeModal()"><div class="modal">${html}</div></div>`}
function closeModal(){document.getElementById("modal-root").innerHTML=""}
function updateConnection(){let el=document.getElementById("connection");el.textContent=navigator.onLine?"● ONLINE":"● OFFLINE";el.style.color=navigator.onLine?"#32c995":"#ffd447"}
window.addEventListener("online",updateConnection);window.addEventListener("offline",updateConnection);
if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}))}
updateConnection();render();
function toggleLiveFullscreen(){
 const root=document.documentElement;
 if(!document.fullscreenElement){
  const request=root.requestFullscreen?root.requestFullscreen():Promise.reject();
  Promise.resolve(request).then(()=>{
   if(screen.orientation&&screen.orientation.lock)screen.orientation.lock("landscape").catch(()=>{});
  }).catch(()=>{});
 }else if(document.exitFullscreen){document.exitFullscreen().catch(()=>{});}
}

