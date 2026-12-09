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
function fresh(){return {teams:[],matches:[]}}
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
 ${db.teams.length?db.teams.map(t=>`<div class="card"><div class="list-row"><div class="row-main"><div class="avatar">♟</div><div><strong>${esc(t.name)}</strong><small>${t.players.length} jugadores · ${t.players.filter(p=>p.libero).length} líberos</small></div></div><div class="actions"><button class="btn small secondary" onclick="teamForm('${t.id}')">Editar</button><button class="btn small ghost" onclick="deleteTeam('${t.id}')">×</button></div></div><div class="muted" style="font-size:11px;margin-top:10px">${t.players.map(p=>`#${esc(p.number)} ${esc(p.name)}${p.libero?' · L':''}`).join("　·　")||"Sin jugadores"}</div></div>`).join(""):`<div class="card empty"><div class="big">♟</div><b>Aún no hay equipos</b><p>Crea tu primera plantilla para configurar un partido.</p></div>`}`;
}
function matchesView(){
 return `<div class="page-head"><div><div class="eyebrow">CALENDARIO Y PARTIDOS</div><h1>Partidos</h1><p>Configura el encuentro y entra en modo directo.</p></div><button class="btn" onclick="matchForm()">＋ Crear</button></div>
 ${db.matches.filter(m=>m.status!=="done").length?db.matches.filter(m=>m.status!=="done").map(matchCard).join(""):`<div class="card empty"><div class="big">🏐</div><b>Prepara el próximo encuentro</b><p>Selecciona equipo, rival y competición.</p><button class="btn" onclick="matchForm()">Crear partido</button></div>`}
 <div class="section-title"><h2>Finalizados recientes</h2></div>${db.matches.filter(m=>m.status==="done").slice(-3).reverse().map(matchCard).join("")||`<p class="muted">Todavía no hay partidos finalizados.</p>`}`;
}
function matchCard(m){let t=team(m.teamId);return `<div class="card"><div class="list-row"><div><div class="eyebrow">${m.status==="live"?"● EN DIRECTO":"PARTIDO"}</div><strong>${esc(t?.name||"Equipo eliminado")} <span class="muted">vs</span> ${esc(m.opponent)}</strong><small class="muted">${esc(m.date||"")} · ${esc(m.competition||"Amistoso")}</small></div><span class="pill">${m.status==="live"?"SET "+m.currentSet:""+m.sets.length+" sets"}</span></div><div class="actions" style="margin-top:12px"><button class="btn small" onclick="openMatch('${m.id}')">${m.status==="done"?"Ver informe":"Abrir partido"}</button>${m.status==="live"?`<button class="btn small secondary" onclick="openMatch('${m.id}',true)">Directo</button>`:""}</div></div>`}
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
function libraryView(){
 let done=db.matches.filter(m=>m.status==="done").slice().reverse();
 return `<div class="page-head"><div><div class="eyebrow">HISTÓRICO</div><h1>Biblioteca</h1><p>Informes guardados localmente en este dispositivo.</p></div></div>
 ${done.length?done.map(m=>{let t=team(m.teamId);return `<div class="card"><div class="list-row"><div><strong>${esc(t?.name||"Equipo")} vs ${esc(m.opponent)}</strong><small>${esc(m.date||"")} · ${esc(m.competition||"")}</small></div><span class="pill yellow">${m.sets.length} sets</span></div><div class="muted" style="font-size:12px;margin:8px 0">${m.sets.map((s,i)=>`S${i+1}: ${s.us}-${s.them}`).join("　·　")}</div><div class="actions"><button class="btn small" onclick="report('${m.id}')">Ver informe</button><button class="btn small secondary" onclick="exportCSV('${m.id}')">Exportar CSV</button></div></div>`}).join(""):`<div class="card empty"><div class="big">▤</div><b>Tu biblioteca está vacía</b><p>Los partidos finalizados se guardarán aquí automáticamente.</p></div>`}
 <div class="card"><h3>Datos y privacidad</h3><p class="muted" style="font-size:12px">Los datos se guardan en el almacenamiento local del navegador. No se envían a ningún servidor. Usa Exportar CSV para crear una copia externa.</p><button class="btn small ghost" onclick="backupJSON()">Descargar copia completa (JSON)</button></div>`;
}
function teamForm(teamId){
 let t=teamId?team(teamId):{name:"",players:[]};
 modal(`<div class="modal-head"><h2>${teamId?"Editar equipo":"Nuevo equipo"}</h2><button class="close" onclick="closeModal()">×</button></div><form id="team-form"><div class="field"><label>Nombre del equipo</label><input name="name" required maxlength="45" value="${esc(t.name)}" placeholder="Ej. Senior femenino"></div><div class="section-title"><h3>Plantilla (máximo 14)</h3><button type="button" class="btn small secondary" onclick="addPlayerRow()">＋ Jugador</button></div><div id="player-rows">${t.players.map(playerRow).join("")}</div><p class="hint" style="font-size:11px">Marca uno o dos jugadores como líbero. La posición de pista es opcional; se usa el orden de plantilla si no se asigna.</p><button class="btn full" type="submit">Guardar equipo</button></form>`);
 document.getElementById("team-form").onsubmit=e=>{e.preventDefault();let rows=[...document.querySelectorAll(".player-row")].map(r=>({id:r.dataset.id||id(),name:r.querySelector('[name="pname"]').value.trim(),number:r.querySelector('[name="number"]').value.trim(),libero:r.querySelector('[name="libero"]').checked,position:Number(r.querySelector('[name="position"]').value)||null})).filter(p=>p.name);
 if(rows.length>14)return notify("Máximo 14 jugadores");if(rows.filter(p=>p.libero).length>2)return notify("Máximo dos líberos");if(new Set(rows.map(p=>p.number)).size!==rows.length)return notify("No repitas dorsales");
 if(teamId){t.name=e.target.name.value.trim();t.players=rows}else db.teams.push({id:id(),name:e.target.name.value.trim(),players:rows});save();closeModal();render();notify("Equipo guardado");};
}
function playerRow(p={}){return `<div class="player-row" data-id="${p.id||""}" style="display:grid;grid-template-columns:1fr 58px 62px 30px;gap:6px;align-items:center;margin:7px 0"><input name="pname" aria-label="Nombre" placeholder="Nombre" value="${esc(p.name||"")}" style="min-width:0;background:#091a31;border:1px solid #355170;color:white;border-radius:8px;padding:9px"><input name="number" aria-label="Dorsal" placeholder="#" value="${esc(p.number||"")}" style="width:58px;background:#091a31;border:1px solid #355170;color:white;border-radius:8px;padding:9px"><select name="position" aria-label="Posición" style="width:62px;background:#091a31;color:white;border:1px solid #355170;border-radius:8px;padding:8px"><option value="">Pos.</option>${[1,2,3,4,5,6].map(n=>`<option ${p.position===n?"selected":""}>${n}</option>`).join("")}</select><button type="button" class="close" style="width:30px;height:34px" onclick="this.parentElement.remove()">×</button><label style="grid-column:1/-1;font-size:11px;color:#a8bdd5"><input type="checkbox" name="libero" ${p.libero?"checked":""}> Líbero</label></div>`}
function addPlayerRow(){let c=document.getElementById("player-rows");if(c.querySelectorAll(".player-row").length>=14)return notify("Máximo 14 jugadores");c.insertAdjacentHTML("beforeend",playerRow())}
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
function awardPoint(m,side){
 if(!m)return;
 m.score[side]++;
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
 if(side)awardPoint(m,side);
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
function reportSet(mid,setNo){
 let m=db.matches.find(x=>x.id===mid);if(!m)return;
 let acts=m.actions.filter(a=>a.set===setNo),tmp={...m,actions:acts},s=statsFor(tmp);
 modal(`<div class="modal-head"><div><div class="eyebrow">RESUMEN DE SET</div><h2>Set ${setNo}</h2></div><button class="close" onclick="closeModal()">×</button></div>
 <div class="metric-grid"><div class="metric"><strong>${s.total}</strong><small>Acciones</small></div><div class="metric"><strong>${s.positive}</strong><small>Positivas*</small></div><div class="metric"><strong>${s.errors}</strong><small>Errores</small></div></div>
 <div class="section-title"><h3>Acciones por fundamento</h3></div>${bars(s.byFund)}
 <div class="section-title"><h3>Estadísticas por rotación del colocador</h3></div>
 <p class="hint">Cada acción se asigna a la posición que ocupaba el colocador en ese instante. Incluye saque y recepción.</p>${rotationReport(acts)}
 <p class="hint" style="font-size:10px">* Positivas según la clasificación inicial de valoraciones. Las acciones anteriores a asignar colocador aparecen como «Sin rotación» y no se incluyen en R1–R6.</p>
 <button class="btn full" onclick="closeModal()">Continuar y configurar el siguiente set</button>`);
}
function report(mid){let m=db.matches.find(x=>x.id===mid);if(!m)return;let s=statsFor(m),t=team(m.teamId),players=t?.players||[];modal(`<div class="modal-head"><div><div class="eyebrow">INFORME FINAL</div><h2>${esc(t?.name||"Equipo")} vs ${esc(m.opponent)}</h2></div><button class="close" onclick="closeModal()">×</button></div><div class="metric-grid"><div class="metric"><strong>${s.total}</strong><small>Acciones</small></div><div class="metric"><strong>${s.positive}</strong><small>Positivas*</small></div><div class="metric"><strong>${s.errors}</strong><small>Errores</small></div></div><div class="section-title"><h3>Resultados por sets</h3></div><div class="card">${m.sets.map(x=>`<div class="list-row"><b>Set ${x.number}</b><strong>${x.us} — ${x.them}</strong></div>`).join("")||"Sin sets cerrados"}</div><div class="section-title"><h3>Rendimiento por fundamento</h3></div>${bars(s.byFund)}<div class="section-title"><h3>Estadísticas por rotación del colocador</h3></div><p class="hint">Todas las acciones de cada rotación, tanto en saque como en recepción.</p>${rotationReport(m.actions)}<div class="section-title"><h3>Estadísticas individuales</h3></div>${s.byPlayer.map(x=>`<div class="list-row"><div><b>#${esc(x.player.number)} ${esc(x.player.name)}</b><small class="muted">${x.count} acciones · ${x.good} positivas · ${x.error} errores</small></div><span class="pill">${x.count}</span></div>`).join("")}<div class="section-title"><h3>Comparativa de acciones por jugador</h3></div>${bars(s.byPlayer.map(x=>({name:x.player.name,count:x.count})))}<div class="section-title"><h3>Cambios realizados</h3></div>${(m.substitutions||[]).map(x=>{let a=players.find(p=>p.id===x.outgoing),b=players.find(p=>p.id===x.incoming);return `<div class="list-row"><span>Set ${x.set} · Pos. ${x.position}</span><small>#${esc(a?.number||"")} ${esc(a?.name||"")} → #${esc(b?.number||"")} ${esc(b?.name||"")}</small></div>`}).join("")||`<p class="muted">No hay cambios registrados.</p>`}<p class="hint" style="font-size:10px">* Positivas calculadas con la lista inicial de valoraciones; son indicadores técnicos y no equivalen a puntos de marcador.</p><div class="actions"><button class="btn full" onclick="exportCSV('${m.id}')">Exportar CSV</button></div>`)}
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

