(function(){
  function wire(item){
    var q=item.querySelector('.faq-q'), a=item.querySelector('.faq-a');
    if(!q||!a) return;
    q.addEventListener('click', function(){
      var open=item.classList.toggle('open');
      q.setAttribute('aria-expanded', open ? 'true':'false');
      a.style.maxHeight=open ? a.scrollHeight+'px' : null;
    });
  }
  function wireAll(root){ root.querySelectorAll('.faq-item').forEach(wire); }
  var root=document.getElementById('faqs-root');
  if(!root) return;
  wireAll(root);
  if (location.protocol === 'file:') return;
  fetch('/api/public/faqs',{headers:{Accept:'application/json'}}).then(function(r){return r.ok?r.json():Promise.reject();}).then(function(data){
    if(!data||!Array.isArray(data.faqs)||!data.faqs.length) return;
    root.innerHTML='';
    data.faqs.forEach(function(x){
      var item=document.createElement('div'); item.className='faq-item';
      var q=document.createElement('button'); q.type='button'; q.className='faq-q'; q.setAttribute('aria-expanded','false');
      var s=document.createElement('span'); s.textContent=x.pregunta||'';
      var i=document.createElement('span'); i.className='icon'; i.setAttribute('aria-hidden','true'); i.textContent='+';
      q.append(s,i);
      var a=document.createElement('div'); a.className='faq-a';
      var p=document.createElement('p'); p.textContent=x.respuesta||''; a.append(p);
      item.append(q,a); root.append(item);
    });
    wireAll(root);
  }).catch(function(){});
})();
