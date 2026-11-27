(function() {
  var grid = document.getElementById('historiaGrid');
  var total = 51;
  var base = 'anexo_nosotros/anexo_historias/';
  var html = '';
  for (var i = 1; i <= total; i++) {
    var ext = (i === 49) ? 'png' : 'jpg';
    var num = (i < 10 ? '0' : '') + i;
    html += '<div class="historia-flip" data-flip>' +
      '<div class="historia-flip-inner">' +
        '<div class="historia-flip-front"><img src="' + base + num + '.' + ext + '" alt="Historia ' + i + '" loading="lazy"></div>' +
        '<div class="historia-flip-back"><p>Historia ' + i + ' &mdash; Mr. WuauWuau</p></div>' +
      '</div>' +
    '</div>';
  }
  grid.innerHTML = html;
})();
