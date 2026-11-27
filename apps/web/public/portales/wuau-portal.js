/* Motor de portales Mr. Wuau Wuau — estilo DentaCare. Datos demo en localStorage (reemplazables por la API). */
(()=>{
const C=window.ROL_CONFIG,$=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],K='wuau-'+C.id+'-',API='/api/public/portal/'+C.id,AUTH='/api/portal/auth',OUT='/api/portal/logout';
const ld=(k,d)=>{try{const v=localStorage[K+k];return v?JSON.parse(v):d}catch{return d}},sv=(k,v)=>{try{localStorage[K+k]=JSON.stringify(v)}catch{}};
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),$m=n=>'$'+(+n||0).toFixed(2),dt=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)},today=()=>dt(0);
const EMO={titular:'👑',afiliado:'🤝',cliente:'🛍️',colaborador:'🧑‍🍳',marketing:'📣',operaciones:'🚚',produccion:'🏭',proveedor:'🌾',calidad:'🔬'}[C.id]||'🐻';
const RO=['cliente','afiliado'].includes(C.id);
const D=(icon,title,sub,cols,rows,o={})=>{cols=cols.split(',').map(c=>{const[k,l,t='t']=c.split(':');return{k,l,t:t[0],o:t[0]=='s'?t.slice(2).split('|'):null}});const f=o.f||(cols.filter(c=>c.o).pop()||{}).k;return{icon,title,sub,cols,rows,f,...o}};
const MODS={
catalogo:D('🍬','Catálogo','Gomitas enchiladas Mr. Wuau Wuau','nombre:Producto,pres:Presentación:s=Bolsa 100g|Caja 12 u|Display 24 u,precio:Precio:$,stock:Stock:n,e:Emoji',[['Mango Chamoy','Bolsa 100g',1.8,320,'🥭'],['Sandía con Tajín','Bolsa 100g',1.8,210,'🍉'],['Osito Enchilado','Caja 12 u',18,80,'🐻'],['Aros de Piña Picosos','Bolsa 100g',2,150,'🍍'],['Tamarindo Extremo','Display 24 u',34,40,'🌶️']],{grid:1}),
pedidos:D('📦','Pedidos','Pedidos de gomitas y su estado','fecha:Fecha:d,cliente:Cliente,producto:Producto,cant:Cant.:n,total:Total:$,estado:Estado:s=Pendiente|En producción|Enviado|Entregado',[['2026-11-24','Tienda Doña Rosa','Mango Chamoy',50,90,'Pendiente'],['2026-11-23','Minimarket Sol','Osito Enchilado',10,180,'En producción'],['2026-11-21','Kiosco Quito Norte','Sandía con Tajín',80,144,'Enviado'],['2026-11-18','Distribuidora Andes','Tamarindo Extremo',5,170,'Entregado']]),
caja:D('💵','Caja','Ingresos y egresos del día','fecha:Fecha:d,concepto:Concepto,tipo:Tipo:s=Ingreso|Egreso,monto:Monto:$,metodo:Método:s=Efectivo|Transferencia|Tarjeta',[['2026-11-26','Venta mostrador','Ingreso',240,'Efectivo'],['2026-11-26','Compra de azúcar y chile','Egreso',120,'Transferencia'],['2026-11-25','Pedido Minimarket Sol','Ingreso',180,'Transferencia'],['2026-11-25','Empaques','Egreso',65,'Tarjeta']],{f:'tipo'}),
calidad:D('🔬','Calidad','Control de lotes y pruebas','lote:Lote,producto:Producto,prueba:Prueba:s=Picante|Humedad|Microbiología|Sabor|Empaque,fecha:Fecha:d,resultado:Resultado:s=Aprobado|En revisión|Rechazado',[['L-1108','Mango Chamoy','Microbiología','2026-11-25','Aprobado'],['L-1109','Osito Enchilado','Picante','2026-11-25','En revisión'],['L-1110','Aros de Piña','Humedad','2026-11-26','Rechazado'],['L-1111','Tamarindo Extremo','Sabor','2026-11-26','Aprobado']]),
proveedores:D('🏷️','Proveedores','Insumos y calificación','nombre:Proveedor,insumo:Insumo,contacto:Contacto,calif:Calif. (1-5):n,estado:Estado:s=Activo|En evaluación|Suspendido',[['AzúcarAndes','Azúcar y glucosa','099 111 2233',5,'Activo'],['Chiles del Valle','Chile en polvo','098 222 3344',4,'Activo'],['Gelatinas Quito','Gelatina','097 333 4455',3,'En evaluación'],['EmpaquesPro','Bolsas y cajas','096 444 5566',2,'Suspendido']]),
agenda:D('📅','Agenda','Actividades programadas','fecha:Fecha:d,hora:Hora,actividad:Actividad,resp:Responsable,estado:Estado:s=Programada|En curso|Hecha',[['2026-11-27','08:00','Mezcla lote L-1112','Carlos','En curso'],['2026-11-27','11:00','Despacho a Minimarket Sol','Ana','Programada'],['2026-11-28','09:00','Limpieza de moldes','Luis','Programada'],['2026-11-26','15:00','Conteo de inventario','Ana','Hecha']]),
personal:D('🧑‍🤝‍🧑','Personal','Equipo y turnos','nombre:Nombre,cargo:Cargo,turno:Turno:s=Mañana|Tarde|Noche,tel:Teléfono,estado:Estado:s=Activo|Vacaciones|Permiso',[['Carlos Mena','Maestro gomitero','Mañana','099 555 1010','Activo'],['Ana Pérez','Despachos','Tarde','098 555 2020','Activo'],['Luis Toapanta','Empaque','Mañana','097 555 3030','Vacaciones'],['Sofía Ruiz','Calidad','Tarde','096 555 4040','Activo']],{f:'estado'}),
marketing:D('📣','Marketing','Campañas y promociones','nombre:Campaña,canal:Canal:s=Instagram|TikTok|WhatsApp|Ferias,pres:Presupuesto:$,alcance:Alcance:n,estado:Estado:s=Planificada|Activa|Finalizada',[['Black Friday Picante','Instagram',300,12000,'Activa'],['Reto #WuauChallenge','TikTok',150,45000,'Activa'],['Feria Navideña Quito','Ferias',500,0,'Planificada'],['Combo Halloween','WhatsApp',80,3200,'Finalizada']],{f:'estado'}),
contenido:D('🎬','Contenido','Calendario de contenido','titulo:Título,tipo:Tipo:s=Reel|Post|Historia|Blog,fecha:Fecha:d,estado:Estado:s=Idea|Producción|Publicado',[['Cómo se hacen las gomitas enchiladas','Reel','2026-11-28','Producción'],['Top 3 sabores más picantes','Post','2026-11-29','Idea'],['Detrás de cámaras: la fábrica','Historia','2026-11-25','Publicado']]),
clientes:D('👥','Clientes','Tiendas, mayoristas y consumidores','nombre:Cliente,ciudad:Ciudad,tipo:Tipo:s=Tienda|Mayorista|Consumidor,compras:Compras:$,estado:Estado:s=Activo|Nuevo|Inactivo',[['Tienda Doña Rosa','Quito',"Tienda",420,'Activo'],['Distribuidora Andes','Ambato','Mayorista',2800,'Activo'],['Minimarket Sol','Cuenca','Tienda',640,'Nuevo'],['Kiosco Quito Norte','Quito','Tienda',150,'Inactivo']],{f:'tipo'}),
inventario:D('🗃️','Inventario','Insumos y producto terminado','item:Ítem,cat:Categoría:s=Insumo|Producto terminado|Empaque,stock:Stock:n,min:Mínimo:n,estado:Estado:s=OK|Bajo|Agotado',[['Azúcar (kg)','Insumo',180,100,'OK'],['Chile en polvo (kg)','Insumo',12,30,'Bajo'],['Bolsas 100g','Empaque',0,500,'Agotado'],['Mango Chamoy (bolsas)','Producto terminado',320,150,'OK']],{f:'estado'}),
produccion:D('🏭','Producción','Lotes en planta','lote:Lote,producto:Producto,cant:Cantidad:n,fecha:Fecha:d,etapa:Etapa:s=Programado|Mezclado|Moldeado|Enchilado|Empacado',[['L-1112','Mango Chamoy',2000,'2026-11-27','Mezclado'],['L-1113','Osito Enchilado',800,'2026-11-28','Programado'],['L-1111','Tamarindo Extremo',600,'2026-11-26','Empacado'],['L-1110','Aros de Piña',1200,'2026-11-26','Enchilado']]),
reportes:D('📈','Reportes','Resultados por periodo','nombre:Reporte,periodo:Periodo:s=Semanal|Mensual|Trimestral,ventas:Ventas:$,utilidad:Utilidad:$,estado:Estado:s=Borrador|Listo',[['Ventas Noviembre','Mensual',8450,2300,'Borrador'],['Ventas Octubre','Mensual',7920,2050,'Listo'],['Semana 47','Semanal',2010,540,'Listo']],{f:'periodo'}),
ordenes:D('🧾','Órdenes de compra','Compras que Mr. Wuau Wuau te realiza','oc:Orden,insumo:Insumo,cant:Cantidad:n,total:Total:$,fecha:Fecha:d,estado:Estado:s=Enviada|Confirmada|Recibida',[['OC-0231','Azúcar 500 kg',500,425,'2026-11-22','Confirmada'],['OC-0232','Chile en polvo 80 kg',80,360,'2026-11-24','Enviada'],['OC-0229','Gelatina 120 kg',120,540,'2026-11-15','Recibida']]),
entregas:D('🚛','Mis entregas','Despachos hacia la fábrica','guia:Guía,oc:Orden,fecha:Fecha:d,transp:Transportista,estado:Estado:s=En ruta|Entregada|Retrasada',[['G-501','OC-0231','2026-11-28','TransAndina','En ruta'],['G-499','OC-0229','2026-11-18','Cargo Quito','Entregada'],['G-498','OC-0228','2026-11-14','TransAndina','Retrasada']]),
pagos:D('💳','Pagos','Facturas y cobros','fact:Factura,oc:Orden,monto:Monto:$,vence:Vence:d,estado:Estado:s=Pendiente|Pagado|Vencido',[['F-3010','OC-0229',540,'2026-12-05','Pendiente'],['F-3002','OC-0225',310,'2026-11-10','Vencido'],['F-2994','OC-0220',720,'2026-11-01','Pagado']]),
soporte:D('💬','Soporte','Crea un ticket y te respondemos','asunto:Asunto,cat:Categoría:s=Pedido|Pago|Producto|Otro,msg:Mensaje:x,estado:Estado:s=Abierto|En curso|Resuelto',[['Retraso en mi pedido','Pedido','¿Cuándo llega mi entrega?','Abierto'],['Factura duplicada','Pago','Me llegó dos veces.','Resuelto']])};

