(function(){
  document.querySelectorAll('.group-toggle').forEach(function(btn){
    btn.addEventListener('click', function(){
      var group=btn.closest('.portal-group');
      var open=group.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
})();
