(function(){
window.$=function(i){return document.getElementById(i)};
window.el=function(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
window.sb=supabase.createClient(CFG.url,CFG.key);
var sid;try{sid=localStorage.getItem("hy_s");if(!sid){sid=crypto.randomUUID();localStorage.setItem("hy_s",sid)}}catch(e){sid="anon"}
window.track=function(t,target){sb.rpc("track_event",{p_type:t,p_path:location.pathname.slice(0,120),p_target:target||"",p_session:sid}).then(function(){},function(){})};
var links=[["index.html#box","第 1 步 選禮盒","box"],["index.html#gift","第 2 步 寫祝福","gift"],["index.html#send","第 3 步 填資料","send"],["stores.html","門市限定"],["account.html","我的訂單"]],h=$("hd"),here=location.pathname.split("/").pop()||"index.html";
if(h){var a=el("a","logo","舊振南餅舖");a.href="index.html";h.appendChild(a);var n=el("nav");
 links.forEach(function(p){var l=el("a","",p[1]);l.href=p[0];if(p[2])l.dataset.k=p[2];else if(here===p[0])l.setAttribute("aria-current","page");n.appendChild(l)});
 var u=el("a","","登入");u.href="login.html";n.appendChild(u);h.appendChild(n);
 sb.auth.getSession().then(function(r){if(r.data.session){u.textContent="登出";u.href="#";u.onclick=function(e){e.preventDefault();sb.auth.signOut().then(function(){location.href="index.html"})}}})}
var m=document.querySelector("main[data-spy]");
if(m&&window.IntersectionObserver){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){window.curSec=e.target.id;
 Array.prototype.forEach.call(document.querySelectorAll("nav a[data-k]"),function(a){if(a.dataset.k===e.target.id)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current")});document.dispatchEvent(new Event("secchange"))}})},{rootMargin:"-40% 0px -55% 0px"});
 Array.prototype.forEach.call(m.querySelectorAll("section[id]"),function(s){io.observe(s)})}
track("pageview");
document.addEventListener("click",function(e){var t=e.target.closest("[data-track]");if(t)track("click",t.getAttribute("data-track"))});
})();