const ICO={resumen:'🏠',cuenta:'👤'},ORD=RO;
MODS.promos=D('🎟️','Promociones','Descuentos y ofertas vigentes','nombre:Promoción,codigo:Código,dto:Descuento %:n,vence:Vence:d,estado:Estado:s=Activa|Por vencer|Vencida',[['2x1 en Osito Enchilado','OSO2X1',50,'2026-12-05','Activa'],['Black Friday Picante','BF26',20,'2026-11-29','Por vencer'],['Envío gratis desde $50','ENVIOWUAU',0,'2026-12-31','Activa'],['Combo Halloween','HALLO',15,'2026-11-01','Vencida']]);
MODS.comisiones=D('💰','Comisiones','10% sobre tus ventas; se pagan al entregar','fecha:Fecha:d,pedido:Pedido,venta:Venta:$,pct:%:n,monto:Comisión:$,estado:Estado:s=Pendiente|Pagada',[],{calc:()=>R('pedidos').filter(r=>r.cliente==perfil().nombre).map(r=>({id:r.id,fecha:r.fecha,pedido:r.producto,venta:r.total,pct:10,monto:+(r.total*.1).toFixed(2),estado:r.estado=='Entregado'?'Pagada':'Pendiente'}))});
Object.entries({agenda:'fecha',contenido:'fecha',entregas:'fecha',produccion:'fecha',pagos:'vence',ordenes:'fecha',pedidos:'fecha',calidad:'fecha',caja:'fecha',promos:'vence'}).forEach(([k,v])=>MODS[k].dk=v);
const OV=id=>(C.ov||{})[id]||{};
const def=id=>{const o=OV(id);let m={...MODS[id],...o};if(o.cols)m=D(m.icon,m.title,m.sub,o.cols,o.rows||[],{grid:m.grid});return m};
const isRO=id=>!!OV(id).ro||(id=='catalogo'&&ORD)||!!MODS[id].calc;
const PFN={cliente:'Tienda Doña Rosa',afiliado:'Distribuidora Andes',proveedor:'AzúcarAndes'};
const perfil=()=>ld('perfil',{nombre:PFN[C.id]||C.label+' Demo',email:'demo@mrwuauwuau.com',tel:'',empresa:'Mr. Wuau Wuau'});
const kk=id=>(OV(id).rows||id=='soporte'?K:'wuau-')+id;
const S=(id,v)=>{try{localStorage[kk(id)]=JSON.stringify(v)}catch{}};
const sh=v=>typeof v=='string'&&/^2026-1[12]-\d\d$/.test(v)?dt(Math.round((Date.parse(v)-Date.parse('2026-11-27'))/864e5)):v;
const R=id=>{const m=def(id);if(m.calc)return m.calc();let r;try{r=JSON.parse(localStorage[kk(id)])}catch{}if(!r){r=m.rows.map((a,i)=>({id:i+1,...Object.fromEntries(m.cols.map((c,j)=>[c.k,sh(a[j])]))}));S(id,r)}return r};
const RS=id=>OV(id).scope?R(id).filter(r=>r.cliente==perfil().nombre):R(id);
let view='resumen',Q='',F={},V={},mOk=null,CAL={y:new Date().getFullYear(),m:new Date().getMonth(),sel:today()};
const PAL=i=>`var(--b${i%7+1})`,fmt=(c,v)=>c.t=='$'?$m(v):v;
const stc=v=>/Rechaz|Vencid|Agotad|Suspend|Retras/.test(v)?'c':/Pendient|revisi|Bajo|Idea|Borrador|Planific|Abierto|evaluaci|Programad|Egreso|Por vencer/.test(v)?'w':/Inactiv/.test(v)?'d':'';
const cell=(c,v)=>c.o?`<span class="st ${stc(v)}">${E(v)}</span>`:c.t=='$'?$m(v):E(v);
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),2200)};
function modal(t,b,ok,fn){$('#mt').textContent=t;$('#mb').innerHTML=b;const o=$('#mok');o.hidden=!ok;o.textContent=ok||'';mOk=fn;$('#modal').hidden=false;const f=$('#mb input,#mb select,#mb textarea');f&&f.focus()}
const close=()=>$('#modal').hidden=true;
/* ---- lógica entre módulos (datos compartidos entre portales) ---- */
function hook(id,old,n){
 if(id=='pedidos'&&n.estado=='Entregado'&&old?.estado!='Entregado'){const c=R('caja');c.unshift({id:Date.now(),fecha:today(),concepto:'Pedido '+n.cliente,tipo:'Ingreso',monto:n.total,metodo:'Transferencia'});S('caja',c)}
 if(id=='produccion'&&n.etapa=='Empacado'&&old?.etapa!='Empacado'){const iv=R('inventario'),x=iv.find(i=>i.item==n.producto+' (bolsas)');if(x)x.stock+=n.cant;else iv.unshift({id:Date.now(),item:n.producto+' (bolsas)',cat:'Producto terminado',stock:n.cant,min:100,estado:'OK'});S('inventario',iv)}}
