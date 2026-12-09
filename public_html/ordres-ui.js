/* GEGISS — Ordres de suppression (superadmin). Bouton flottant visible uniquement pour le superadmin. N'altère aucune page existante. */
(function(){
  var MODS=['membres','finances','tresorerie','bapteme','donnees','*'];
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function isSuper(){try{return !!(typeof S!=='undefined'&&S.user&&S.user.super)}catch(e){return false}}
  function api(a,b){return GS.srvApi('ordres',a,b)}
  var btn=null;
  function ensure(){
    if(isSuper()){ if(!btn){btn=document.createElement('button');btn.id='ordBtn';btn.type='button';btn.textContent='🛡️ Ordres';btn.setAttribute('aria-label','Ordres de suppression');
      btn.style.cssText='position:fixed;left:12px;bottom:12px;z-index:9998;padding:8px 12px;border-radius:999px;border:1px solid #888;background:#16252f;color:#fff;font:600 13px system-ui;cursor:pointer;opacity:.92';
      btn.onclick=open;document.body.appendChild(btn)} }
    else if(btn){btn.remove();btn=null}
  }
  async function open(){
    var d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:12px';
    d.innerHTML='<div style="background:#fff;color:#16252f;max-width:720px;width:100%;max-height:92vh;overflow:auto;border-radius:12px;padding:16px;font:14px system-ui"><h3 style="margin:0 0 8px">🛡️ Ordres de suppression</h3><p style="margin:0 0 10px;color:#555">Un administrateur ne peut supprimer un membre ou une opération que sur votre ordre (durée et nombre d’usages limités).</p><div id="ordForm"></div><div id="ordList" style="margin-top:12px">Chargement…</div><p style="text-align:right"><button type="button" id="ordX">Fermer</button></p></div>';
    document.body.appendChild(d);d.querySelector('#ordX').onclick=function(){d.remove()};
    async function load(){
      var j;try{j=await api('list')}catch(e){d.querySelector('#ordList').textContent=e.message;return}
      var adm=(j.admins||[]).map(function(a){return '<option value="'+esc(a.id)+'">'+esc(a.full_name||a.login)+' ('+esc(a.login)+')</option>'}).join('');
      d.querySelector('#ordForm').innerHTML='<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center"><select id="oU">'+adm+'</select><select id="oM">'+MODS.map(function(m){return '<option>'+m+'</option>'}).join('')+'</select><label>usages <input id="oN" type="number" min="1" max="50" value="1" style="width:56px"></label><label>heures <input id="oH" type="number" min="1" max="720" value="24" style="width:64px"></label><input id="oT" placeholder="motif" maxlength="200" style="flex:1;min-width:120px"><button type="button" id="oG">Émettre</button></div><div id="oE" style="color:#b00020;margin-top:4px"></div>';
      d.querySelector('#oG').onclick=async function(){try{await api('issue',{user_id:+d.querySelector('#oU').value,module:d.querySelector('#oM').value,uses:+d.querySelector('#oN').value,hours:+d.querySelector('#oH').value,note:d.querySelector('#oT').value});load()}catch(e){d.querySelector('#oE').textContent=e.message}};
      var rows=(j.ordres||[]).map(function(o){var st=o.revoked_at?'révoqué':(o.uses_left<1?'épuisé':'actif');
        return '<tr><td>'+esc(o.full_name||o.login||o.to_user_id)+'<td>'+esc(o.module)+'<td>'+esc(o.uses_left)+'<td>'+esc(String(o.expires_at).slice(0,16))+'<td>'+st+'<td>'+(st==='actif'?'<button type="button" data-r="'+esc(o.id)+'">Révoquer</button>':'')}).join('');
      d.querySelector('#ordList').innerHTML='<table style="width:100%;border-collapse:collapse"><tr><th align=left>Admin<th align=left>Module<th>Reste<th align=left>Expire (UTC)<th>État<th></tr>'+(rows||'<tr><td colspan=6>Aucun ordre récent.</td></tr>')+'</table>';
      d.querySelectorAll('[data-r]').forEach(function(b){b.onclick=async function(){try{await api('revoke',{id:+b.getAttribute('data-r')});load()}catch(e){alert(e.message)}}});
    }
    load();
  }
  setInterval(ensure,2000);
})();
