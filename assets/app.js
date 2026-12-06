(function(){
window.$=function(i){return document.getElementById(i)};
window.el=function(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
window.sb=supabase.createClient(CFG.url,CFG.key);
var sid;try{sid=localStorage.getItem("hy_s");if(!sid){sid=crypto.randomUUID();localStorage.setItem("hy_s",sid)}}catch(e){sid="anon"}
window.track=function(t,target){sb.rpc("track_event",{p_type:t,p_path:location.pathname.slice(0,120),p_target:target||"",p_session:sid}).then(function(){},function(){})};
var pages=[["index.html","首頁"],["shop.html","自選禮盒"],["stores.html","門市限定"],["account.html","我的訂單"]],h=$("hd");
if(h){var a=el("a","logo","舊振南餅舖");a.href="index.html";h.appendChild(a);var n=el("nav");
 pages.forEach(function(p){var l=el("a","",p[1]);l.href=p[0];if(location.pathname.split("/").pop()===p[0]||(p[0]==="index.html"&&location.pathname.slice(-1)==="/"))l.setAttribute("aria-current","page");n.appendChild(l)});h.appendChild(n)}
track("pageview");
document.addEventListener("click",function(e){var t=e.target.closest("[data-track]");if(t)track("click",t.getAttribute("data-track"))});
})();