function form(id,rid,pre){const m=def(id),r=rid?R(id).find(x=>x.id==rid):{};
 const fld=c=>{const v=r[c.k]??(c.t=='d'?(pre||today()):c.t=='n'||c.t=='$'?0:c.o?c.o[0]:'');return `<label>${c.l}${c.o?`<select name="${c.k}">${c.o.map(o=>`<option ${o==v?'selected':''}>${E(o)}</option>`).join('')}</select>`:c.t=='x'?`<textarea name="${c.k}">${E(v)}</textarea>`:`<input name="${c.k}" value="${E(v)}" type="${c.t=='d'?'date':c.t=='n'||c.t=='$'?'number':'text'}" ${c.t=='$'?'step="0.01"':''}>`}</label>`};
 modal((rid?'Editar · ':'Nuevo · ')+m.title,m.cols.map(fld).join(''),'Guardar',()=>{const o={};m.cols.forEach(c=>{const v=$(`#mb [name=${c.k}]`).value;o[c.k]=c.t=='n'||c.t=='$'?+v:v});
  if(!String(o[m.cols[0].k]).trim()){toast('Completa el primer campo');return}
  if(id=='inventario')o.estado=o.stock<=0?'Agotado':o.stock<o.min?'Bajo':'OK';
  let rows=R(id);const old=rid?rows.find(x=>x.id==rid):null;if(rid)rows=rows.map(x=>x.id==rid?{...x,...o}:x);else rows.unshift({id:Date.now(),...o});S(id,rows);hook(id,old,o);close();draw();toast('Guardado ✓')})}
