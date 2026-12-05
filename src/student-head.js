// student.html runs this first, in <head>: for a packed class link it starts fetching the link's unit files (bf) right away, while
// the rest of the page is still downloading (on slow Wi-Fi each request waits a long time for its first byte). student.js uses them.
// Wi-Fi that stalls never ends a request by itself: give up after 30 s (reading the file included), so the page can say so and offer Try again
window.__pgGet = function(url, ms){
  var ac = window.AbortController ? new AbortController() : null, t = ac && setTimeout(function(){ ac.abort(); }, ms || 30000), done = function(){ clearTimeout(t); };
  return fetch(url, ac ? {signal:ac.signal} : {}).then(function(r){ var j = r.json.bind(r); r.json = function(){ return j().then(function(v){ done(); return v; }, function(e){ done(); throw e; }); }; if (!r.ok) done(); return r; }, function(e){ done(); throw e; });
};
window.__pgPre = (function(){
  try {
    var m = /^#class=([\w-]+)/.exec(location.hash); if (!m || !window.DecompressionStream) return null;
    var b = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).json().then(function(d){
      var o = {}; (Array.isArray(d.bf) ? d.bf : []).forEach(function(f){ f = String(f); o[f] = window.__pgGet('bank/' + encodeURIComponent(f) + '.json?v=__PG_BUILD__').then(function(r){ return r.ok ? r.json() : null; }).catch(function(e){ return e && e.name === 'AbortError' ? 'net' : null; }); });
      return o; }).catch(function(){ return null; });
  } catch (e){ return null; }
})();
