(function () {
  var grid = document.getElementById('grid');
  var qEl = document.getElementById('q');
  var clearQ = document.getElementById('clearQ');
  var filterBtn = document.getElementById('filterBtn');
  var chips = document.getElementById('chips');
  var emptyEl = document.getElementById('empty');
  var sheet = document.getElementById('sheet');
  var sheetBd = document.getElementById('sheetBd');
  var sheetClose = document.getElementById('sheetClose');
  var listEl = document.getElementById('sheikhList');

  var items = [];
  var activeSheikh = '';
  var cards = [];

  function norm(s) {
    if (!s) return '';
    s = s.replace(/[\u064B-\u0655\u0670\u06D6-\u06ED\u0640]/g, '');
    s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
    s = s.replace(/[^\u0621-\u064A0-9 ]/g, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }
  function compact(s) { return norm(s).replace(/ /g, ''); }

  function fmtDur(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' + s : s);
  }

  function ytId(u) {
    var m = /(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/.exec(u || '');
    return m ? m[1] : '';
  }

  function cardFor(it) {
    var art = document.createElement('article');
    art.className = 'card';
    var h3 = document.createElement('h3');
    h3.textContent = 'الشيخ ' + it.s + ' — ' + it.q;
    var sub = document.createElement('p');
    sub.className = 'sub';
    var bits = [fmtDur(it.d) + ' دقيقة'];
    if (it.p) bits.push(it.p);
    else if (it.mb) bits.push(it.mb + ' ميجا');
    sub.textContent = bits.join(' · ');
    art.appendChild(h3); art.appendChild(sub);
    if (it.yt || /youtu\.?be/.test(it.u || '')) {
      var fr = document.createElement('iframe');
      fr.className = 'yt';
      fr.src = 'https://www.youtube-nocookie.com/embed/' + ytId(it.u);
      fr.loading = 'lazy';
      fr.allowFullscreen = true;
      fr.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      fr.setAttribute('title', 'الشيخ ' + it.s + ' — ' + it.q);
      fr.style.width = '100%'; fr.style.aspectRatio = '16 / 9'; fr.style.border = '0';
      fr.style.borderRadius = '12px'; fr.style.marginBottom = '10px'; fr.style.display = 'block';
      var yl = document.createElement('a');
      yl.className = 'dl'; yl.href = it.u; yl.target = '_blank'; yl.rel = 'noopener';
      yl.textContent = 'فتح على يوتيوب';
      art.appendChild(fr); art.appendChild(yl);
    } else {
      var au = document.createElement('audio');
      au.controls = true; au.preload = 'none'; au.src = it.u;
      var dl = document.createElement('a');
      dl.className = 'dl'; dl.href = it.u; dl.textContent = 'تنزيل الملف';
      dl.setAttribute('download', 'الشيخ ' + it.s + ' — ' + it.q + '.mp3');
      art.appendChild(au); art.appendChild(dl);
    }
    art.dataset.sh = norm(it.s);
    art.dataset.q = norm(it.q + ' ' + (it.p || ''));
    art.dataset.key = compact(it.s + ' ' + it.q + ' ' + (it.p || ''));
    return art;
  }

  function tagStatic(card) {
    var h3 = card.querySelector('h3');
    var txt = h3 ? h3.textContent : '';
    var parts = txt.split('—');
    var sh = (parts[0] || '').replace(/^\s*الشيخ\s*/, '');
    var q = parts.slice(1).join('—');
    card.dataset.sh = norm(sh);
    card.dataset.q = norm(q);
    card.dataset.key = compact(sh + ' ' + q);
    return card;
  }

  function render() {
    // keep any cards already in the markup (added by other tools) at the top
    var existing = Array.prototype.slice.call(grid.querySelectorAll('.card'));
    var seen = {};
    existing.forEach(function (c) {
      tagStatic(c);
      var au = c.querySelector('audio');
      if (au) { var s = au.getAttribute('src'); if (s) seen[decodeURIComponent(s)] = 1; }
    });
    items = items.filter(function (it) { return it && it.u && it.s && it.q && it.d; });
    // Fixed order: newest first by added date, ties broken by stable insertion seq.
    items.sort(function (a, b) {
      var da = a.added || '', db = b.added || '';
      if (da !== db) return da > db ? -1 : 1;
      var sa = (typeof a.seq === 'number' ? a.seq : 0), sb = (typeof b.seq === 'number' ? b.seq : 0);
      if (sa !== sb) return sa - sb;
      return 0;
    });
    items.forEach(function (it) {
      var k = decodeURIComponent(it.u);
      if (seen[k]) return;
      seen[k] = 1;
      grid.appendChild(cardFor(it));
    });
    cards = Array.prototype.slice.call(grid.querySelectorAll('.card'));
    buildSheikhList();
    apply();
  }

  function buildSheikhList() {
    var counts = {}, names = {};
    cards.forEach(function (c) {
      var sh = c.dataset.sh;
      if (!sh) return;
      counts[sh] = (counts[sh] || 0) + 1;
      names[sh] = (c.querySelector('h3') || {}).textContent || '';
    });
    var arr = Object.keys(counts).map(function (k) {
      var full = names[k].split('—')[0].replace(/^\s*الشيخ\s*/, '').trim();
      return { key: k, name: full, n: counts[k] };
    });
    arr.sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name, 'ar'); });
    listEl.innerHTML = '';
    var all = document.createElement('li');
    all.dataset.sh = '';
    all.innerHTML = '<span>كل الشيوخ</span>';
    listEl.appendChild(all);
    arr.forEach(function (x) {
      var li = document.createElement('li');
      li.dataset.sh = x.key;
      li.innerHTML = '<span></span>';
      li.firstChild.textContent = x.name;
      listEl.appendChild(li);
    });
  }

  function apply() {
    var toks = norm(qEl.value).split(' ').filter(Boolean).map(function (t) { return t.replace(/ /g, ''); });
    var shown = 0;
    cards.forEach(function (c) {
      var okSh = !activeSheikh || c.dataset.sh === activeSheikh;
      var okQ = true;
      for (var i = 0; i < toks.length; i++) {
        if (c.dataset.key.indexOf(toks[i]) === -1) { okQ = false; break; }
      }
      var on = okSh && okQ;
      c.style.display = on ? '' : 'none';
      if (on) shown++;
    });
    emptyEl.hidden = shown !== 0;
    clearQ.classList.toggle('on', qEl.value.length > 0);
    filterBtn.classList.toggle('on', !!activeSheikh);
    chips.innerHTML = '';
    if (activeSheikh) {
      var chip = document.createElement('span');
      chip.className = 'chip';
      var nm = '';
      cards.some(function (c) { if (c.dataset.sh === activeSheikh) { nm = c.querySelector('h3').textContent.split('—')[0].replace(/^\s*الشيخ\s*/, '').trim(); return true; } return false; });
      chip.textContent = nm || 'الشيخ';
      var x = document.createElement('button');
      x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'إلغاء التصفية');
      x.onclick = function () { activeSheikh = ''; apply(); };
      chip.appendChild(x);
      chips.appendChild(chip);
    }
    Array.prototype.forEach.call(listEl.children, function (li) {
      li.classList.toggle('sel', (li.dataset.sh || '') === activeSheikh);
    });
  }

  function openSheet() { sheet.classList.add('on'); }
  function closeSheet() { sheet.classList.remove('on'); }

  qEl.addEventListener('input', apply);
  clearQ.addEventListener('click', function () { qEl.value = ''; apply(); qEl.focus(); });
  filterBtn.addEventListener('click', function () { openSheet(); });
  sheetBd.addEventListener('click', closeSheet);
  sheetClose.addEventListener('click', closeSheet);
  listEl.addEventListener('click', function (e) {
    var li = e.target.closest ? e.target.closest('li') : null;
    if (!li) return;
    activeSheikh = li.dataset.sh || '';
    closeSheet();
    apply();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

  fetch('recitations.json?v=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (data) { items = data; render(); })
    .catch(function () { render(); });
})();
