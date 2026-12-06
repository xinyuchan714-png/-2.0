(function(){
var P={},ERR={login_required:"請先登入",rate_limited:"操作太頻繁，請稍後再試",bad_item:"含有無法訂購的餅品",bad_box_size:"禮盒格數不正確",bad_contact:"請填寫正確的姓名與電話（8–20 碼數字）",bad_address:"請填寫完整的收件地址",name_required:"請填寫姓名",not_found:"找不到這份資料"};
function msg(e){return ERR[e&&e.message]||"發生錯誤，請稍後再試"}
function money(n){return "NT$ "+Number(n).toLocaleString()}
function fmt(t){var d=new Date(t);return isNaN(d)?"":d.toLocaleString("zh-TW",{hour12:false,dateStyle:"short",timeStyle:"short"})}
function one(x){return Array.isArray(x)?x[0]:x}
function needLogin(cb){sb.auth.getSession().then(function(r){if(!r.data.session){location.href="login.html?next="+encodeURIComponent(location.pathname.split("/").pop());return}cb(r.data.session)})}

P.stores=function(){
 var S=[["新光三越 南西店","中山區・百貨商圈","綠豆椪（桂花）","https://maps.app.goo.gl/T9kWQsowd4mpHodX6"],["麗晶精品店","中山區・飯店精品商場","養生龍眼","https://maps.app.goo.gl/zti7XFzJogsj4KCz9"],["遠東 SOGO 台北忠孝店","大安區・百貨商圈","鳳梨酥（海鹽焦糖）","https://maps.app.goo.gl/tM2de3d1YBjx2xFK7"],["新光三越 信義 A8 店","信義區・百貨商圈","抹茶咖啡","https://maps.app.goo.gl/EtTMPSDUAn7REmtY7"]],box=$("shops");
 S.forEach(function(s){var c=el("article","card");c.appendChild(el("h2","",s[0]));c.appendChild(el("p","muted",s[1]));c.appendChild(el("em","tag","限定："+s[2]));
  var a=el("a","","在 Google 地圖開啟");a.href=s[3];a.target="_blank";a.rel="noopener noreferrer";var p=el("p");p.appendChild(a);c.appendChild(p);box.appendChild(c)})};

P.login=function(){
 var reg=false,next=new URLSearchParams(location.search).get("next");next=["shop.html","account.html"].indexOf(next)>=0?next:"account.html";
 function mode(r){reg=r;$("tl").setAttribute("aria-pressed",String(!r));$("tr").setAttribute("aria-pressed",String(r));$("regf").hidden=!r;$("go").textContent=r?"註冊並登入":"登入";$("m").textContent=""}
 $("tl").onclick=function(){mode(false)};$("tr").onclick=function(){mode(true)};mode(false);
 $("lf").onsubmit=function(e){e.preventDefault();var em=$("em").value.trim(),pw=$("pw").value,m=$("m");
  if(pw.length<10){m.textContent="密碼至少 10 個字元";return}
  $("go").disabled=true;m.textContent="處理中…";
  var q=reg?sb.auth.signUp({email:em,password:pw,options:{data:{name:$("nm").value.trim().slice(0,30),phone:$("ph").value.trim().slice(0,20)}}}):sb.auth.signInWithPassword({email:em,password:pw});
  q.then(function(r){$("go").disabled=false;
   if(r.error){m.textContent=reg?"註冊失敗，請確認 Email 與密碼":"Email 或密碼不正確";return}
   if(!r.data.session){m.textContent="已寄出驗證信，請到信箱點擊連結後再登入";return}
   location.href=next})}};

P.account=function(){needLogin(function(s){
 var box=$("obox");box.appendChild(el("p","muted","讀取中…"));
 var lo=$("out");lo.hidden=false;lo.onclick=function(){sb.auth.signOut().then(function(){location.href="index.html"})};
 sb.from("orders").select("order_no,status,total,items,recipient_name,address,created_at,shipments(status,carrier,tracking_no),gifts(code)").order("created_at",{ascending:false}).limit(50).then(function(r){
  box.replaceChildren();if(r.error){box.appendChild(el("p","msg","無法讀取訂單"));return}
  if(!r.data.length){var p=el("p","","還沒有訂單，");var a=el("a","","去組一盒屬於您的禮盒");a.href="shop.html";p.appendChild(a);box.appendChild(p);return}
  r.data.forEach(function(o){var c=el("article","card ocard"),sh=one(o.shipments),g=one(o.gifts);
   c.appendChild(el("h2","","訂單 "+o.order_no));c.appendChild(el("em","tag",o.status));
   var d=el("dl"),rows=[["下單時間",fmt(o.created_at)],["內容",o.items.join("、")],["金額",money(o.total)],["收件人",o.recipient_name],["地址",o.address]];
   if(sh)rows.push(["物流",sh.status+(sh.carrier?"｜"+sh.carrier:"")+(sh.tracking_no?"｜單號 "+sh.tracking_no:"")]);
   rows.forEach(function(x){d.appendChild(el("dt","",x[0]));d.appendChild(el("dd","",x[1]))});c.appendChild(d);
   if(g){var a=el("a","","開啟祝福頁");a.href="gift.html?c="+encodeURIComponent(g.code);c.appendChild(a)}
   box.appendChild(c)})})})};

P.shop=function(){needLogin(function(){
 var prods=[],cur=0,size=6,cells=[];
 function say(t){$("toast").textContent=t}
 function sizes(){var b=$("sizes");b.replaceChildren();[4,6,9].forEach(function(s){var x=el("button","",s+" 格");x.type="button";x.setAttribute("aria-pressed",String(s===size));x.onclick=function(){size=s;cells=cells.slice(0,s);sizes();draw()};b.appendChild(x)})}
 function pal(){var b=$("pal");b.replaceChildren();prods.forEach(function(p,i){var x=el("button","pal");x.type="button";x.setAttribute("aria-pressed",String(i===cur));
  x.appendChild(el("span","pastry "+(/^p-[a-z]+$/.test(p.color)?p.color:"")));x.appendChild(el("div","",p.name));x.appendChild(el("small","muted",money(p.price)));x.onclick=function(){cur=i;pal()};b.appendChild(x)})}
 function draw(){var g=$("grid"),t=0,n=0;g.replaceChildren();g.style.gridTemplateColumns="repeat("+(size===4?2:3)+",1fr)";
  for(var i=0;i<size;i++)(function(i){var v=cells[i],b=el("button","cell"+(v!=null?" on":""),v==null?"＋":"");b.type="button";b.setAttribute("aria-label","第 "+(i+1)+" 格");
   if(v!=null){b.textContent="";b.appendChild(el("span","pastry "+(/^p-[a-z]+$/.test(prods[v].color)?prods[v].color:"")));t+=prods[v].price;n++}
   b.onclick=function(){cells[i]=cells[i]!=null?null:cur;draw()};g.appendChild(b)})(i);
  $("sum").textContent=n+" ／ "+size+" 格";$("price").textContent=money(t)}
 sb.from("products").select("name,price,color").eq("active",true).order("id").then(function(r){prods=r.data||[];sizes();pal();draw()});
 $("rand").onclick=function(){cells=[];for(var i=0;i<size;i++)cells[i]=Math.floor(Math.random()*prods.length);draw()};
 $("of").onsubmit=function(e){e.preventDefault();var items=[];
  for(var i=0;i<size;i++){if(cells[i]==null){say("還有空格，請先排滿再送出");return}items.push(prods[cells[i]].name)}
  var f=new FormData(e.target),b=$("send");b.disabled=true;say("送出中…");
  sb.rpc("create_order",{p_items:items,p_customer_name:f.get("cn"),p_phone:f.get("cp"),p_email:"",p_recipient_name:f.get("rn"),p_recipient_phone:"",p_address:f.get("ad"),p_sender_name:f.get("from"),p_message:f.get("msg"),p_glyph:f.get("glyph")})
  .then(function(r){b.disabled=false;if(r.error){say(msg(r.error));return}
   say("訂單已送出！編號 "+r.data.order_no+"，金額 "+money(r.data.total));
   if(r.data.gift_code){var q=$("qr");q.replaceChildren();q.appendChild(el("p","muted","收禮者掃描這個 QR Code 就能看到祝福"));var h=el("div");q.appendChild(h);
    try{new QRCode(h,{text:location.origin+"/gift.html?c="+r.data.gift_code,width:140,height:140})}catch(x){}}})}})};

P.gift=function(){
 var c=new URLSearchParams(location.search).get("c")||"",box=$("gbox");
 sb.rpc("get_gift",{p_code:c}).then(function(r){
  if(r.error||!r.data){box.textContent="找不到這份祝福。";return}
  $("gl").textContent=r.data.glyph;$("gt").textContent="來自 "+r.data.sender+" 的祝福";$("gm").textContent=r.data.message;$("rf").hidden=false});
 $("rf").onsubmit=function(e){e.preventDefault();var f=new FormData(e.target);
  sb.rpc("reply_gift",{p_code:c,p_name:f.get("n"),p_message:f.get("t"),p_return:!!f.get("r")}).then(function(r){$("ok").textContent=r.error?msg(r.error):"已送出，謝謝您！"})}};

var f=P[document.body.dataset.p];if(f)f();
})();
