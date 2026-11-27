(function() {
  var btn = document.getElementById('contSubmit');
  var msg = document.getElementById('contMsg');
  if (!btn) return;
  btn.addEventListener('click', function() {
    var nombre = document.getElementById('contNombre').value.trim();
    msg.textContent = nombre
      ? '!Gracias, ' + nombre + '! Recibimos tu mensaje y te responderemos pronto.'
      : '!Gracias! Recibimos tu mensaje y te responderemos pronto.';
    msg.classList.add('show');
    document.getElementById('contNombre').value = '';
    document.getElementById('contCorreo').value = '';
    document.getElementById('contMensaje').value = '';
  });
})();
