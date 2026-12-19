(function () {
  "use strict";

  // DEMO LOGIN, FOR SHOW ONLY.
  // It runs in the browser, so anyone can bypass it. Do not protect anything private with it.
  // Add or change accounts here (username: password).
  var ACCOUNTS = { admin: "admin123", demo: "demo123", doctolero: "yalu123" };
  var KEY = "odl-user";

  var memory = null;
  function getUser() { try { return localStorage.getItem(KEY) || memory; } catch (e) { return memory; } }
  function setUser(name) {
    memory = name;
    try { name ? localStorage.setItem(KEY, name) : localStorage.removeItem(KEY); } catch (e) {}
  }

  var css = document.createElement("style");
  css.textContent =
    "#login-overlay{visibility:visible;position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:20px;" +
    "background:radial-gradient(900px 500px at 12% -10%,rgba(124,92,255,.28),transparent 60%)," +
    "radial-gradient(800px 500px at 95% 0%,rgba(34,211,238,.18),transparent 55%),#0b1020}" +
    "#login-overlay form{width:100%;max-width:380px;display:flex;flex-direction:column;gap:8px;padding:28px;border-radius:20px;" +
    "background:linear-gradient(180deg,#182247,#121a33);border:1px solid rgba(255,255,255,.09);box-shadow:0 20px 50px rgba(0,0,0,.35);color:#e8ecff}" +
    "#login-overlay h2{margin:0 0 4px;font-size:1.5rem}" +
    "#login-overlay .sub{margin:0 0 10px;color:#98a4d0;font-size:.95rem}" +
    "#login-overlay label{margin-top:6px;font-size:.72rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#98a4d0}" +
    "#login-overlay input{padding:11px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:inherit;font:inherit}" +
    "#login-overlay button{margin-top:12px;padding:12px;border:0;border-radius:12px;font:inherit;font-weight:700;cursor:pointer;color:#fff;" +
    "background:linear-gradient(135deg,#7c5cff,#22d3ee)}" +
    "#login-overlay .err{min-height:1.2em;margin:6px 0 0;color:#ff8e79;font-size:.9rem}" +
    "#login-overlay .hint{margin:8px 0 0;color:#98a4d0;font-size:.8rem}" +
    ".userbar{margin-left:auto;display:flex;align-items:center;gap:10px;font-weight:600;font-size:.9rem}" +
    ".userbar button{padding:6px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:inherit;font:inherit;cursor:pointer}" +
    ".userbar button:hover{background:rgba(124,92,255,.3)}";
  document.head.appendChild(css);

  // While logged out, hide everything except the login screen (also avoids a flash of the app).
  var hide = document.createElement("style");
  hide.textContent = "body>*:not(#login-overlay){visibility:hidden}";
  if (!getUser()) document.head.appendChild(hide);

  function addUserBar(name) {
    var mast = document.querySelector(".mast");
    if (!mast || mast.querySelector(".userbar")) return;
    var bar = document.createElement("div");
    bar.className = "userbar";
    var who = document.createElement("span");
    who.textContent = "Hi, " + name;
    var out = document.createElement("button");
    out.type = "button";
    out.textContent = "Log out";
    out.addEventListener("click", function () { setUser(null); location.reload(); });
    bar.append(who, out);
    mast.append(bar);
  }

  function showLogin() {
    var overlay = document.createElement("div");
    overlay.id = "login-overlay";
    overlay.innerHTML =
      '<form autocomplete="on">' +
      '<h2>Object Detection Lab</h2><p class="sub">Log in to continue</p>' +
      '<label for="login-user">Username</label><input id="login-user" name="username" autocomplete="username" autofocus>' +
      '<label for="login-pass">Password</label><input id="login-pass" name="password" type="password" autocomplete="current-password">' +
      '<p class="err" id="login-err" role="alert"></p>' +
      '<button type="submit">Log in</button>' +
      '<p class="hint">Demo login: admin / admin123</p></form>';
    document.body.appendChild(overlay);
    var form = overlay.querySelector("form");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = overlay.querySelector("#login-user").value.trim().toLowerCase();
      var pass = overlay.querySelector("#login-pass").value;
      if (Object.prototype.hasOwnProperty.call(ACCOUNTS, name) && ACCOUNTS[name] === pass) {
        setUser(name);
        hide.remove();
        overlay.remove();
        addUserBar(name);
      } else {
        overlay.querySelector("#login-err").textContent = "Wrong username or password.";
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var user = getUser();
    if (user) addUserBar(user); else showLogin();
  });
})();