const flt=id=>{const m=def(id);return RS(id).filter(r=>(!F[id]||r[m.f]==F[id])&&(!Q||JSON.stringify(Object.values(r)).toLowerCase().includes(Q.toLowerCase())))};
const acts=(id,r)=>`<div class="acts"><button class="ib" data-a="edit:${id}:${r.id}" aria-label="Editar">✏️</button><button class="ib del" data-a="del:${id}:${r.id}" aria-label="Eliminar">🗑️</button></div>`;
/* ---- gráficos ---- */
function donut(c,cnt){const T=cnt.reduce((a,b)=>a+b,0)||1,L0=2*Math.PI*45;let off=0;return `<div class="donutw"><svg class="donut" viewBox="0 0 120 120"><g transform="rotate(-90 60 60)">${cnt.map((n,i)=>{const L=n/T*L0,s=`<circle cx="60" cy="60" r="45" stroke="${PAL(i)}" stroke-dasharray="${L} ${L0-L}" stroke-dashoffset="${-off}"/>`;off+=L;return s}).join('')}</g></svg><div class="leg">${c.o.map((o,i)=>`<div><i data-style="background:${PAL(i)}"></i>${E(o)}<b>${cnt[i]}</b></div>`).join('')}</div></div>`}
const bars=(lab,val,tips,col)=>{const mx=Math.max(1,...val);return `<div class="bars"><div class="cols">${lab.map((l,i)=>`<div class="col"><span class="tip">${tips[i]}</span><div class="bar" data-style="height:max(8px,calc(${val[i]/mx*100}% - 22px));background:${col?col(i):PAL(i)}"></div>${E(String(l).slice(0,10))}</div>`).join('')}</div></div>`};
const dist=id=>{const m=def(id),c=m.cols.find(c=>c.k==m.f),rows=RS(id);return{m,c,cnt:c.o.map(o=>rows.filter(r=>r[m.f]==o).length)}};
function summary(id,rows){const m=def(id),fc=m.cols.find(c=>c.k==m.f),nc=m.cols.find(c=>c.t=='$')||m.cols.find(c=>c.t=='n'&&c.k!='e');if(!fc||!nc||rows.length<2)return'';
 const cnt=fc.o.map(o=>rows.filter(r=>r[m.f]==o).length),top=[...rows].sort((a,b)=>b[nc.k]-a[nc.k]).slice(0,6),sum=rows.reduce((a,r)=>a+(+r[nc.k]||0),0);
 return `<section class="row r2"><div class="card"><div class="ch"><h3>Por ${fc.l.toLowerCase()}</h3></div>${donut(fc,cnt)}</div><div class="card"><div class="ch"><h3>${nc.l}</h3><span class="pill">Σ ${fmt(nc,+sum.toFixed(2))}</span></div>${bars(top.map(r=>r[m.cols[0].k]),top.map(r=>+r[nc.k]||0),top.map(r=>fmt(nc,r[nc.k])))}</div></section>`}
