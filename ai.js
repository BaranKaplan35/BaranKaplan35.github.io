/* Sitenin yapay zekâ bağlantısı: Gemini, Cloudflare'deki ara sunucu üzerinden.
   Claude içinde açıldığında Claude'un kendi bağlantısı kullanılır, bu dosya devreye girmez. */
(function(){
  if (window.claude && window.claude.use) return;
  var EP = 'https://baran-ai.barankaplan1233.workers.dev';
  function err(code){ var e = new Error(code); e.code = code; return e; }
  async function post(body){
    var r;
    try { r = await fetch(EP, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(body) }); }
    catch (e) { throw err('network'); }
    if (r.status === 429) throw err('rate_limited');
    if (r.status === 503) throw err('not_granted');
    if (!r.ok) throw err('upstream');
    return r;
  }
  var sample = async function(input, opts){
    opts = opts || {};
    var r = await post({ input: String(input), stream: true });
    var rd = r.body.getReader(), dec = new TextDecoder(), text = '';
    for (;;) {
      var x = await rd.read(); if (x.done) break;
      text += dec.decode(x.value, { stream: true });
      if (opts.onText) { try { opts.onText({ text: text }); } catch (e) {} }
    }
    if (!text.trim()) throw err('empty');
    return { text: text };
  };
  sample.json = async function(input){
    var r = await post({ input: String(input), json: true });
    var t = (await r.json()).text || '';
    t = t.replace(/^```(?:json)?\s*|\s*```$/g, '');
    try { return JSON.parse(t); } catch (e) { var m = t.match(/\{[\s\S]*\}/); if (m) return JSON.parse(m[0]); throw err('bad_json'); }
  };
  window.claude = { use: async function(name){ return name === 'sample' ? sample : null; } };
})();
