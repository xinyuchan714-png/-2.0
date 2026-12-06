(function(){
var $=function(i){return document.getElementById(i)},role=null,cur="",tm;
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
var sb=supabase.createClient(CFG.url,CFG.key,{auth:{storage:window.sessionStorage}}); // 關閉分頁即登出
var OST=["待付款","已付款","製作中","已出貨","已完成","已取消"],SST=["待出貨","已取貨","運送中","配送中","已送達","異常"];
function toast(t){$("msg").textContent=t;setTimeout(function(){$("msg").textContent=""},2500)}
function fmt(t){var d=new Date(t);return isNaN(d)?"":d.toLocaleString("zh-TW",{hour12:false,dateStyle:"short",timeStyle:"short"})}
function sel(list,v){var s=el("select");list.forEach(function(x){var o=el("option","",x);o.value=x;if(x===v)o.selected=true;s.appendChild(o)});return s}
function table(h,rows){var w=el("div","tw"),t=el("table"),r=el("tr");h.forEach(function(x){r.appendChild(el("th","",x))});t.appendChild(r);
 rows.forEach(function(cs){var tr=el("tr");cs.forEach(function(c){var td=el("td");td.appendChild(typeof c==="string"?document.createTextNode(c):c);tr.appendChild(td)});t.appendChild(tr)});w.appendChild(t);return w}
function show(on){$("lf").hidden=on;$("app").hidden=!on;$("out").hidden=!on}
function idle(){clearTimeout(tm);tm=setTimeout(function(){sb.auth.signOut().then(function(){location.reload()})},15*60*1000)} // 閒置 15 分鐘自動登出
["click","keydown"].forEach(function(e){document.addEventListener(e,function(){if(role)idle()})});

var V={
 orders:function(){return sb.from("orders").select("id,order_no,created_at,customer_name,phone,email,recipient_name,address,items,total,status,shipments(status)").order("id",{ascending:false}).limit(200).then(function(r){
  if(r.error)return el("p","msg","無法讀取");
  return table(["訂單","時間","訂購人","收件人","內容","金額","訂單狀態","物流"],r.data.map(function(o){var s=sel(OST,o.status),sh=o.shipments&&(Array.isArray(o.shipments)?o.shipments[0]:o.shipments);
   s.onchange=function(){sb.rpc("staff_set_order_status",{p_id:o.id,p_status:s.value}).then(function(x){toast(x.error?"更新失敗":"訂單狀態已更新")})};
   return[o.order_no,fmt(o.created_at),o.customer_name+" "+o.phone+" "+o.email,o.recipient_name+"｜"+o.address,o.items.join("、"),"NT$ "+o.total,s,sh?sh.status:""]}))})},
 ship:function(){return sb.rpc("staff_shipments").then(function(r){
  if(r.error)return el("p","msg","無法讀取");
  return table(["訂單","收件資訊","內容","物流狀態","物流商","單號","備註",""],r.data.map(function(s){
   var st=sel(SST,s.status),ca=el("input"),tn=el("input"),nt=el("input"),b=el("button","btn","儲存");ca.value=s.carrier;tn.value=s.tracking_no;ca.maxLength=30;tn.maxLength=40;nt.maxLength=80;b.type="button";
   b.onclick=function(){sb.rpc("staff_update_shipment",{p_id:s.id,p_status:st.value,p_carrier:ca.value,p_tracking:tn.value,p_note:nt.value}).then(function(x){toast(x.error?"儲存失敗":"物流資料已儲存")})};
   return[s.order_no,s.recipient_name+" "+s.recipient_phone+"｜"+s.address,s.items.join("、"),st,ca,tn,nt,b]}))})}
};
function go(k){cur=k;Array.prototype.forEach.call($("tabs").children,function(b){b.setAttribute("aria-selected",String(b.dataset.k===k))});
 $("view").replaceChildren(el("p","muted","讀取中…"));V[k]().then(function(n){$("view").replaceChildren(n)})}
function enter(){sb.rpc("my_role").then(function(r){
 if(!r.data){sb.auth.signOut();$("le").textContent="這個帳號沒有後台權限";show(false);return}
 role=r.data;show(true);$("who").textContent={logistics:"物流人員",staff:"內部員工",manager:"主管"}[role];idle();
 var tabs=role==="logistics"?[["ship","物流出貨"]]:[["orders","訂單管理"],["ship","物流出貨"]];
 $("tabs").replaceChildren();tabs.forEach(function(t){var b=el("button","",t[1]);b.type="button";b.dataset.k=t[0];b.onclick=function(){go(t[0])};$("tabs").appendChild(b)});go(tabs[0][0])})}
$("lf").onsubmit=function(e){e.preventDefault();$("le").textContent="";
 sb.auth.signInWithPassword({email:$("em").value.trim(),password:$("pw").value}).then(function(r){$("pw").value="";if(r.error){$("le").textContent="帳號或密碼不正確";return}enter()})};
$("out").onclick=function(){sb.auth.signOut().then(function(){location.reload()})};
sb.auth.getSession().then(function(r){if(r.data.session)enter();else show(false)});
})();
