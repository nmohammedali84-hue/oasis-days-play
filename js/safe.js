/* Oasis Days — v3.9 "Safe & Suitable": the fixes from the 2026-12-12 attack test on our own files
 * (od-tests/security). A save file is untrusted: it may be edited by hand or come from someone else.
 *   CLEAN IN    every save is cleaned before it is read: no "__proto__" / "constructor" style keys or
 *               values (they passed table lookups and locked the farm), lists and maps cut to real sizes
 *               (25,000 animals froze the page), orders rebuilt from known fields (HTML could be injected)
 *   CLAMP OUT   after reading, numbers are put back in their real ranges (no negative or endless coins,
 *               day 0, energy -500 ...), and camel / animal names go through the kind-name filter
 *   IMPORT      at most 500 KB, a dry run of the farm before it is written to a slot
 *   KIDS        the grown-ups check has 5 mixed answers and a 30 s wait after 2 wrong ones; a save can
 *               switch Little Farmers mode on but never off; the name filter also catches look-alike
 *               letters, spaced-out words, Arabic-script insults, links and direction-flip characters
 *   SHOP        buying or selling a zero / negative / broken amount does nothing; a day cannot end twice at once */
(function (OD) {
  'use strict';
  var Safe = OD.Safe = { MAX_IMPORT: 500000, MAX_LIST: 300, MAX_KEYS: 1500, MAX_DEPTH: 12 };
  var PROTO = {};                                             // "x in PROTO" = a name every object inherits
  function bad(k) { return typeof k === 'string' && (k in PROTO); }
  function own(o, k) { return !!o && typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); }
  Safe.own = own;
  function int(v, lo, hi, def) { v = +v; if (!isFinite(v)) v = def === undefined ? lo : def; return Math.max(lo, Math.min(hi, Math.floor(v))); }
  Safe.int = int;

  /* ---------- clean a save before reading ---------- */
  function walk(v, depth) {
    if (v === null || typeof v === 'boolean') return v;
    if (typeof v === 'number') return isFinite(v) ? Math.max(-1e15, Math.min(1e15, v)) : 0;
    if (typeof v === 'string') return bad(v) ? '' : (v.length > 400 ? v.slice(0, 400) : v);
    if (typeof v !== 'object' || depth > Safe.MAX_DEPTH) return null;
    if (Array.isArray(v)) return v.slice(0, Safe.MAX_LIST).map(function (x) { return walk(x, depth + 1); });
    var out = {}, n = 0;
    Object.keys(v).some(function (k) {
      if (bad(k)) return false;
      if (++n > Safe.MAX_KEYS) return true;
      out[k] = walk(v[k], depth + 1);
      return false;
    });
    return out;
  }
  Safe.clean = function (d) {
    var c = walk(d, 0);
    if (!c || typeof c !== 'object' || Array.isArray(c)) return c;
    if (Array.isArray(c.orders)) c.orders = c.orders.slice(0, 20).filter(function (o) { return o && typeof o === 'object' && own(OD.PEOPLE, o.who) && own(OD.CROPS, o.crop); }).map(function (o) {
      // only known fields, in their own order, numbers in range (a good order comes back unchanged)
      var NUM = { id: [0, 1e9], qty: [1, 99], days: [0, 99], due: [0, 1e6], reward: [0, 5000], posted: [0, 1e6] }, out = {};
      Object.keys(o).forEach(function (k) {
        if (k === 'who' || k === 'crop') out[k] = o[k];
        else if (k === 'taken' || k === 'rare') out[k] = !!o[k];
        else if (NUM[k]) { var v = +o[k]; out[k] = isFinite(v) ? Math.max(NUM[k][0], Math.min(NUM[k][1], k === 'qty' || k === 'id' ? Math.floor(v) : v)) : NUM[k][0]; }
      });
      if (out.qty === undefined) out.qty = 1; if (out.reward === undefined) out.reward = 0;
      return out;
    });
    if (Array.isArray(c.pickups)) c.pickups = c.pickups.slice(0, 80);
    if (c.ranch && Array.isArray(c.ranch.animals)) c.ranch.animals = c.ranch.animals.slice(0, 30);
    if (!own(OD.Areas, c.area)) c.area = 'farm';
    if (!own(OD.WEATHER, c.weather)) delete c.weather;
    if (!own(OD.WEATHER, c.forecast)) delete c.forecast;
    if (!own(OD.CROPS, c.special)) delete c.special;
    if (!own(OD.CROPS, c.seedType)) delete c.seedType;
    if (c.camel && !own(OD.Areas, c.camel.area)) delete c.camel.area;
    [c.plots, c.fields && c.fields.falaj].forEach(function (st) {
      if (st && typeof st === 'object') Object.keys(st).forEach(function (k) { var p = st[k]; if (!/^\d{1,3},\d{1,3}$/.test(k) || !p || typeof p !== 'object') delete st[k]; else if (p.crop && !own(OD.CROPS, p.crop.type)) p.crop = null; });
    });
    return c;
  };
  /* ---------- put numbers back in their real ranges after reading ---------- */
  function counts(o, hi) { if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (typeof o[k] === 'number' || o[k] === null) o[k] = int(o[k], 0, hi || 9999); }); }
  Safe.clamp = function (s) {
    if (!s) return s;
    var G = OD.Game;
    s.day = int(s.day, 1, 100000, 1); s.coins = int(s.coins, 0, 9999999); s.xp = int(s.xp, 0, 10000000);
    try { s.energy = Math.max(0, Math.min(G.energyMax(s), +s.energy || 0)); s.water = int(s.water, 0, G.capacity(s)); } catch (e) { s.energy = Math.max(0, Math.min(100, +s.energy || 0)); }
    s.manure = int(s.manure, 0, 9999); s.trough = int(s.trough, 0, OD.CONFIG.troughCapacity || 10);
    [s.seeds, s.bag, s.store, s.food, s.materials, s.camel && s.camel.bags, s.ranch && s.ranch.items, s.world && s.world.items, s.world && s.world.crafts].forEach(function (o) { counts(o); });
    counts(s.stats, 1e9);
    if (s.ranch) s.ranch.firewood = int(s.ranch.firewood, 0, 999);
    if (s.coop) { s.coop.eggs = int(s.coop.eggs, 0, 999); s.coop.sold = int(s.coop.sold, 0, 1e9); }
    if (s.grove) s.grove.jars = int(s.grove.jars, 0, 1e6);
    if (s.terraces) { s.terraces.honey = int(s.terraces.honey, 0, 9999); s.terraces.tank = int(s.terraces.tank, 0, OD.TERRACES.tank); }
    if (s.coast) ['trips', 'dives', 'deepest'].forEach(function (k) { s.coast[k] = int(s.coast[k], 0, 1e6); });
    if (s.world) s.world.tentDecor = int(s.world.tentDecor, 0, OD.WEAVE.maxDecor);      // v5.0.3: a huge number froze the page for good
    if (s.camel) { s.camel.name = Safe.kindName(s.camel.name, OD.CONFIG.camelName, true); s.camel.manure = int(s.camel.manure, 0, 99); }
    if (s.farmerName !== undefined) s.farmerName = Safe.kindName(s.farmerName, OD.CONFIG.farmerName, true);
    if (s.ranch && Array.isArray(s.ranch.animals)) s.ranch.animals.forEach(function (a) { a.name = Safe.kindName(a.name, (OD.RANCH.kinds[a.kind] || {}).name || 'Friend', true); });
    return s;
  };

  /* ---------- kind names ---------- */
  var LOOK = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'х': 'x', 'у': 'y', 'і': 'i', 'ѕ': 's', 'ſ': 's', 'к': 'k', 'м': 'm', 'т': 't', 'в': 'b', 'н': 'h', '@': 'a', '$': 's', '0': 'o', '1': 'i', '!': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', 'v': 'u' };
  var EXTRA = ['fuck', 'fuk', 'phuck', 'shit', 'bitch', 'cunt', 'porn', 'whore', 'slut', 'penis', 'vagina', 'nazi', 'hitler', 'xxx'];      // refused anywhere in a name
  var WHOLE = ['ass', 'kill', 'sex', 'nude', 'drug', 'die', 'dick', 'cock'];                // refused as a whole word (so "Skill" is fine)
  var ARABIC = ['كلب', 'حمار', 'غبي', 'قحب', 'شرموط', 'خرا', 'طيز', 'لعن', 'حقير', 'تافه', 'منيوك', 'عاهر'];
  /* v5.0.3 "Locked Gate": the 2026-12-27 attack test found plain rude words, slurs and tricks (accents, harakat,
     other Arabic letter forms, f*ck, kys ...) passing; this second check strips marks first and knows many more words */
  var L2 = { 'а':'a','е':'e','о':'o','р':'p','с':'c','х':'x','у':'y','і':'i','ѕ':'s','ſ':'s','к':'k','м':'m','т':'t','в':'b','н':'h','г':'r','ԁ':'d','ԛ':'q','ԝ':'w',
    'α':'a','ε':'e','ι':'i','ο':'o','ρ':'p','τ':'t','υ':'u','ν':'v','κ':'k','χ':'x','φ':'f','ƒ':'f','ꜰ':'f','ғ':'f','ı':'i','ł':'l','ß':'ss','æ':'ae','ø':'o','đ':'d','ħ':'h',
    '@':'a','$':'s','0':'o','1':'i','!':'i','|':'i','3':'e','4':'a','5':'s','7':'t','8':'b','9':'g','6':'g','€':'e','£':'l','¢':'c' };
  var AR_MAP = { 'ک':'ك','ڪ':'ك','گ':'ك','ی':'ي','ى':'ي','ې':'ي','ئ':'ي','ة':'ه','ۀ':'ه','ھ':'ه','أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ؤ':'و','ڤ':'ف','پ':'ب' };
  var ARABIZI = { '2':'a','3':'a','5':'kh','6':'t','7':'h','8':'gh','9':'q' };
  var EN_ANY = ['fuck','fuk','fck','fcuk','fuq','phuk','phuq','kock','shit','bitch','biatch','beyotch','cunt','kunt','cnut','porn','pron','whore','slut','skank','penis','vagina','dildo','nazi','hitler','heil','swastika',
    'niger','niga','nigr','fagot','retard','rape','rapist','molest','pedo','paedo','wank','twat','jiz','cumshot','nipl','clit','murder','terorist','lmfao','mofo','boner','erection','schlong','pised','sharmut','sharmout','kiler','fxk','asshole','arsehole','ashole','dumbas','jackas','smartas','badas','ashat','dickhead','motherf','pusy','boob','tits','titie','tity','horny','nude','naked','sexy','seks','secks','segs','suicide','kys','kms','stfu','gtfo','wtf','fml','omfg','milf','thot','bolock','wanker','bastard','tranny','kike','chink','sharmot','gahba','qahba','kahba','manyok','manyak','metnak','khawal','dayoth','kosomak','kusomak','yelaan','buttface','fucc','shutup','hateu','hateyou','poopyhead','idiotface','dumdum','kanzir','khanzeer','ksomk','qhba','ghba','nigg','niglet','nibba','negga','neeger','nigguh','nigha','kneegrow','nikger','faggy','retart','butthole','orgasm','spunk','jism','tiddies','bewbs','penus','vajina','puzzy','fooking','fuhk','fawk','biotch','shiet','arsehol','vajayjay','pussee','poosy','ritard','raype','raep','hitlr','nahtzee','hornee','poophead','dumass','dumbbutt','suicidal','khinzir','manyouk','haiwan','dayoos','yalaan','yilaan','diedie','pussay','sexting','thicc','dilf','fock','fuxk','btch','biach','shyt','azzhole','dikhed','kusummak','mitnak','dayouth','haywan','ahbal','wasikh','hitla','natzi','unalive','bugger','goddam','damnit','crapy'];
  var EN_WORD = ['pussi','bich','sht','shat','shiz','dic','dyck','coq','kawk','penys','peen','pusi','cnt','twot','killu','sexi','sx','nips','kum','peepee','weewee','weiner','doodoo','idiut','stoopid','murda','lardo','klb','ghaby','nayek','zebb','tizak','jahsh','wsikh','habla','looti','nig','fgt','tard','orgy','semen','fack','feck','frick','hore','sloot','luti','spic','fuc','ugly','beer','vodka','zbi','kss','ayr','khra','poopy','ass','arse','kil','kill','killer','sex','die','ded','dead','dik','dick','dicks','cok','cock','cocks','kok','cawk','anal','anus','piss','prick','knob','hoe','hoes','fag','tit','poo','poop','turd','fart','crap','damn','hel','hell','idiot','stupid','dumb','moron','loser','drug','drugs','weed','meth','coke','cocaine','heroin','gun','bomb','stab','shoot','xx','xxx','kalb','kelb','hmar','himar','hmara','ghabi','zib','zebi','zeby','kos','kus','kuss','tiz','teez','khara','neek','nyk','ars','tafeh','haqer','hayawan','wasakh','wsakh','cum','butt','vag','kkk','fatso','fatty','negro','wiener','m3ars','drunk','stoned','ayre','ayri','sxe','prn','azz'];
  var AR_ANY = ['كلب','كلاب','حمار','حمير','غبي','قحب','شرموط','زبر','كسمك','كس ام','كسخت','خرا','خره','خري','طيز','لعن','حقير','تافه','منيوك','عاهر','حيوان','بهيمه','خنزير','قرد','جحش','اهبل','هبله','وسخ','قذر','نذل','سافل','واطي','منحط','زق','تفو','انقلع','نيك','نياك','انيك','متناك','نيج','منيوج','لوطي','لواط','خول','مخنث','شاذ','سحاق','ديوث','عرص','معرص','ملعون','زاني','زانيه','زنا','ابن حرام','ولد حرام','بنت حرام','سكس','بورن','خايس','بقره','ثور','تيس','يخرب بيتك'];
  var AR_WORD = ['زب','زبي','زباله','كس','مص','تف'];
  var MARKS = null; try { MARKS = new RegExp('[\\p{M}\\p{Cf}\\u0640\\u115F\\u1160\\u3164\\uFFA0\\u180E\\u2800]', 'gu'); } catch (e) { MARKS = /[\u0300-\u036f\u064b-\u065f\u0670\u0640\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\u00ad\u034f\u180e]/g; }
  function sq(t) { return t.replace(/(.)\1+/g, '$1'); }
  function sq2(t) { return t.replace(/(.)\1\1+/g, '$1$1'); }
  /* v5.0.3 review: a word with a double letter (boob, ass, kill) is matched with runs cut to two, not to one, so "Bob" or
     "Alan" are not taken for it; real names and words that contain a rude root are allowed as whole words */
  function has(t1, t2, w) { return /(.)\1/.test(w) ? t2.indexOf(w) >= 0 : t1.indexOf(w) >= 0; }
  var ALLOW = {};
  ('nazih nazia nazim nazira shital scrappy speedo grapefruit phuket alan dylan lana milan roland leilani orlando yolanda lance bob bobby bobo kabob gabi nik zeb airi grape grapes spicy spice fuchsia marsa isis dong po pop ' +
   'scunthorpe thoth milford kunta torpedo drape scrape as asad shiitake pussycat swanky jizelle jihad alanoud lanoud ' +
   'خوله خولي الخولي حميراء حميره الحميري تيسير اسحاق جهاد رزق الرزاق عبدالرزاق كلباء الكلباني العنود عنود نيكول نيكا الشاذلي شاذيه ثوريه ثريا زقزوق خريف ' +
   'الخنزيري زبرجد زنات ريزق').split(' ').forEach(function (w) { ALLOW[w] = true; });
  function map(t, m, m2) { return t.split('').map(function (c) { return m[c] || (m2 && m2[c]) || c; }).join(''); }
  /* v5.0.3 review 2: "as shole" or "Bob Oobs": an allowed word next to others must not hide a word made by joining them */
  function anyHits(t) { var lat = map(String(t).toLowerCase(), L2).replace(/[^a-z]/g, ''), a1 = sq(lat), a2 = sq2(lat); return EN_ANY.filter(function (w) { return has(a1, a2, w); }); }
  Safe.joined = function (v) {
    var toks = String(v).split(/\s+/).filter(Boolean); if (toks.length < 2) return false;
    var own = {}; toks.forEach(function (t) { anyHits(t).forEach(function (w) { own[w] = true; }); });
    var j = toks.join('').toLowerCase().replace(/[^a-z]/g, '');
    return anyHits(j).some(function (w) { return !own[w]; }) || EN_WORD.some(function (w) { return (/(.)\1/.test(w) ? sq2(j) : sq(j)) === w; });
  };
  Safe.unallowed = function (v) { return String(v).split(/\s+/).filter(function (t) { var k = t.toLowerCase().replace(/['’`-]/g, ''); return !ALLOW[k] && !ALLOW[map(k, AR_MAP)]; }).join(' '); };
  Safe.rude = function (text) {
    var v = String(text || ''); try { v = v.normalize('NFKC').normalize('NFKD'); } catch (e) {}
    v = v.replace(MARKS, '').toLowerCase();
    v = Safe.unallowed(v);
    if (!v.trim()) return false;
    var lat = map(v, L2), latWords = lat.split(/[^a-z*]+/).filter(Boolean).map(function (w) { return sq(w.replace(/\*/g, '')); });
    var latWords2 = lat.split(/[^a-z*]+/).filter(Boolean).map(function (w) { return sq2(w.replace(/\*/g, '')); });
    var latRaw = lat.replace(/[^a-z]/g, ''), latAll = sq(latRaw), latAll2 = sq2(latRaw), azRaw = map(v, ARABIZI, L2).replace(/[^a-z]/g, ''), arabizi = sq(azRaw), arabizi2 = sq2(azRaw);
    var arW = map(v, AR_MAP), arAll = sq(arW.replace(/[^ء-ي]/g, '')), arSp = sq(arW.replace(/[^ء-ي ]/g, '').replace(/ +/g, ' ').trim());
    if (/[a-z]\*+[a-z]/.test(v)) return true;                                     // f*ck, sh*t
    if (EN_ANY.some(function (w) { return has(latAll, latAll2, w) || has(arabizi, arabizi2, w); })) return true;
    if (EN_WORD.some(function (w) { var two = /(.)\1/.test(w); return (two ? latWords2 : latWords).indexOf(w) >= 0 || (two ? latAll2 : latAll) === w || (two ? arabizi2 : arabizi) === w; })) return true;
    if (AR_ANY.some(function (w) { return w.indexOf(' ') >= 0 ? arSp.indexOf(w) >= 0 : arAll.indexOf(w) >= 0; })) return true;
    if (AR_WORD.some(function (w) { return arSp.split(' ').indexOf(w) >= 0 || arAll === w; })) return true;
    var lat2r = (v.split('').map(function (c) { return c === '1' || c === '|' ? 'l' : c === 'l' ? 'i' : c === '6' ? 's' : (L2[c] || c); }).join('').replace(/[^a-z]/g, '')), lat2 = sq(lat2r), lat2b = sq2(lat2r);
    if (EN_ANY.some(function (w) { return has(lat2, lat2b, w); }) || EN_WORD.some(function (w) { return (/(.)\1/.test(w) ? lat2b : lat2) === w; })) return true;
    if (/(^|[^a-z])(f+[uvx]*c+k+|f+[uv]+k+|p+h+[uv]+[ck]+)/.test(lat)) return true;
    return /kcuf|tihs|hctib|k{3}/.test(lat);                                          // backwards
  };
  var BIDI = /[​-‏‪-‮⁠-⁩﻿]/g;
  Safe.kindName = function (text, fallback, old) {      // old: a name already in a save (5.0.2 allowed other letters; still checked for rude words)
    var full = String(text === undefined || text === null ? '' : text).replace(BIDI, '').replace(/[<>{}\[\]\\`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 64), v = full.slice(0, 16).trim();
    if (!v) return fallback;
    if (full.length > v.length && (Safe.rude(full) || Safe.rude(full.replace(/I/g, 'l')) || Safe.joined(full))) return fallback;   // v5.0.3 review 2: a word cut off at 16 letters
    /* v5.0.3 (his choice 2026-12-27): names are written in English letters only (A to Z, space, ' and -): no look-alike
       letters, numbers or other scripts can hide a word */
    if (!old && (/[^A-Za-z '\-]/.test(v) || !/[A-Za-z]/.test(v))) return fallback;
    if (old && (/[^A-Za-z\u0621-\u064A '\-]/.test(v) || !/[A-Za-z\u0621-\u064A]/.test(v))) return fallback;     // review 4: a save or import may keep plain Arabic letters, no look-alikes
    var norm = Safe.unallowed(v); if (!norm.trim()) return v;
    var low = norm.toLowerCase(), flat = low.split('').map(function (ch) { return LOOK[ch] || ch; }).join('').replace(/[^a-z؀-ۿ]/g, '');
    var flatU = low.split('').map(function (ch) { return ch === 'v' ? 'v' : (LOOK[ch] || ch); }).join('').replace(/[^a-z]/g, '');
    var priv = /\d{3,}/.test(low.replace(/\s/g, '')) || /@|www|http|:\/\/|\.(com|net|org|ae|ly|io|me|co|gg|tv|app|xyz)\b|\b(insta|snap|tiktok|telegram|whatsapp|discord)\b/i.test(low);
    var rude = EXTRA.some(function (w) { return flat.indexOf(w) >= 0 || flatU.indexOf(w) >= 0; }) || ARABIC.some(function (w) { return low.replace(/[\sـ]/g, '').indexOf(w) >= 0; }) ||
      WHOLE.some(function (w) { return flat === w || low.split('').map(function (ch) { return LOOK[ch] || ch; }).join('').split(/[^a-z]+/).indexOf(w) >= 0; });
    return priv || rude || Safe.rude(norm) || Safe.rude(norm.replace(/I/g, 'l')) || Safe.joined(v) ? fallback : v;     // a capital I can stand for l (KiII)
  };
  if (OD.Kids) {
    var clean0 = OD.Kids.cleanName;
    OD.Kids.cleanName = function (text, fallback) {
      var r = clean0.call(this, text, fallback), typed = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 16);
      var k = r === fallback ? r : Safe.kindName(r, fallback);
      if (k !== r && OD.UI && OD.UI.toast) OD.UI.toast('plain', { t: 'Please pick a kind name in English letters (A to Z).' }, 'warn');
      if (k === fallback && typed && typed !== fallback) Safe.refused = true;      // v5.0.3 review 3: the rename windows keep the old name
      return k;
    };
    /* the grown-ups check: 5 answers in mixed order, a wait after 2 wrong ones */
    Safe.GATE_WAIT = 30000;
    /* v5.0.3: the right answer is equally likely to be any of the 5 (it was in the middle half the time), shown smallest
       first; the wait after 2 wrong answers is kept on the device, so reloading the page does not clear it */
    function mix(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    var PRODS = [36, 42, 48, 49, 54, 56, 63, 64, 72, 81];          // every a × b with a and b from 6 to 9
    Safe.gateOptions = function (ok) {
      return [ok].concat(mix(PRODS.filter(function (n) { return n !== ok; })).slice(0, 4)).sort(function (x, y) { return x - y; });
    };
    var GK = 'oasisDays.gate';
    function gateGet() { try { var g = JSON.parse(localStorage.getItem(GK) || '{}'); return { wrong: Math.max(0, Math.min(1, Math.floor(+g.wrong) || 0)), until: Math.min(+g.until || 0, Date.now() + Safe.GATE_WAIT) }; } catch (e) { return { wrong: 0, until: 0 }; } }
    function gateSet() { try { localStorage.setItem(GK, JSON.stringify({ wrong: Safe.gateWrong, until: Safe.gateUntil })); } catch (e) {} }
    var g0 = gateGet(); Safe.gateWrong = g0.wrong; Safe.gateUntil = g0.until;
    /* v5.0.3 review 2: only one check at a time (mashing Enter opened many), the wait counts on answers too, the keyboard
       stays inside the check (Cancel has focus, Tab goes round, Esc closes) and the game does not move under it */
    window.addEventListener('keydown', function (e) {
      var box = document.getElementById('parent-gate'); if (!box) return;
      var bs = [].slice.call(box.querySelectorAll('button'));
      if (e.key === 'Escape') { e.preventDefault(); box.parentNode.removeChild(box); }
      else if (e.key === 'Tab') { e.preventDefault(); var i = bs.indexOf(document.activeElement); bs[(i + (e.shiftKey ? bs.length - 1 : 1) + bs.length) % bs.length].focus(); }
      else if ((e.key === 'Enter' || e.key === ' ') && bs.indexOf(document.activeElement) >= 0) { e.preventDefault(); if (!e.repeat) document.activeElement.click(); }   // review 3: the menu behind took Enter
      else e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
    OD.Kids.gate = function (why, then) {
      if (!OD.Kids.on()) return then();
      if (document.getElementById('parent-gate')) return;
      if (Date.now() < Safe.gateUntil) { if (OD.UI) OD.UI.toast('plain', { t: 'Please wait a little, then ask a grown-up.' }, 'warn'); return; }
      var a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4), ok = a * b, opts = Safe.gateOptions(ok);
      var box = document.createElement('div'); box.id = 'parent-gate';
      box.innerHTML = '<div class="pg-box" role="dialog" aria-label="For grown-ups"><b>For grown-ups</b><p>' + OD.esc(why) + '</p><p class="pg-q">What is ' + a + ' × ' + b + '?</p>' +
        '<div class="pg-row">' + opts.map(function (n) { return '<button type="button" class="btn" data-pg="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
        '<button type="button" class="btn pg-cancel" data-pg="x">Cancel</button></div>';
      document.body.appendChild(box);
      if (OD.Input && OD.Input.clear) OD.Input.clear();
      var cancel = box.querySelector('.pg-cancel'); if (cancel) cancel.focus();
      box.addEventListener('click', function (e) {
        var v = e.target.getAttribute && e.target.getAttribute('data-pg'); if (!v) return;
        box.parentNode.removeChild(box);
        if (v !== 'x' && Date.now() < Safe.gateUntil) { if (OD.UI) OD.UI.toast('plain', { t: 'Please wait a little, then ask a grown-up.' }, 'warn'); return; }
        if (v === String(ok)) { Safe.gateWrong = 0; gateSet(); then(); }
        else if (v !== 'x') {
          if (++Safe.gateWrong >= 2) { Safe.gateWrong = 0; Safe.gateUntil = Date.now() + Safe.GATE_WAIT; }
          gateSet();
          if (OD.UI) OD.UI.toast('plain', { t: 'Ask a grown-up to help with this one.' }, 'warn');
        }
      });
    };
  }

  /* ---------- reading a save: clean in, clamp out; a save never switches Little Farmers off ---------- */
  var from0 = OD.Game.fromSaveData;
  OD.Game.fromSaveData = function (d) {
    var little = !!(OD.Audio && OD.Audio.settings && OD.Audio.settings.little);
    Safe.otherTab = false; Safe.tabTold = false;
    var s = from0.call(this, Safe.clean(d));
    if (little && OD.Audio && !OD.Audio.settings.little) OD.Audio.set('little', true);
    return Safe.clamp(s);
  };
  /* v5.0.3: the title screen and the farm list show names through the same filter */
  var info0 = OD.Save.info;
  OD.Save.info = function (n) {
    var r = info0.apply(this, arguments);
    if (r && !r.broken) { r.farmer = Safe.kindName(r.farmer, OD.CONFIG.farmerName, true); if (r.camel) r.camel = Safe.kindName(r.camel, OD.CONFIG.camelName, true); }
    return r;
  };
  /* v5.0.3: the same farm open in two tabs: once the other tab saves it, this one stops saving (it would write the older farm back) */
  Safe.otherTab = false;
  var start0 = OD.Game.start;
  OD.Game.start = function () { Safe.otherTab = false; Safe.tabTold = false; return start0.apply(this, arguments); };   // a new or loaded farm saves again
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && Safe.otherTab) { Safe.tabTold = false; tellTab(); } });
  function tellTab() { if (!Safe.tabTold && OD.UI && OD.UI.toast && document.visibilityState !== 'hidden') { Safe.tabTold = true; OD.UI.toast('plain', { t: 'This farm was saved in another tab, so this tab stopped saving. Go to the title screen and press Continue to play the newest farm.' }, 'warn'); } }
  window.addEventListener('storage', function (e) { var g = OD.Game; if (g && g.state && g.slot && e.key === OD.Save.key(g.slot)) Safe.otherTab = true; });
  var write0 = OD.Save.write;
  OD.Save.write = function () {
    if (!Safe.otherTab) return write0.apply(this, arguments);
    tellTab();
    return false;
  };
  /* ---------- import: small files only, cleaned, and a dry run before any slot is written ---------- */
  var parse0 = OD.Save.parseImport;
  OD.Save.parseImport = function (text) {
    if (typeof text === 'string' && text.length > Safe.MAX_IMPORT) return { error: 'importTooBig' };
    var tab = Safe.otherTab;                                   // v5.0.3 review 2: the check of a file is not a load
    try { return parse1.apply(this, arguments); } finally { Safe.otherTab = tab; }
  };
  function parse1(text) {
    var r = parse0.apply(this, arguments);
    if (!r || r.error) return r;
    try {
      var c = Safe.clean(r.data), keepAudio = JSON.parse(JSON.stringify(OD.Audio.settings));
      var st = OD.Game.fromSaveData(JSON.parse(JSON.stringify(c)));
      OD.Audio.setAll(keepAudio);
      var A = st && own(OD.Areas, st.area) ? OD.Areas[st.area] : null;
      if (!A || typeof A.get !== 'function' || !own(OD.WEATHER, st.weather) || !own(OD.WEATHER, st.forecast)) return { error: 'importBroken' };
      A.get(0, 0);
      c.coins = st.coins; c.day = st.day;                        // the stored file carries the clamped basics too
      return { data: c };
    } catch (e) { return { error: 'importBroken' }; }
  }

  /* ---------- shop and day guards ---------- */
  function amount(n) { n = Math.floor(+n); return isFinite(n) && n >= 1 && n <= 9999 ? n : 0; }
  ['buySeed', 'buyFood'].forEach(function (f) { var g0 = OD.Game[f]; if (g0) OD.Game[f] = function (id, n) { n = amount(n); if (!n || !own(f === 'buySeed' ? OD.CROPS : OD.FOODS, id)) return false; return g0.call(this, id, n); }; });
  ['buyFeed'].forEach(function (f) { var g0 = OD.Game[f]; if (g0) OD.Game[f] = function (n) { n = amount(n); if (!n) return false; return g0.call(this, n); }; });
  var take0 = OD.Inv.take;
  OD.Inv.take = function (o, crop, n) { n = Math.floor(+n); if (!isFinite(n) || n <= 0 || !o) return 0; return take0.call(this, o, crop, n); };
  var end0 = OD.Game.endDay;
  OD.Game.endDay = function () { if (OD.UI && OD.UI.fading) return false; return end0.apply(this, arguments); };
})(window.OD);
