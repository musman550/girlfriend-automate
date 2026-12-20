(function(){
  var ua=navigator.userAgent||'',os='web';
  if(/iPad|iPhone|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1))os='ios';
  else if(/Android/i.test(ua))os='android';else if(/Windows/i.test(ua))os='windows';
  else if(/Mac/i.test(ua))os='mac';else if(/Linux|X11/i.test(ua))os='linux';
  var names={ios:'iPhone',android:'Android',windows:'Windows',mac:'Mac',linux:'Linux',web:''};
  var card=document.querySelector('#plats [data-os="'+os+'"]');
  if(card&&os!=='web'){card.classList.add('rec');var b=document.createElement('span');b.className='badge';b.textContent='Recommended for you';card.insertBefore(b,card.firstChild);
    var a=card.querySelector('a.btn'),h=document.getElementById('heroDl');if(a&&h){h.href=a.href;h.textContent=(os==='ios'?'Install on iPhone':'Download for '+names[os]);}}
})();

/* Always-current release info (docs/version.json is refreshed by CI after every release). */
(function () {
  var fmt = function (n) { return (n / 1048576 >= 10 ? Math.round(n / 1048576) : (n / 1048576).toFixed(1)) + ' MB'; };
  fetch('version.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) {
    if (!v || !v.tag) return;
    var line = document.getElementById('verline');
    if (line) { line.textContent = 'Latest release: ' + v.tag + (v.date ? ' (' + v.date + ')' : ''); line.hidden = false; }
    Object.keys(v.assets || {}).forEach(function (name) {
      var a = document.querySelector('#plats a.btn[href$="' + name + '"]');
      if (a && v.assets[name].size && a.textContent.indexOf('MB') === -1) a.textContent += ' · ' + fmt(v.assets[name].size);
    });
  }).catch(function () { /* offline or file missing: the page works without it */ });
})();
