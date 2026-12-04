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
