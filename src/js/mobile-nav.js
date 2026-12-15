// Phone menu (bottom sheet) and action animation.
(function(){var b=document.body,nav=document.getElementById('nav'),t=document.createElement('button');t.id='navtog';t.type='button';t.setAttribute('aria-expanded','false');t.setAttribute('aria-label','Open menu');b.appendChild(t);
function sync(){var on=nav.querySelector('.on'),e=on&&on.querySelector('span');t.innerHTML='';var l=document.createElement('span');l.textContent=on?e.textContent+' '+on.textContent.slice(e.textContent.length):'Menu';var m=document.createElement('small');m.textContent=b.classList.contains('menu')?'Close ▾':'Menu ▴';t.append(l,m);t.setAttribute('aria-expanded',b.classList.contains('menu'))}
new MutationObserver(sync).observe(nav,{childList:true});sync();
function close(){b.classList.remove('menu');sync()}
t.addEventListener('click',function(){b.classList.toggle('menu');sync()});
document.addEventListener('click',function(e){if(b.classList.contains('menu')&&!e.target.closest('#navtog'))close();var x=e.target.closest('[data-act=autoplan],[data-act=shuffle],[data-act=saveoutfit]');if(x){var a=document.getElementById('app');a.classList.remove('flash');void a.offsetWidth;a.classList.add('flash')}});
document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
matchMedia('(min-width:700px)').addEventListener('change',close)})();