/* ---- calendario ---- */
function calHTML(id){const m=def(id),k=m.dk,by={};RS(id).forEach(r=>(by[r[k]]=by[r[k]]||[]).push(r));
 const first=new Date(CAL.y,CAL.m,1),off=(first.getDay()+6)%7,dim=new Date(CAL.y,CAL.m+1,0).getDate(),MN=first.toLocaleDateString('es',{month:'long',year:'numeric'});
 let c=['L','M','X','J','V','S','D'].map(d=>`<b class="ch0">${d}</b>`).join('')+'<i></i>'.repeat(off);
 for(let d=1;d<=dim;d++){const iso=`${CAL.y}-${String(CAL.m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,n=(by[iso]||[]).length;c+=`<button class="cd ${iso==today()?'td':''} ${iso==CAL.sel?'sl':''}" data-a="day:${iso}">${d}${n?`<u>${n}</u>`:''}</button>`}
 const ev=by[CAL.sel]||[];
 return `<div class="ch"><h3 data-style="text-transform:capitalize">${m.icon} ${MN}</h3><div><button class="see" data-a="cal:-1">‹</button> <button class="see" data-a="cal:1">›</button></div></div><div class="cal">${c}</div><div data-style="margin-top:10px"><p class="sum">${m.title} · ${CAL.sel}</p>${ev.length?ev.map(r=>`<div class="track"><div class="cover" data-style="background:var(--accentSoft)">${E(r.e||m.icon)}</div><div><b>${E(r[m.cols[0].k])}</b><span>${m.cols.slice(1,3).map(c=>E(r[c.k])).join(' · ')}</span></div></div>`).join(''):'<p class="empty">Sin eventos este día</p>'}</div>`}
/* ---- vistas ---- */
function crud(id){const m=def(id),rows=flt(id),fc=m.cols.find(c=>c.k==m.f),ro=isRO(id),vm=V[id]||(['agenda','contenido'].includes(id)?'cal':'list');
 const tabs=m.dk?`<div class="tabs"><button class="${vm=='cal'?'on':''}" data-a="vm:${id}:cal">📅 Calendario</button><button class="${vm=='list'?'on':''}" data-a="vm:${id}:list">☰ Lista</button></div>`:'';
 const bar=`<p class="mut">${E(m.sub)}</p><div class="toolbar">${tabs}${fc&&vm!='cal'?['',...fc.o].map(o=>`<button class="chip ${(F[id]||'')==o?'on':''}" data-a="f:${id}:${o}">${o||'Todos'}</button>`).join(''):''}<span class="sum">${rows.length} registros</span>${ro?'':`<button class="btn" data-a="new:${id}">＋ Nuevo</button>`}</div>`;
 if(vm=='cal'&&m.dk)return bar+`<div class="card">${calHTML(id)}${ro?'':`<div class="mact"><button class="btn sm" data-a="new:${id}:${CAL.sel}">＋ Agregar en ${CAL.sel}</button></div>`}</div>`;
 if(!rows.length)return bar+'<div class="card empty2">Sin resultados.</div>';
 const sm=summary(id,RS(id));
 if(m.grid)return bar+sm+`<div class="tg2">${rows.map(r=>`<div class="card tcard v"><div class="gi">${E(r.e||m.icon)}</div><b>${E(r[m.cols[0].k])}</b><span class="mut">${E(r.pres)} · Stock ${r.stock}</span><em>${$m(r.precio)}</em>${ORD&&id=='catalogo'?`<button class="btn sm" data-a="order:${r.id}">Pedir 🛒</button>`:ro?'':acts(id,r)}</div>`).join('')}</div>`;
 return bar+sm+`<div class="card tw"><table class="tb"><thead><tr>${m.cols.map(c=>`<th>${c.l}</th>`).join('')}${ro?'':'<th></th>'}</tr></thead><tbody>${rows.map(r=>`<tr>${m.cols.map(c=>`<td>${cell(c,r[c.k])}</td>`).join('')}${ro?'':`<td>${acts(id,r)}</td>`}</tr>`).join('')}</tbody></table></div>`}
function agg(sp){let[m,fn,fl]=sp.split('|'),rows=RS(m);if(fl){const[k,v]=fl.split('=');rows=rows.filter(r=>r[k]==v)}if(fn=='count')return rows.length;const k=fn.split(':')[1],t=def(m).cols.find(c=>c.k==k).t,s=rows.reduce((a,r)=>a+(+r[k]||0),0);return t=='$'?$m(s):s}
function resumen(){const Z=C.res,d1=dist(Z.ch),d2=dist(Z.ch2),ls=def(Z.ls),first=C.modulos.find(x=>x.id!='resumen'),nt=notes().length;
 return `<section class="hero"><div class="char">${EMO}</div><div class="txt"><h2>¡Hola, ${E(perfil().nombre)}!</h2><p>${E(C.desc)}${nt?` Tienes <b>${nt}</b> alerta(s) 🔔.`:''}</p><button class="btn" data-a="go:${first.id}">${ICO[first.id]||def(first.id).icon} Ir a ${first.label}</button></div></section>
 <section class="stats">${Z.st.map(s=>`<div class="card stat"><div class="ic">${s[0]}</div>${s[1]}<strong>${agg(s[2])}</strong><small>datos en vivo</small></div>`).join('')}</section>
 <section class="row r2"><div class="card"><div class="ch"><h3>${d1.m.title} por ${d1.c.l.toLowerCase()}</h3><button class="see" data-a="go:${Z.ch}">Ver todo</button></div>${bars(d1.c.o,d1.cnt,d1.cnt)}</div><div class="card"><div class="ch"><h3>${d2.m.title} · ${d2.c.l.toLowerCase()}</h3><button class="see" data-a="go:${Z.ch2}">Ver todo</button></div>${donut(d2.c,d2.cnt)}</div></section>
 <section class="row r2"><div class="card">${calHTML(Z.cal)}</div><div class="card"><div class="ch"><h3>Recientes · ${ls.title}</h3><button class="see" data-a="go:${Z.ls}">Ver todo</button></div>${RS(Z.ls).slice(0,5).map(r=>`<div class="track"><div class="cover" data-style="background:var(--accentSoft)">${E(r.e||ls.icon)}</div><div><b>${E(r[ls.cols[0].k])}</b><span>${ls.cols.slice(1,3).map(c=>E(r[c.k])).join(' · ')}</span></div></div>`).join('')||'<p class="empty">Sin registros</p>'}</div></section>`}
function cuenta(){const p=perfil(),n=ld('notif',{pedidos:1,promos:1,stock:0}),L={nombre:'Nombre',email:'Correo',tel:'Teléfono',empresa:'Empresa'};
 return `<div class="rowf"><div class="card"><div class="pr"><div class="dav em">${EMO}</div><div><h2>${E(p.nombre)}</h2><p class="mut">${C.label} · ${E(p.email)}</p></div></div><div class="mbox flat">${Object.keys(L).map(k=>`<label>${L[k]}<input id="pf_${k}" value="${E(p[k])}"></label>`).join('')}<div class="mact"><button class="btn" data-a="savep">Guardar cambios</button></div></div></div>
 <div class="card"><h3 data-style="margin-bottom:6px">Preferencias de notificación</h3>${[['pedidos','Estado de pedidos'],['promos','Promociones y sabores nuevos'],['stock','Alertas de inventario']].map(([k,l])=>`<div class="mi"><i>🔔</i><span>${l}</span><button class="tog ${n[k]?'on':''}" data-a="tog:${k}" aria-label="${l}"></button></div>`).join('')}</div></div>`}
function order(id){const cat=R('catalogo'),p=cat.find(x=>x.id==id);if(p.stock<1){toast('Sin stock 😢');return}p.stock--;S('catalogo',cat);const rows=R('pedidos');rows.unshift({id:Date.now(),fecha:today(),cliente:perfil().nombre,producto:p.nombre,cant:1,total:p.precio,estado:'Pendiente'});S('pedidos',rows);toast('Pedido creado 🛒 Míralo en Mis pedidos');draw()}
/* ---- notificaciones ---- */
function notes(){const o=[];(C.res.nt||[]).forEach(s=>{const[mod,fl,ic,tx]=s.split('|'),[,k,op,v]=fl.match(/(\w+)(!?=)(.+)/),n=RS(mod).filter(r=>op=='='?r[k]==v:r[k]!=v).length;if(n)o.push({ic,tx:tx.replace('{n}',n),mod})});return o}
function bell(){const n=notes().length,s=Math.min(ld('seen',0),n),b=$('#bd');if(b){b.textContent=n-s;b.hidden=n-s<=0}}
function draw(){const id=view,t=C.modulos.find(x=>x.id==id)||{label:id};$('#h1').textContent=t.label;$$('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.a=='go:'+id));
 $('#mView').innerHTML=id=='resumen'?resumen():id=='cuenta'?cuenta():crud(id);bell()}
function go(v){view=v;Q='';$('#q').value='';draw();scrollTo({top:0,behavior:'smooth'})}
/* ---- login y shell ---- */
/* ---- conexión con backend (lectura; fallback a demo local) ---- */
const MAP_BACKEND={
 catalogo:p=>({nombre:p.nombre,pres:p.categoria||'',precio:p.precio,stock:p.stock??p.stock_actual??0,e:''}),
 pedidos:p=>({fecha:p.fecha,cliente:p.cliente,producto:p.producto||p.codigo,cant:p.cant||1,total:p.total,estado:p.estado}),
 inventario:p=>({item:p.insumo,cat:p.categoria||'Insumo',stock:p.stock,min:p.minimo,estado:p.estado}),
 clientes:p=>({nombre:p.nombre,ciudad:p.ciudad||'',tipo:'Cliente',compras:p.pedidos||0,estado:'Activo'}),
 proveedores:p=>({nombre:p.nombre,insumo:p.provee||'',contacto:p.contacto||'',calif:5,estado:p.activo==='si'?'Activo':'Suspendido'}),
 caja:p=>({fecha:p.fecha,concepto:p.concepto,tipo:p.tipo,monto:p.monto,metodo:'Transferencia'}),
 reportes:p=>({nombre:p.producto,periodo:'Mensual',ventas:p.precio,utilidad:0,estado:'Listo'}),
 produccion:p=>({lote:p.insumo,producto:p.insumo,cant:p.disponible,fecha:'',etapa:'Programado'}),
 personal:p=>({nombre:p.nombre,cargo:p.rol,turno:p.turno||'',tel:'',estado:p.activo==='si'?'Activo':'Inactivo'}),
 agenda:p=>({fecha:p.fecha,hora:p.desde,actividad:p.descripcion||p.lugar,resp:'',estado:'Programada'}),
 calidad:p=>({lote:p.titulo,producto:p.descripcion,prueba:'',fecha:p.meta,resultado:p.estado}),
 marketing:p=>({nombre:p.titulo,canal:'',pres:0,alcance:0,estado:p.estado}),
 contenido:p=>({titulo:p.titulo,tipo:'Post',fecha:p.meta,estado:p.estado})
};
function rowsDesdeBackend(id,d){
 const items = Array.isArray(d && d.items) ? d.items : (Array.isArray(d && d.tarjetas) ? d.tarjetas : []);
 if(!items.length) return null;
 const fn=MAP_BACKEND[id];
 if(!fn) return null;
 return items.map((x,i)=>({id:x.id||i+1,...fn(x)}));
}
async function syncBackend(){
 if(location.protocol==='file:') return;
 let allowed=null;
 try{
   const r=await fetch(API,{headers:{Accept:'application/json'},credentials:'same-origin'});
   if(r.status===401){ window.__portalAuthFailed=true; return; }
   if(!r.ok) return;
   const d=await r.json();
   if(Array.isArray(d.modulos)) allowed=new Set(d.modulos);
 }catch(e){ return; }
 const mods=(C.modulos||[]).map(m=>m.id).filter(id=>id!=='resumen'&&id!=='cuenta'&&id!=='soporte'&&(!allowed||allowed.has(id)));
 await Promise.all(mods.map(async id=>{
   if(C.ov && C.ov[id] && C.ov[id].rows) return;
   try{
     const res=await fetch(API+'/'+id,{headers:{Accept:'application/json'},credentials:'same-origin'});
     if(!res.ok) return;
     const d=await res.json();
     const rows=rowsDesdeBackend(id,d);
     if(rows && rows.length) S(id,rows);
   }catch(e){}
 }));
}

async function portalLogin(email,password){
 try{
  const r=await fetch(AUTH,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({email,password,rol:C.id})});
  return r.status;
 }catch(e){ return 0; }
}

function login(){document.body.classList.add('lgn');$('#portal').innerHTML=`<div id="login"><div class="lg1"><div data-style="font-size:92px;text-align:center;margin-bottom:-46px;position:relative;z-index:2">${EMO}</div><form class="aform af1" id="lf"><h1>Portal ${C.label}</h1><p class="sub">Mr. Wuau Wuau · gomitas enchiladas</p><div class="fl2"><div class="in2"><span class="t">✉️</span><input name="em" type="email" placeholder="Correo" aria-label="Correo" value="demo@mrwuauwuau.com"></div></div><div class="fl2"><div class="in2"><span class="t">🔒</span><input name="pw" type="password" placeholder="Contraseña" aria-label="Contraseña" value="wuau123"></div></div><p class="msg" id="lm"></p><button class="lgo">Ingresar</button><p class="demo2">Demo: demo@mrwuauwuau.com / wuau123</p></form></div></div>`;
 $('#lf').onsubmit=async e=>{e.preventDefault();const f=e.target;const em=f.elements.em.value.trim(),pw=f.elements.pw.value;if(!/@/.test(em)||pw.length<4){$('#lm').textContent='Revisa tu correo y contraseña (mín. 4 caracteres).';return}const st=await portalLogin(em,pw);if(st===401){$('#lm').textContent='Credenciales incorrectas.';return}if(st&&st!==200){$('#lm').textContent='No se pudo validar la sesión con el servidor.';return}if(!st&&!(em==='demo@mrwuauwuau.com'&&pw==='wuau123')){$('#lm').textContent='Backend no disponible. Usa el acceso demo.';return}const p=perfil();p.email=em;sv('perfil',p);sv('ses',1);window.__portalAuthFailed=false;syncBackend().then(boot,boot)}}
function boot(){sv('ses',1);document.body.classList.remove('lgn');
$('#portal').innerHTML=`<div class="app"><aside class="side"><div class="avatar" data-style="display:grid;place-items:center;font-size:58px">${EMO}</div><div class="hi">${C.label}</div>
<nav id="nav">${C.modulos.map(x=>`<button data-a="go:${x.id}"><span data-style="font-size:20px">${ICO[x.id]||def(x.id).icon}</span><span>${x.label}</span></button>`).join('')}</nav>
<div class="prem"><div data-style="font-size:44px">🌶️</div><b>Mr. Wuau Wuau</b>Gomitas enchiladas<a class="btn" href="../site/index.html">Volver al sitio</a><button class="btn ghost" data-a="out" data-style="margin-top:8px;width:100%">Cerrar sesión</button></div></aside>
<main class="main"><div class="top"><h1 id="h1"></h1><label class="search">🔍<input id="q" placeholder="Buscar…" aria-label="Buscar"></label><button class="round" data-a="bell" aria-label="Notificaciones">🔔<span class="badge" id="bd" hidden></span></button></div><div id="mView"></div></main></div>
<div class="modal" id="modal" hidden><div class="mbox"><h3 id="mt"></h3><div id="mb"></div><div class="mact"><button class="btn ghost" data-a="close">Cerrar</button><button class="btn" id="mok" data-a="ok"></button></div></div></div><div class="toast" id="toast"></div>`;
$('#q').oninput=e=>{Q=e.target.value;if(view!='resumen'&&view!='cuenta')draw()};view='resumen';draw()}
document.body.dataset.theme='wuau';document.body.style.setProperty('--accent',C.accent);document.title=C.label+' · Mr. Wuau Wuau';
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const[a,x,y]=b.dataset.a.split(':');
 if(a=='go')go(x);else if(a=='gom'){close();go(x)}else if(a=='f'){F[x]=y;draw()}else if(a=='new')form(x,null,y);else if(a=='edit')form(x,y);else if(a=='order')order(+x);else if(a=='close')close();else if(a=='ok'&&mOk)mOk();
 else if(a=='vm'){V[x]=y;draw()}else if(a=='day'){CAL.sel=x;CAL.y=+x.slice(0,4);CAL.m=+x.slice(5,7)-1;draw()}else if(a=='cal'){const d=new Date(CAL.y,CAL.m+ +x,1);CAL.y=d.getFullYear();CAL.m=d.getMonth();draw()}
 else if(a=='out'){fetch(OUT,{method:'POST',credentials:'same-origin'}).catch(()=>{});sv('ses',0);boot()}
 else if(a=='bell'){const n=notes();modal('Notificaciones',n.length?n.map(i=>`<button class="mi" data-a="gom:${i.mod}"><i>${i.ic}</i><span>${E(i.tx)}</span></button>`).join(''):'<p class="empty">Todo al día 🎉</p>',n.length?'Marcar como leídas':null,()=>{sv('seen',n.length);close();bell()})}
 else if(a=='del')modal('Eliminar','<p class="mp">¿Eliminar este registro?</p>','Eliminar',()=>{S(x,R(x).filter(r=>r.id!=y));close();draw();toast('Eliminado')});
 else if(a=='tog'){const n=ld('notif',{pedidos:1,promos:1,stock:0});n[x]=n[x]?0:1;sv('notif',n);draw()}
 else if(a=='savep'){const p={};['nombre','email','tel','empresa'].forEach(k=>p[k]=$('#pf_'+k).value);sv('perfil',p);toast('Perfil actualizado ✓');draw()}});
sv('ses',1);boot();try{syncBackend().catch(function(){})}catch(e){}
})();

