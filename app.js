const $ = i => document.getElementById(i);
const N = '一二三四五六';
let g = 1, i = 0, k = 0;

// 將單字表的索引對應到例句庫 T
for (const L of Object.values(D)) {
  for (const x of L) {
    x[2] = T[x[2]];
  }
}

const clean = w => w.replace('(s)', 's').replace(/\(.*\)/, '').replace('/', ', ');

function getPicHtml(grade, word) {
  if (grade != 1 && grade != 2) return "";
  const key = (grade == 2 && (word === "orange" || word === "chicken" || word === "duck" || word === "fish")) ? word + "_2" : word;
  const v = PIC[key];
  if (!v) return "";
  if (v.startsWith("color:")) return `<span class="swatch" style="background:${v.slice(6)}"></span>`;
  return `<span class="pic">${v}</span>`;
}

// 只對一二年級轉換注音
function toRuby(text, grade) {
  if (grade != 1 && grade != 2) return text;
  let out = "";
  for (const ch of text) {
    if (ZY[ch]) {
      out += `<ruby>${ch}<rt>${ZY[ch]}</rt></ruby>`;
    } else {
      out += ch;
    }
  }
  return out;
}

let bestVoice = null;
function pickVoice() {
  if (!window.speechSynthesis) return;
  const vs = speechSynthesis.getVoices();
  if (!vs.length) return;
  bestVoice =
    vs.find(v => v.name.includes('Google US English')) ||
    vs.find(v => /Microsoft (Aria|Jenny|Guy|Ava|Andrew)/i.test(v.name)) ||
    vs.find(v => v.name === 'Samantha' || v.name === 'Alex') ||
    vs.find(v => v.lang === 'en-US' && !v.name.includes('Taiwan') && !v.name.includes('Chinese')) ||
    vs.find(v => v.lang.startsWith('en-US')) ||
    vs.find(v => v.lang.startsWith('en-'));
}

if (window.speechSynthesis) {
  speechSynthesis.onvoiceschanged = pickVoice;
  pickVoice();
}

function say(t, r) {
  if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
  speechSynthesis.resume();
  if (!bestVoice) pickVoice();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = 'en-US';
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (bestVoice && !isIOS) u.voice = bestVoice;
  u.rate = r;
  u.pitch = 1.0;
  speechSynthesis.speak(u);
}

function fill() {
  const [w, z, e] = D[g][i];
  const [en, tw] = e[k % e.length];
  const c = clean(w).split(', ')[0];
  const zz = z.replace(/[（(].*?[)）]/g, '').split(/[;；]/)[0].replace(/^覺得/, '').replace(/的$/, '');
  const f = s => s.replaceAll('{a}', /^[aeiou]/i.test(c) ? 'an' : 'a').replaceAll('{w}', c);
  let s = f(en);
  s = s[0].toUpperCase() + s.slice(1);
  const parts = clean(w).split(', ').map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp('\\b(?:' + parts.join('|') + ')\\b', 'i');
  const highlighted = re.test(s) ? s.replace(re, '<mark>$&</mark>') : s.replace(new RegExp('\\b(?:' + parts.join('|') + ')', 'i'), '<mark>$&</mark>');
  $('en').innerHTML = highlighted;
  const twText = tw.replaceAll('{z}', zz);
  $('tw').innerHTML = toRuby(twText, g);
  const exText = '💡 句子裡的 ' + clean(w) + ' 是「' + z + '」的意思。';
  $('ex').innerHTML = toRuby(exText, g);
  $('en').dataset.s = s;
}

function open_(n) {
  const L = D[g];
  i = (n + L.length) % L.length;
  k = 0;
  const picHtml = getPicHtml(g, L[i][0]);
  $('dpic').innerHTML = picHtml;
  $('dpic').hidden = !picHtml;
  $('w').textContent = L[i][0];
  $('z').innerHTML = toRuby(L[i][1], g);
  $('box').hidden = true;
  $('make').hidden = !L[i][2].length;
  if (!$('d').open) $('d').showModal();
}

function draw() {
  [...$('grades').children].forEach((b, n) => b.className = n + 1 == g ? 'on' : '');
  $('list').replaceChildren(...D[g].map(([w, z], n) => {
    const b = document.createElement('button');
    const s = document.createElement('small');
    const picHtml = getPicHtml(g, w);
    b.innerHTML = (picHtml ? picHtml : '') + `<div>${w}</div>`;
    s.innerHTML = toRuby(z, g);
    b.append(s);
    b.onclick = () => {
      open_(n);
      say(clean(w), .92);
    };
    return b;
  }));
}

[...N].forEach((c, n) => {
  const b = document.createElement('button');
  b.textContent = c + '年級';
  b.onclick = () => {
    g = n + 1;
    draw();
  };
  $('grades').append(b);
});

const word = r => say(clean(D[g][i][0]), r);
$('s1').onclick = () => word(.7);
$('s2').onclick = () => word(.3);
$('s3').onclick = () => say($('en').dataset.s, .7);
$('s4').onclick = () => say($('en').dataset.s, .3);
$('make').onclick = () => {
  $('box').hidden = false;
  $('make').hidden = true;
  k = Math.random() * D[g][i][2].length | 0;
  fill();
};
$('next').onclick = () => {
  k += 1 + (Math.random() * (D[g][i][2].length - 1) | 0);
  if (D[g][i][2].length < 2) {
    $('next').textContent = '只有這一句喔';
    setTimeout(() => $('next').textContent = '🔄 換一句', 1200);
  }
  fill();
};
$('prev').onclick = () => open_(i - 1);
$('fwd').onclick = () => open_(i + 1);
$('close').onclick = () => $('d').close();
$('d').onclose = () => window.speechSynthesis && speechSynthesis.cancel();

draw();
const VERSION = '版本 2026-12-23 第1版';
const tag = document.createElement('p');
tag.textContent = VERSION;
tag.style.cssText = 'text-align:center;font-size:13px;opacity:.6';
document.querySelector('main').append(tag);
