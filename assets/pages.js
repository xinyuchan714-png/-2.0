(function(){
var P={},ERR={login_required:"請先登入",rate_limited:"操作太頻繁，請稍後再試",bad_item:"含有無法訂購的餅品",bad_box_size:"禮盒格數不正確",bad_contact:"請填寫正確的姓名與電話（8–20 碼數字）",bad_address:"請填寫完整的收件地址",name_required:"請填寫姓名",not_found:"找不到這份資料"};
function msg(e){return ERR[e&&e.message]||"發生錯誤，請稍後再試"}
function money(n){return "NT$ "+Number(n).toLocaleString()}
function fmt(t){var d=new Date(t);return isNaN(d)?"":d.toLocaleString("zh-TW",{hour12:false,dateStyle:"short",timeStyle:"short"})}
function one(x){return Array.isArray(x)?x[0]:x}
function needLogin(cb){sb.auth.getSession().then(function(r){if(!r.data.session){location.href="login.html?next="+encodeURIComponent(location.pathname.split("/").pop());return}cb(r.data.session)})}

P.stores=function(){
 var S=[["新光三越 南西店", "中山區・百貨商圈", "綠豆椪（桂花）", "https://www.google.com/maps/embed?pb=!1m16!1m11!1m3!1d3!2d121.52110409963852!3d25.05230406439567!2m2!1f0!2f90!3m2!1i1024!2i768!4f75!3m3!1m2!1s0x3442a96eb4ff1907%3A0xa15ad1f59d5f1f20!2z6IiK5oyv5Y2X6aSF5bqXLeaWsOWFieS4iei2iuWNl-ilv-W6lw!4v1795954834865", "https://maps.app.goo.gl/T9kWQsowd4mpHodX6"], ["麗晶精品店", "中山區・飯店精品商場", "養生龍眼", "https://www.google.com/maps/embed?pb=!1m16!1m11!1m3!1d3!2d121.52424000032416!3d25.05418736957188!2m2!1f0!2f90!3m2!1i1024!2i768!4f75!3m3!1m2!1s0x3442a9688b221aef%3A0xd68bfe0c5f1f7978!2z6IiK5oyv5Y2X6aSF5bqXIOm6l-aZtueyvuWTgeW6lw!4v1795954854756", "https://maps.app.goo.gl/zti7XFzJogsj4KCz9"], ["遠東 SOGO 台北忠孝店", "大安區・百貨商圈", "鳳梨酥（海鹽焦糖）", "https://www.google.com/maps/embed?pb=!1m16!1m11!1m3!1d3!2d121.54490205659356!3d25.041968902312842!2m2!1f0!2f90!3m2!1i1024!2i768!4f77.63027413665371!3m3!1m2!1s0x3442abda7a2ea811%3A0xa1df43cf215deb06!2z6IiK5oyv5Y2XIOmBoOadsVNPR0_lj7DljJflv6DlrZ3lupc!4v1795954870123", "https://maps.app.goo.gl/tM2de3d1YBjx2xFK7"], ["新光三越 信義 A8 店", "信義區・百貨商圈", "抹茶咖啡", "https://www.google.com/maps/embed?pb=!1m16!1m11!1m3!1d3!2d121.56674021849571!3d25.038426709910684!2m2!1f0!2f90!3m2!1i1024!2i768!4f75!3m3!1m2!1s0x3442abbbc8456491%3A0x76278787e4bfc51f!2z6IiK5oyv5Y2X6aSF5bqXIOaWsOWFieS4iei2iuS_oee-qUE45bqX!4v1795954886234", "https://maps.app.goo.gl/EtTMPSDUAn7REmtY7"]],ff="全部",ss=0;
function draw(){var fc=$("fchips"),l=$("shops"),f=$("gmap");fc.replaceChildren();
  ["全部"].concat(S.map(function(s){return s[2]})).forEach(function(x){var b=el("button","",x);b.type="button";b.setAttribute("aria-pressed",String(x===ff));b.onclick=function(){ff=x;var i=S.findIndex(function(s){return x==="全部"||s[2]===x});if(i>=0)ss=i;draw()};fc.appendChild(b)});
  l.replaceChildren();S.forEach(function(s,i){if(ff!=="全部"&&s[2]!==ff)return;var li=el("li"),b=el("button","shopbtn");b.type="button";b.setAttribute("aria-pressed",String(i===ss));
   b.appendChild(el("b","",s[0]));b.appendChild(el("span","muted",s[1]));b.appendChild(el("em","tag","限定："+s[2]));b.onclick=function(){ss=i;draw()};li.appendChild(b);
   var a=el("a","","在 Google 地圖開啟");a.href=s[4];a.target="_blank";a.rel="noopener noreferrer";li.appendChild(a);l.appendChild(li)});
  var c=S[ss];if(f.dataset.k!==c[3]){f.dataset.k=c[3];f.src=c[3]}$("mapcap").textContent="目前顯示："+c[0]+"｜限定口味："+c[2]}
 draw()};

P.login=function(){
 var reg=false,next=new URLSearchParams(location.search).get("next");next=["index.html","account.html"].indexOf(next)>=0?next:"account.html";
 function mode(r){reg=r;$("tl").setAttribute("aria-pressed",String(!r));$("tr").setAttribute("aria-pressed",String(r));$("regf").hidden=!r;$("go").textContent=r?"註冊並登入":"登入";$("m").textContent=""}
 $("tl").onclick=function(){mode(false)};$("tr").onclick=function(){mode(true)};mode(false);
 $("lf").onsubmit=function(e){e.preventDefault();var em=$("em").value.trim(),pw=$("pw").value,m=$("m");
  if(pw.length<10){m.textContent="密碼至少 10 個字元";return}
  $("go").disabled=true;m.textContent="處理中…";
  var q=reg?sb.auth.signUp({email:em,password:pw,options:{data:{name:$("nm").value.trim().slice(0,30),phone:$("ph").value.trim().slice(0,20)}}}):sb.auth.signInWithPassword({email:em,password:pw});
  q.then(function(r){$("go").disabled=false;
   if(r.error){m.textContent=reg?"註冊失敗，請確認 Email 與密碼":"Email 或密碼不正確";return}
   if(!r.data.session){m.textContent="已寄出驗證信，請到信箱點擊連結後再登入";return}
   location.href=next+(next==="index.html"?"#send":"")})}};

P.account=function(){needLogin(function(s){
 var box=$("obox");box.appendChild(el("p","muted","讀取中…"));
 var lo=$("out");lo.hidden=false;lo.onclick=function(){sb.auth.signOut().then(function(){location.href="index.html"})};
 sb.from("orders").select("order_no,status,total,items,recipient_name,address,created_at,shipments(status,carrier,tracking_no),gifts(code)").order("created_at",{ascending:false}).limit(50).then(function(r){
  box.replaceChildren();if(r.error){box.appendChild(el("p","msg","無法讀取訂單"));return}
  if(!r.data.length){var p=el("p","","還沒有訂單，");var a=el("a","","去組一盒屬於您的禮盒");a.href="index.html#box";p.appendChild(a);box.appendChild(p);return}
  r.data.forEach(function(o){var c=el("article","card ocard"),sh=one(o.shipments),g=one(o.gifts);
   c.appendChild(el("h2","","訂單 "+o.order_no));c.appendChild(el("em","tag",o.status));
   var d=el("dl"),rows=[["下單時間",fmt(o.created_at)],["內容",o.items.join("、")],["金額",money(o.total)],["收件人",o.recipient_name],["地址",o.address]];
   if(sh)rows.push(["物流",sh.status+(sh.carrier?"｜"+sh.carrier:"")+(sh.tracking_no?"｜單號 "+sh.tracking_no:"")]);
   rows.forEach(function(x){d.appendChild(el("dt","",x[0]));d.appendChild(el("dd","",x[1]))});c.appendChild(d);
   if(g){var a=el("a","","開啟祝福頁");a.href="gift.html?c="+encodeURIComponent(g.code);c.appendChild(a)}
   box.appendChild(c)})})})};

P.index=function(){
 var prods=[],cur=0,size=6,cells=[],gl="囍",sec="top";
 function say(t){$("toast").textContent=t}
 function cls(p){return /^p-[a-z]+$/.test(p.color)?p.color:""}
 function go(id){$(id).scrollIntoView({behavior:"smooth"})}
 function filled(){var n=0;for(var i=0;i<size;i++)if(cells[i]!=null)n++;return n}
 function total(){var t=0;for(var i=0;i<size;i++)if(cells[i]!=null)t+=prods[cells[i]].price;return t}
 function group(){var c={},o=[];for(var i=0;i<size;i++)if(cells[i]!=null){var n=prods[cells[i]].name;if(!c[n]){c[n]=0;o.push(n)}c[n]++}return o.map(function(n){return n+" × "+c[n]}).join("，")}
 function bar(){var n=filled(),b=$("bnext");$("bsum").textContent=n+" ／ "+size+" 格";$("bprice").textContent=money(total());
  if(n<size){b.textContent="還有 "+(size-n)+" 格要選";b.onclick=function(){go("box")}}
  else if(sec==="send"){b.textContent="送出訂單";b.onclick=function(){$("of").requestSubmit()}}
  else if(sec==="gift"){b.textContent="下一步：填收件資料";b.onclick=function(){go("send")}}
  else{b.textContent="下一步：寫祝福";b.onclick=function(){go("gift")}}}
 document.addEventListener("secchange",function(){sec=window.curSec;bar()});
 function sizes(){var b=$("sizes");b.replaceChildren();[4,6,9].forEach(function(s){var x=el("button","",s+" 格");x.type="button";x.setAttribute("aria-pressed",String(s===size));x.onclick=function(){size=s;cells=cells.slice(0,s);sizes();draw()};b.appendChild(x)})}
 function pal(){var b=$("pal");b.replaceChildren();prods.forEach(function(p,i){var x=el("button","pal");x.type="button";x.setAttribute("aria-pressed",String(i===cur));
  x.appendChild(el("span","pastry "+cls(p)));x.appendChild(el("div","",p.name));x.appendChild(el("small","muted",money(p.price)));x.onclick=function(){cur=i;pal()};b.appendChild(x)})}
 function draw(){var g=$("grid");g.replaceChildren();g.style.gridTemplateColumns="repeat("+(size===4?2:3)+",1fr)";
  for(var i=0;i<size;i++)(function(i){var v=cells[i],b=el("button","cell"+(v!=null?" on":""),v==null?"＋":"");b.type="button";b.setAttribute("aria-label","第 "+(i+1)+" 格"+(v!=null?"："+prods[v].name+"，點擊移除":"：空格，點擊放入"));
   if(v!=null)b.appendChild(el("span","pastry "+cls(prods[v])));b.onclick=function(){cells[i]=cells[i]!=null?null:cur;draw()};g.appendChild(b)})(i);
  $("sum").textContent=filled()?group()+"（"+filled()+"／"+size+" 格）":"尚未放入餅品";$("price").textContent=money(total());
  $("ssum").textContent=filled()?group():"尚未選擇餅品";$("price2").textContent=money(total());bar()}
 function upd(){$("pg").textContent=gl;$("pf").textContent="來自 "+($("from").value||"送禮人")+" 的祝福";$("pm").textContent=$("msg").value;
  Array.prototype.forEach.call($("glyphs").children,function(b){b.setAttribute("aria-pressed",String(b.textContent===gl))})}
 ["囍","福","壽","慶","心"].forEach(function(g){var b=el("button","",g);b.type="button";b.onclick=function(){gl=g;upd()};$("glyphs").appendChild(b)});
 ["from","msg"].forEach(function(i){$(i).addEventListener("input",upd)});upd();
 function saveDraft(){try{sessionStorage.setItem("hy_draft",JSON.stringify({size:size,items:cells.slice(0,size).map(function(v){return v==null?null:prods[v].name}),cn:$("cn").value,cp:$("cp").value,rn:$("rn").value,ad:$("ad").value,from:$("from").value,msg:$("msg").value,gl:gl}))}catch(e){}}
 function restore(){try{var d=JSON.parse(sessionStorage.getItem("hy_draft")||"null");if(!d)return;sessionStorage.removeItem("hy_draft");size=[4,6,9].indexOf(d.size)>=0?d.size:6;
  cells=d.items.map(function(n){var i=prods.findIndex(function(p){return p.name===n});return i<0?null:i});["cn","cp","rn","ad","from","msg"].forEach(function(k){$(k).value=String(d[k]||"")});gl=d.gl||gl;upd();setTimeout(function(){go("send")},300)}catch(e){}}
 sb.from("products").select("name,price,color").eq("active",true).order("id").then(function(r){prods=r.data||[];restore();sizes();pal();draw()});
 $("rand").onclick=function(){cells=[];for(var i=0;i<size;i++)cells[i]=Math.floor(Math.random()*prods.length);draw()};
 $("of").onsubmit=function(e){e.preventDefault();var items=[];
  for(var i=0;i<size;i++){if(cells[i]==null){say("還有空格，請先排滿禮盒");go("box");return}items.push(prods[cells[i]].name)}
  sb.auth.getSession().then(function(r){
   if(!r.data.session){saveDraft();say("請先登入或註冊。登入後會回到這裡，排好的禮盒會保留。");setTimeout(function(){location.href="login.html?next=index.html"},1500);return}
   var b=$("sendbtn");b.disabled=true;say("送出中…");
   sb.rpc("create_order",{p_items:items,p_customer_name:$("cn").value,p_phone:$("cp").value,p_email:"",p_recipient_name:$("rn").value,p_recipient_phone:"",p_address:$("ad").value,p_sender_name:$("from").value,p_message:$("msg").value,p_glyph:gl})
   .then(function(x){b.disabled=false;if(x.error){say(msg(x.error));return}
    say("");$("of").hidden=true;$("done").hidden=false;$("dno").textContent="訂單編號 "+x.data.order_no+"，金額 "+money(x.data.total);$("bar").hidden=true;
    if(x.data.gift_code){var q=$("qr");q.appendChild(el("p","muted","收禮者掃描這個 QR Code 就能看到祝福"));var h=el("div");q.appendChild(h);try{new QRCode(h,{text:location.origin+location.pathname.replace(/[^\/]*$/,"")+"gift.html?c="+x.data.gift_code,width:140,height:140})}catch(z){}}})})}};

P.gift=function(){
 var c=new URLSearchParams(location.search).get("c")||"",box=$("gbox");
 sb.rpc("get_gift",{p_code:c}).then(function(r){
  if(r.error||!r.data){box.textContent="找不到這份祝福。";return}
  $("gl").textContent=r.data.glyph;$("gt").textContent="來自 "+r.data.sender+" 的祝福";$("gm").textContent=r.data.message;$("rf").hidden=false});
 $("rf").onsubmit=function(e){e.preventDefault();var f=new FormData(e.target);
  sb.rpc("reply_gift",{p_code:c,p_name:f.get("n"),p_message:f.get("t"),p_return:!!f.get("r")}).then(function(r){$("ok").textContent=r.error?msg(r.error):"已送出，謝謝您！"})}};

var f=P[document.body.dataset.p];if(f)f();
})();
