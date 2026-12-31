/* ============================================================
   英语冒险岛 · 在线层  online.js
   ------------------------------------------------------------
   · 自动探测后端：/api/health 通 → 显示在线入口；不通 → 完全单机
   · 账号：用户名 + 4/6 位数字密码；本机记住登录态免密，换设备要密码；界面显示「昵称（用户名）」
   · 积分上报、分年级四周期排行榜（总/月/周/日）
   · 实时对战：房间 + SSE 服务端推送 + 同题竞速
   依赖 game.js 的全局：state / $ / showScreen / renderHud / toast / esc
   ============================================================ */
var NET = (function () {
  "use strict";

  var LS = "eq_net_user_v1";
  var AVATARS = ["🐱", "🐶", "🐼", "🦊", "🐯", "🦄", "🐸", "🐧", "🚀", "⭐"];
  var S = {
    ready: false, uid: "", user: null, local: null,
    room: null, es: null, qStart: 0, locked: false, curQi: -1,
    phase: "",   // R73：房间阶段 waiting / playing / done，用于对讲时机判定
    rankBoard: "grade", rankPeriod: "total",   // R48：双榜（年级榜/总分榜），默认年级榜
    voiceMuted: false,   // R50：本地静音对方语音
    lastResult: null,
    adminToken: ""       // R68：管理员短时令牌，只在内存，不落 localStorage
  };

  /* ---------------- 基础 ---------------- */
  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function toast(m) { if (typeof window.toast === "function") window.toast(m); }
  function rndId() { return "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  function label(u) {
    u = u || {};
    return (u.nick || "小探险家") + (u.username ? "（" + u.username + "）" : "");
  }
  function loadLocal() {
    try { return JSON.parse(localStorage.getItem(LS)) || null; } catch (e) { return null; }
  }
  function saveLocal() { try { localStorage.setItem(LS, JSON.stringify(S.local)); } catch (e) {} }

  function req(url, method, body) {
    var opt = { method: method || "GET", headers: { "Content-Type": "application/json" } };
    /* R68：管理员令牌走既有 X-EQ-Token 通道（tokenCandidates 已支持），仅管理会话设置 */
    if (S.adminToken) opt.headers["X-EQ-Token"] = S.adminToken;
    if (body) opt.body = JSON.stringify(body);
    return fetch(url, opt).then(function (r) {
      return r.json().then(function (j) { return { status: r.status, data: j }; });
    });
  }

  /* ---------------- 初始化 / 登录 ---------------- */
  function init() {
    S.local = loadLocal() || {};
    if (!S.local.nick) S.local.nick = "小探险家" + Math.floor(100 + Math.random() * 900);
    if (!S.local.avatar) S.local.avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)];
    if (!S.local.grade) S.local.grade = (typeof state !== "undefined" ? state.grade : 1);
    saveLocal();
    S.uid = S.local.uid || "";

    req("/api/health", "GET").then(function (r) {
      if (r.status !== 200 || !r.data.ok) throw new Error("offline");
      /* 右下角部署戳：让 AB 域名切换时一眼看出当前跑的是哪天部署的版本与版本号 */
      var stamp = document.getElementById("deploy-stamp");
      if (stamp && r.data.deployedAt) {
        var d = String(r.data.deployedAt);
        var short = d.length >= 16 ? d.slice(5) : d;   // 2026-12-06 02:08 -> 12-06 02:08
        var tag = r.data.versionTag ? " · " + r.data.versionTag : "";
        stamp.textContent = "部署 " + short + tag;
        stamp.title = "当前域名部署的版本：" + d + (r.data.versionTag ? " " + r.data.versionTag : "");
        stamp.style.display = "block";
      }
      S.ready = true;
      document.body.classList.add("online");
      bindNetClicks();
      /* R68/R78：独立管理入口——地址栏加 #admin 直达，不进普通用户的 ⋯ 菜单。
         R87：进出对称——hash 离场时若仍在管理屏，自动退出管理回普通登录，浏览器前进/后退一致。
         注意必须早于下面的「默认展示登录页」逻辑，否则 #admin 会被 showLogin 覆盖。 */
      window.addEventListener("hashchange", function () {
        if (window.location.hash === "#admin") showAdminLogin();
        else if (typeof state !== "undefined" && state.screen === "admin") exitAdmin(true);
      });
      if (window.location.hash === "#admin") { showAdminLogin(); return null; }
      /* 内容版本比对：服务端题库与本地页面不一致时提示刷新（缓存了旧单文件的场景） */
      var localCv = (typeof CONTENT !== "undefined" && CONTENT.contentVersion) || "";
      var remoteCv = r.data.contentVersion || "";
      if (localCv && remoteCv && localCv !== remoteCv && typeof toast === "function") {
        toast("🔄 题库已更新（" + localCv + " → " + remoteCv + "），建议刷新页面获取新内容");
      }
      /* 本机已登录：用服务端下发的 sessionToken 静默登录，密码只在换设备/重登时输入 */
      if (S.local.username && S.local.token) {
        return req("/api/user/session", "POST", {
          username: S.local.username, token: S.local.token
        }).then(function (rr) {
          if (rr.status === 200) { finishLogin(rr.data.user); return; }
          /* token 失效（改密/过期）：退回登录页，预填用户名 */
          showLogin("登录状态已失效，请输入密码重新登录", S.local.username);
        }).catch(function () { showLogin("", S.local.username); });
      }
      /* 旧版设备无 token：保留原 uid 用于迁移，但账号需重新用用户名+密码登录 */
      showLogin("");
      return null;
    }).catch(function () {
      S.ready = false;
      document.body.classList.remove("online");
      console.info("[英语冒险岛] 未检测到在线服务，按单机模式运行");
    });
  }

  function showLogin(msg, prefill) {
    el("login-body").innerHTML =
      '<div class="form-card" data-no-key-capture>' +
        '<div class="fc-title">🔑 登录 / 创建账号</div>' +
        '<label>用户名（2–16 位字母、数字、下划线或汉字，不区分大小写）</label>' +
        '<input id="login-username" class="net-input" maxlength="16" autocomplete="username" ' +
          'placeholder="例如：xiaoming2026" value="' + esc(prefill || (el("login-username") || {}).value || "") + '">' +
        '<label>密码（普通账号：4 位或 6 位数字；新用户名即设置，老用户输入已有密码）</label>' +
        '<input id="login-pass" class="net-input" type="password" inputmode="numeric" pattern="[0-9]*" ' +
          'maxlength="6" autocomplete="current-password" placeholder="例如：1234">' +
        '<div class="fc-hint">用户名是唯一账号、全网通用；第一次输入即创建账号并设密码，之后同一用户名+密码拿回积分与排名。' +
          '本机登录后会记住你，下次免密；换设备或退出后需要重新输入密码。昵称可在「我的资料」里随时改。' +
          '<br>管理员请用页面下方「🛠️ 管理员入口」，管理口令不是这里的账号密码。</div>' +
        '<div class="login-err" id="login-err">' + esc(msg || "") + "</div>" +
        '<button class="btn-primary focusable" data-net="login" id="login-go">进入游戏 ▶</button>' +
      "</div>" +
      '<div class="login-admin"><button class="link-btn focusable" data-net="admin-entry">🛠️ 管理员入口（独立口令）</button></div>';
    bindInputs();
    if (typeof showScreen === "function") showScreen("login", "#login-username");
  }
  function doLogin(name, pass) {
    name = String(name || "").toLowerCase().replace(/\s+/g, "").slice(0, 16);
    /* R78：不再静默剥离字母——否则管理员口令 eqadmin2026 会被削成 2026，
       误建成普通账号。普通账号仍严格限定 4/6 位数字，规则不放宽。 */
    pass = String(pass == null ? "" : pass).trim();
    var hint = /^[a-z0-9_\u4e00-\u9fa5]{2,16}$/.test(name) ? "" : "用户名只能填 2–16 位字母、数字、下划线或汉字";
    if (!hint && !/^\d{4}$|^\d{6}$/.test(pass)) {
      hint = /[A-Za-z]/.test(pass)
        ? "这里是普通账号登录，密码为 4/6 位数字；管理员请点下方「🛠️ 管理员入口」"
        : "密码请填 4 位或 6 位数字";
    }
    var box = el("login-err"); if (box) box.textContent = hint;
    if (hint) return;
    return req("/api/user/login", "POST", {
      username: name, pass: pass, grade: S.local.grade
    }).then(function (r) {
      if (r.status !== 200) {
        var box = el("login-err"); if (box) box.textContent = r.data.message || "登录失败，请重试";
        return;
      }
      finishLogin(r.data.user, r.data.token);
      toast((r.data.isNew ? "🎉 账号已创建：" : "👋 欢迎回来：") + label(r.data.user));
    }).catch(function () {
      var box = el("login-err"); if (box) box.textContent = "网络异常，请稍后重试";
    });
  }
  function finishLogin(user, token) {
    S.user = user;
    S.uid = user.uid;
    S.local.uid = user.uid;
    S.local.username = user.username;
    if (token) S.local.token = token;
    S.local.nick = user.nick;
    S.local.avatar = user.avatar;
    S.local.grade = user.grade;
    saveLocal();
    /* 服务端年级优先同步到客户端，保证对战在同一年级 */
    if (user.grade && typeof state !== "undefined" && state.grade !== user.grade) {
      state.grade = user.grade;
      if (typeof saveSettings === "function") saveSettings();
    }
    if (typeof renderHud === "function") renderHud();
    if (typeof renderHome === "function") renderHome();
    if (typeof state !== "undefined" && state.screen === "login") {
      if (typeof showScreen === "function") showScreen("home", "#btn-start");
    }
    console.info("%c[英语冒险岛] 在线服务已连接", "color:#4ff0d0;font-weight:bold", user);
  }
  function logout() {
    /* 身份解耦关键：退出时清掉整套 profile，避免下一个账号继承前一个账号的昵称/头像 */
    S.local.username = ""; S.local.uid = ""; S.local.token = "";
    S.local.nick = "小探险家" + Math.floor(100 + Math.random() * 900);
    S.local.avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)];
    S.user = null; saveLocal();
    closeStream();
    pttStop();
    S.room = null; S.phase = ""; S.locked = false; S.curQi = 0;
    showLogin("");
    toast("已退出账号，可以换一个用户名登录");
  }

  function setGrade(g) {
    if (!S.ready) return;
    S.local.grade = g; saveLocal();
    req("/api/user/update", "POST", { uid: S.uid, grade: g }).then(function (r) {
      if (r.status === 200) S.user = r.data.user;
    });
  }
  function submitScore(p) {
    if (!S.ready) return;
    /* details：闯关逐题明细 [{ok,combo,bonus?,mode}]，服务端按 quiz 公式复算为准；
       公式同源约束见 online/core/rules.js 与 pc/core/quiz.js 的同步注释（R24）。 */
    req("/api/score", "POST", {
      uid: S.uid, score: p.score, correct: p.correct, total: p.total,
      mode: p.mode, grade: p.grade, review: p.review,
      details: Array.isArray(p.details) ? p.details : undefined
    }).then(function (r) {
      if (r.status === 200) {
        S.user = r.data.user;
        if (typeof renderHud === "function") renderHud();
        toast("🌟 积分 +" + r.data.gained + " · 累计 " + S.user.totalScore + " 分");
      }
    }).catch(function () {});
  }

  /* ---------------- 我的资料 ---------------- */
  function openProfile() {
    if (!S.ready) { toast("当前是离线单机模式，没有在线服务"); return; }
    renderProfile();
    showScreen("profile", "#pf-save");
  }
  function renderProfile() {
    var u = S.user || { nick: S.local.nick, avatar: S.local.avatar, grade: S.local.grade, totalScore: 0, plays: 0, wins: 0, battles: 0 };
    var av = AVATARS.map(function (a) {
      return '<button class="avatar focusable' + (a === u.avatar ? " sel" : "") + '" data-net="avatar" data-av="' + a + '">' + a + "</button>";
    }).join("");
    /* R54：在线端只提供有教材素材的年级（当前 3/4/5）；1/2/6 已隐藏，
       🧩 拓展词库按发起人拍板仅单机练习，不进在线年级面板 / 双榜 / 对战。 */
    var onlineIds = CONTENT.ONLINE_GRADES || CONTENT.GRADES.map(function(g){ return g.id; });
    var gp = onlineIds.map(function (id) {
      var g = CONTENT.byId(id);
      return '<button class="gp focusable' + (+g.id === +u.grade ? " sel" : "") + '" data-net="grade" data-g="' + g.id + '">' + g.icon + " " + g.name + "</button>";
    }).join("");
    /* R57：身份 / 账号安全 / 战绩 三栏平铺到一屏，字段、按钮、焦点顺序全部保留，只重排间距 */
    el("profile-body").innerHTML =
      '<div class="profile-cols">' +
        /* 栏 1：身份区 */
        '<div class="form-card pf-col pf-identity" data-no-key-capture>' +
          '<div class="fc-title">👤 我的名片</div>' +
          '<label>用户名（唯一登录名，不能修改）</label>' +
          '<input class="net-input" value="' + esc(u.username || "") + '" readonly>' +
          '<label>昵称（最多 12 个字，随时可改）</label>' +
          '<input id="pf-nick" class="net-input" maxlength="12" value="' + esc(u.nick) + '" placeholder="给自己起个名字">' +
          '<label>头像</label><div class="avatar-row" id="pf-avatars">' + av + "</div>" +
          '<label>年级（学习、闯关、对战都限定在这个年级）</label>' +
          '<div class="grade-pick" id="pf-grades">' + gp + "</div>" +
          '<button class="btn-primary focusable" data-net="save">💾 保存并同步</button>' +
        '</div>' +
        /* 栏 2：账号安全区 */
        '<div class="form-card pf-col pf-security" data-no-key-capture>' +
          '<div class="pass-box">' +
            '<div class="pb-title">🔒 账号密码' + (u.hasPass ? "（已设置）" : "（尚未设置，建议设置）") + "</div>" +
            (u.hasPass ? '<input id="pf-oldpass" class="net-input" type="password" inputmode="numeric" maxlength="6" placeholder="当前密码">' : "") +
            '<input id="pf-newpass" class="net-input" type="password" inputmode="numeric" maxlength="6" placeholder="' +
              (u.hasPass ? "新密码（4/6 位数字）" : "设置密码（4/6 位数字）") + '">' +
            '<button class="btn-ghost focusable" data-net="setpass" style="height:58px;width:100%;font-size:20px">' +
              (u.hasPass ? "修改密码" : "设置密码") + "</button>" +
          "</div>" +
          '<button class="btn-ghost focusable" data-net="logout" style="height:62px;width:100%;margin-top:12px;font-size:21px">🔑 切换账号 / 退出登录</button>' +
          '<div class="fc-hint">账号由用户名+密码唯一确定，昵称与年级可以随时改；积分、胜场与排名按账号保存在服务器。' +
            '改密后本机免密会失效，需要用新密码重新登录一次。</div>' +
        '</div>' +
        /* 栏 3：战绩区 */
        '<div class="stat-card pf-col pf-stats">' +
          '<div class="sc-big">🌟 当前年级积分</div>' +
          '<div class="sc-num" id="pf-score">' + (u.totalScore || 0) + "</div>" +
          '<div class="sc-grid">' +
            "<div><b>" + (u.plays || 0) + "</b><span>闯关次数</span></div>" +
            "<div><b>" + (u.wins || 0) + "</b><span>对战胜场</span></div>" +
            "<div><b>" + (u.battles || 0) + "</b><span>对战次数</span></div>" +
            "<div><b>" + (u.accuracy || 0) + "%</b><span>答题正确率</span></div>" +
          "</div>" +
          '<div class="sc-id">当前身份：' + esc(label(u)) + "</div>" +
        '</div>' +
      "</div>";
    bindInputs();
  }
  function saveProfile() {
    var nick = (el("pf-nick") || {}).value || "";
    var selAv = document.querySelector("#pf-avatars .avatar.sel");
    var selG = document.querySelector("#pf-grades .gp.sel");
    if (selAv) S.local.avatar = selAv.dataset.av;
    if (selG) S.local.grade = +selG.dataset.g;
    S.local.nick = nick.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 12) || "小探险家";
    saveLocal();
    req("/api/user/update", "POST", {
      uid: S.uid, nick: S.local.nick, avatar: S.local.avatar, grade: S.local.grade
    }).then(function (r) {
      if (r.status === 200) {
        S.user = r.data.user;
        state.grade = S.local.grade;
        if (typeof saveSettings === "function") saveSettings();
        renderHud(); renderHome(); renderProfile();
        toast("✅ 已保存：" + label(S.user) + " · " + CONTENT.byId(S.local.grade).name);
      }
    });
  }

  function setPassword() {
    var next = String((el("pf-newpass") || {}).value || "").replace(/\D/g, "");
    var old = String((el("pf-oldpass") || {}).value || "").replace(/\D/g, "");
    if (!/^\d{4}$|^\d{6}$/.test(next)) { toast("密码需 4 位或 6 位数字"); return; }
    req("/api/user/setpass", "POST", { uid: S.uid, pass: next, oldPass: old }).then(function (r) {
      if (r.status !== 200) { toast(r.data.message || "设置失败，请检查旧密码"); return; }
      /* 改密成功：同步服务端新 token；若无 token 返回则清本地强制重新登录 */
      if (r.data.token) S.local.token = r.data.token;
      else S.local.token = "";
      S.user = r.data.user;
      saveLocal();
      toast("✅ 密码已设置，请用新密码重新登录一次");
      logout();
    }).catch(function () { toast("网络异常，请稍后重试"); });
  }

  /* ---------------- 在线大厅 ---------------- */
  function openLobby() {
    if (!S.ready) { toast("当前是离线单机模式，没有在线服务"); return; }
    closeStream();
    pttStop();
    S.room = null; S.phase = ""; S.locked = false; S.curQi = 0;
    renderLobby();
    showScreen("lobby", "#lb-create");
  }
  function renderLobby() {
    var u = S.user || { nick: S.local.nick, avatar: S.local.avatar, grade: S.local.grade, totalScore: 0 };
    el("lobby-side").innerHTML =
      '<div class="lobby-me"><div class="lm-avatar">' + u.avatar + "</div>" +
        "<div><b>" + esc(label(u)) + "</b><span>" + CONTENT.byId(u.grade).name + " · 🌟 当前年级 " + (u.totalScore || 0) + " 分</span></div></div>" +
      '<div class="lobby-rules"><b>⚔️ 对战规则</b><br>' +
        "1. 只能和<b>同一年级</b>的玩家对战，题目全部来自该年级。<br>" +
        "2. 每局 10 题，双方<b>同时做同一道题</b>，答对得 100 分，答得越快奖励越多。<br>" +
        "3. 每题 15 秒，双方都答完立即进入下一题，实时看到对方分数。<br>" +
        "4. 总分高者获胜，额外奖励 <b>+200 积分</b>；平局各得 80 分。</div>";
    el("lobby-main").innerHTML =
      '<div class="lobby-card"><h3>⚔️ 创建对战房间</h3>' +
        "<p>生成一个 4 位房间号，发给同年级的小伙伴就能一起竞速。</p>" +
        '<button id="lb-create" class="btn-primary focusable" data-net="create">＋ 创建房间</button></div>' +
      '<div class="lobby-card"><h3>🔑 加入好友房间</h3>' +
        '<input id="lb-code" class="net-input" maxlength="4" placeholder="输入 4 位房间号" autocomplete="off">' +
        '<button class="btn-ghost focusable" data-net="join">加入房间 ▶</button></div>' +
      '<div class="lobby-card"><h3>🚪 可加入的房间</h3>' +
        '<div class="room-list" id="lb-rooms"><div class="room-empty">正在加载…</div></div>' +
        '<button class="btn-ghost focusable" data-net="refresh">🔄 刷新列表</button></div>';
    bindInputs();
    req("/api/rooms?uid=" + encodeURIComponent(S.uid), "GET").then(function (r) {
      var box = el("lb-rooms"); if (!box) return;
      var rooms = (r.data.rooms || []).filter(function (x) { return x.grade === +S.local.grade; });
      if (!rooms.length) { box.innerHTML = '<div class="room-empty">暂时没有同年级的房间，创建一个等小伙伴来吧～</div>'; return; }
      box.innerHTML = rooms.map(function (x) {
        return '<div class="room-item"><b>' + esc(x.code) + "</b>" +
          "<span>" + CONTENT.byId(x.grade).name + " · " + esc(x.host ? label(x.host) : "玩家") + " 创建的房间</span>" +
          '<button class="focusable" data-net="join-code" data-code="' + esc(x.code) + '">加入</button></div>';
      }).join("");
    }).catch(function () {
      var box = el("lb-rooms"); if (box) box.innerHTML = '<div class="room-empty">列表加载失败，点刷新重试</div>';
    });
  }
  function createRoom() {
    req("/api/room/create", "POST", { uid: S.uid, grade: S.local.grade }).then(function (r) {
      if (r.status !== 200) { toast("创建失败：" + (r.data.message || r.data.error)); return; }
      enterRoom(r.data.code, true);
    });
  }
  function joinRoom(code) {
    code = String(code || "").trim().toUpperCase();
    if (!code) { toast("请先输入 4 位房间号"); return; }
    req("/api/room/join", "POST", { uid: S.uid, code: code }).then(function (r) {
      if (r.status !== 200) { toast(r.data.message || "加入失败：" + r.data.error); return; }
      enterRoom(code, false);
    });
  }
  function enterRoom(code, isHost) {
    S.room = { code: code, host: isHost };
    S.locked = false; S.curQi = -1; S.lastResult = null;
    showScreen("battle", "#bt-leave");
    renderWait(code);
    openStream();
  }

  /* ---------------- 排行榜 ---------------- */
  function openRank() {
    if (!S.ready) { toast("当前是离线单机模式"); return; }
    renderRank();
    showScreen("rank", "#rank-filters .rf");
  }
  /* ---------------- 个人统计（R69 独立新页，只读） ---------------- */
  function openStats() {
    if (!S.ready) { toast("统计需在线模式，请先登录"); return; }
    showScreen("stats", "#stats-body .stat-avatar");
    renderStats();
  }
  function renderStats() {
    var box = el("stats-body"); if (!box) return;
    box.innerHTML = '<div class="fc-hint">正在读取统计…</div>';
    req("/api/user?uid=" + encodeURIComponent(S.uid), "GET").then(function (r) {
      if (r.status !== 200) throw new Error("user");
      var u = r.data.user;
      S.user = u;
      if (typeof renderHud === "function") renderHud();
      var all = +u.allScore || 0, mine = +u.totalScore || 0;
      var gs = u.gradeScores || {};
      var tier = (typeof rankTier === "function") ? rankTier(all) : (all >= 5000 ? "🏆 大师" : all >= 2000 ? "🥈 高手" : all >= 500 ? "🌿 进阶" : "🌱 新手");
      var gIds = (CONTENT.ONLINE_GRADES || [3, 4, 5]);
      var detail = gIds.map(function (id) {
        var g = CONTENT.byId(id);
        return '<div class="st-grade"><span>' + (g ? g.icon + " " + g.name : id + " 年级") + '</span><b>' + (+gs[id] || 0) + '</b></div>';
      }).join("");
      box.innerHTML =
        '<div class="st-hero">' +
          '<div class="st-avatar emoji">' + esc(u.avatar || "🧑") + '</div>' +
          '<div class="st-ident"><div class="st-name">' + esc(label(u)) + '</div>' +
            '<div class="st-tier">' + esc(tier) + '</div></div>' +
        '</div>' +
        '<div class="st-scores">' +
          '<div class="st-score main"><span>🌟 总积分（跨年级）</span><b id="st-all">' + all + '</b></div>' +
          '<div class="st-score"><span>📍 本年级积分</span><b>' + mine + '</b></div>' +
          '<div class="st-score"><span>🏫 我的年级</span><b>' + esc((CONTENT.byId(u.grade) || {}).name || u.grade) + '</b></div>' +
        '</div>' +
        '<div class="st-cols">' +
          '<div class="st-card"><div class="fc-title">📈 分年级积分明细</div>' + detail +
            '<div class="fc-hint">总积分为各年级分片之和；切换年级后积分分别累计。</div></div>' +
          '<div class="st-card"><div class="fc-title">🎯 战绩</div>' +
            '<div class="sc-grid">' +
              '<div><b>' + (u.plays || 0) + '</b><span>闯关次数</span></div>' +
              '<div><b>' + (u.wins || 0) + '</b><span>胜场</span></div>' +
              '<div><b>' + (u.battles || 0) + '</b><span>对战次数</span></div>' +
              '<div><b>' + (u.accuracy || 0) + '%</b><span>正确率</span></div>' +
            '</div>' +
            '<button class="btn-ghost focusable" data-net="rank" style="height:58px;width:100%;margin-top:12px;font-size:20px">🏆 查看排行榜 ›</button>' +
          '</div>' +
        '</div>';
      if (typeof refreshFocus === "function") refreshFocus("#stats-body .st-avatar");
    }).catch(function () {
      box.innerHTML = '<div class="fc-hint">统计读取失败，请稍后重试。</div>';
    });
  }

  /* ---------------- 管理员面板（R68）----------------
     独立入口：登录页底部低调「管理」链接 → 口令 → 面板；不进普通 ⋯ 菜单。
     两步确认防误操作：第一次点按钮进入 armed 态，第二次点才真正提交。 */
  /* R87：管理面板退出——清 adminToken、先切回普通登录页再清 #admin hash，
     进出对称；退出后登录页底部管理入口可再次进入，浏览器前进/后退也一致。
     fromHash= true 表示由 hashchange 触发，此时 hash 已非 #admin，不重复清。 */
  function exitAdmin(fromHash) {
    S.adminToken = "";
    showLogin("");
    if (!fromHash && window.location.hash === "#admin") window.location.hash = "";
  }
  function showAdminLogin(msg) {
    var box = el("admin-body"); if (!box) return;
    showScreen("admin", "#admin-pass");
    box.innerHTML =
      '<div class="form-card" data-no-key-capture style="max-width:720px;margin:0 auto">' +
        '<div class="fc-title">🔐 管理员登录</div>' +
        '<div class="fc-hint">本页仅供管理员使用。管理口令是独立口令，不是普通账号的 4/6 位数字密码；' +
          '输入后点按钮或按回车即可进入。口令正确后才可重置积分 / 停用账号，所有操作会记录日志。</div>' +
        '<input id="admin-pass" class="net-input" type="password" autocomplete="off" spellcheck="false" placeholder="输入管理员口令（独立口令）">' +
        '<div class="login-err" id="admin-err">' + esc(msg || "") + '</div>' +
        '<button class="btn-primary focusable" data-net="admin-login" style="height:64px;font-size:22px">进入管理面板 ▶</button>' +
        '<div class="login-admin"><button class="link-btn focusable" data-net="admin-back">返回普通登录</button></div>' +
      '</div>';
    bindInputs();
    if (typeof refreshFocus === "function") refreshFocus("#admin-pass");
  }
  function adminLogin() {
    var pass = (el("admin-pass") || {}).value || "";
    req("/api/admin/login", "POST", { pass: pass }).then(function (r) {
      if (r.status !== 200 || !r.data.ok) {
        var b = el("admin-err"); if (b) b.textContent = (r.data && r.data.message) || "口令不正确";
        return;
      }
      S.adminToken = r.data.token;
      openAdmin();
      toast("🛠️ 已进入管理面板");
    }).catch(function () {
      var b = el("admin-err"); if (b) b.textContent = "网络异常，请稍后重试";
    });
  }
  function openAdmin() {
    if (!S.ready) { toast("管理功能需在线模式"); return; }
    showScreen("admin", "#admin-body .adm-row");
    renderAdmin();
  }
  function renderAdmin() {
    var box = el("admin-body"); if (!box) return;
    if (!S.adminToken) { showAdminLogin(); return; }
    box.innerHTML = '<div class="fc-hint">正在读取账号列表…</div>';
    req("/api/admin/users", "GET").then(function (r) {
      if (r.status === 403) { S.adminToken = ""; showAdminLogin("管理会话已过期，请重新输入口令"); return; }
      if (r.status !== 200) throw new Error("users");
      var us = r.data.users || [];
      var rows = us.map(function (x) {
        return '<div class="adm-row' + (x.disabled ? " disabled" : "") + '">' +
          '<div class="adm-id"><span class="emoji">' + esc(x.avatar || "🧑") + '</span>' +
            '<div><b>' + esc(x.nick || x.username) + '</b><small>' + esc(x.username) +
              (x.disabled ? ' · 已停用' : '') + '</small></div></div>' +
          '<div class="adm-meta">' + esc((CONTENT.byId(x.grade) || {}).name || x.grade) +
            ' · 总' + (x.allScore || 0) + ' / 本' + (x.totalScore || 0) +
            ' · 闯关' + (x.plays || 0) + ' · 胜' + (x.wins || 0) + '</div>' +
          '<div class="adm-acts">' +
            '<button class="btn-ghost focusable" data-net="adm-reset" data-uid="' + esc(x.uid) + '" style="height:52px;font-size:18px;padding:0 18px">重置积分</button>' +
            (x.disabled
              ? '<span class="adm-off">已停用 · 数据保留</span>' +
                '<button class="btn-ghost focusable adm-purge" data-net="adm-purge" data-uid="' + esc(x.uid) + '" ' +
                'style="height:52px;font-size:18px;padding:0 18px">彻底删除</button>'
              : '<button class="btn-ghost focusable adm-del" data-net="adm-del" data-uid="' + esc(x.uid) + '" ' +
                'style="height:52px;font-size:18px;padding:0 18px">停用账号</button>') +
          '</div></div>';
      }).join("");
      box.innerHTML =
        '<div class="adm-head"><span>共 ' + us.length + ' 个账号</span>' +
          '<div style="display:flex;gap:10px">' +
            '<button class="btn-ghost focusable" data-net="admin-refresh" style="height:48px;font-size:18px;padding:0 18px">🔄 刷新</button>' +
            '<button class="btn-ghost focusable" data-net="admin-exit" style="height:48px;font-size:18px;padding:0 18px">⬅️ 退出管理</button>' +
          '</div></div>' +
        (rows || '<div class="fc-hint">暂无账号</div>') +
        '<div class="fc-hint" style="margin-top:14px">⚠️ 重置积分 / 停用账号 / 彻底删除均需连点两次确认；停用仅移出排行榜且保留数据，彻底删除不可逆并写入操作日志。</div>';
    }).catch(function () {
      box.innerHTML = '<div class="fc-hint">账号列表读取失败，请点「刷新」重试。</div>';
    });
  }
  function adminAction(kind, btn) {
    /* 两步确认：第一次进入 armed 态，第二次提交 */
    if (btn.dataset.armed !== "1") {
      document.querySelectorAll("[data-net^=adm-][data-armed='1']").forEach(function (b) {
        b.dataset.armed = ""; b.textContent = b.dataset.orig || b.textContent;
      });
      btn.dataset.orig = btn.textContent;
      btn.dataset.armed = "1";
      btn.textContent = kind === "purge" ? "⚠️ 再点一次彻底删除" : "⚠️ 再点一次确认";
      return;
    }
    var uid = btn.dataset.uid, isPurge = kind === "purge", isDel = kind === "del";
    var url = isPurge ? "/api/admin/purge-user" : (isDel ? "/api/admin/delete-user" : "/api/admin/reset-score");
    var old = btn.textContent; btn.disabled = true; btn.textContent = "处理中…";
    req(url, "POST", { uid: uid, confirm: true }).then(function (r) {
      if (r.status !== 200) { toast((r.data && r.data.message) || "操作失败"); btn.disabled = false; btn.textContent = old; return; }
      toast(isPurge ? "✅ 账号已彻底删除" : (isDel ? "✅ 账号已停用并移出排行榜" : "✅ 积分已重置"));
      renderAdmin();
    }).catch(function () { toast("网络异常"); btn.disabled = false; btn.textContent = old; });
  }
  function renderRank() {
    /* R48：两个榜独立排序——年级榜按「每人当前年级分片积分」，总分榜按各分片之和；
       双列排序歧义（发起人 20:00 原话痛点）不复存在。年级筛选按钮移除以简化。 */
    var BOARDS = [["grade", "🏫 年级榜"], ["total", "🌟 总分榜"]];
    var bf = '<div class="rf-group"><span>榜单</span>' + BOARDS.map(function (b) {
      return '<button class="rf focusable' + (S.rankBoard === b[0] ? " sel" : "") +
        '" data-net="rb" data-b="' + b[0] + '">' + b[1] + "</button>";
    }).join("") + "</div>";
    var PERIODS = [["total", "🌟 总榜"], ["month", "🗓️ 本月"], ["week", "📅 本周"], ["day", "☀️ 今日"]];
    var pf = '<div class="rf-group"><span>周期</span>' + PERIODS.map(function (p) {
      return '<button class="rf focusable' + (S.rankPeriod === p[0] ? " sel" : "") +
        '" data-net="rp" data-p="' + p[0] + '">' + p[1] + "</button>";
    }).join("") + "</div>";
    el("rank-filters").innerHTML = bf + pf;
    el("rank-body").innerHTML = '<div class="room-empty">正在加载榜单…</div>';
    el("rank-me").textContent = "";
    req("/api/leaderboard?board=" + S.rankBoard + "&period=" + S.rankPeriod + "&uid=" + encodeURIComponent(S.uid), "GET")
      .then(function (r) {
        var d = r.data, list = d.list || [];
        var scoreHead = d.board === "grade" ? "当前年级积分" : "总积分";
        var head = '<div class="rank-row head"><span>名次</span><span>玩家</span><span>年级</span><span>' + scoreHead + '</span><span>胜场</span></div>';
        if (!list.length) { el("rank-body").innerHTML = head + '<div class="room-empty">这个榜还没有人，快去闯关攒积分吧！</div>'; }
        else {
          el("rank-body").innerHTML = head + list.map(function (x) {
            var cls = x.rank === 1 ? " top1" : x.rank === 2 ? " top2" : x.rank === 3 ? " top3" : "";
            var medal = x.rank <= 3 ? ["🥇", "🥈", "🥉"][x.rank - 1] : x.rank;
            /* 年级榜：分数后小字标注该条积分所属年级（每人显示其当前年级的分片积分） */
            var mark = d.board === "grade" ? '<small class="rg-mark">' + CONTENT.byId(x.grade).name + '</small>' : "";
            return '<div class="rank-row' + cls + (x.uid === S.uid ? " mine" : "") + '">' +
              '<span class="rk">' + medal + "</span>" +
              '<span class="rn"><i>' + x.avatar + "</i>" + esc(x.label || label(x)) + "</span>" +
              "<span>" + CONTENT.byId(x.grade).name + "</span>" +
              '<span class="rs">' + x.score + mark + "</span><span>" + x.wins + "</span></div>";
          }).join("");
        }
        var me = d.me;
        var bname = { grade: "年级榜", total: "总分榜" }[d.board] || "";
        var pname = { total: "总榜", month: "本月", week: "本周", day: "今日" }[d.period] || "总榜";
        el("rank-me").innerHTML = me && me.rank
          ? "📍 我的名次：<b>第 " + me.rank + " 名</b> / 共 " + d.total + " 人 · " + esc(me.label || label(me)) +
            " · " + me.score + " 分 · " + me.wins + " 胜（" + bname + " · " + pname + "）"
          : "📍 还没有你的成绩，去闯关或对战一局就上榜啦";
      }).catch(function () { el("rank-body").innerHTML = '<div class="net-msg">榜单加载失败，请稍后重试</div>'; });
  }

  /* ---------------- SSE 实时对战 ---------------- */
  function closeStream() {
    if (S.es) { try { S.es.close(); } catch (e) {} S.es = null; }
  }
  function openStream() {
    closeStream();
    if (!S.room) return;
    var url = "/api/room/stream?uid=" + encodeURIComponent(S.uid) + "&code=" + encodeURIComponent(S.room.code);
    var es = new EventSource(url);
    S.es = es;
    es.onmessage = function (e) {
      var m; try { m = JSON.parse(e.data); } catch (err) { return; }
      handleEvent(m);
    };
    es.onerror = function () { /* EventSource 自动重连 */ };
  }
  function handleEvent(m) {
    if (!S.room) return;
    switch (m.type) {
      case "snapshot":
        S.roomSnapshot = m;   // R49：缓存快照供等待页渲染对手头像/昵称
        if (m.opponent) setOpponent(m.opponent);
        /* R73：开局后进入 playing → 停掉等待态可能还在进行的录音 */
        if (m.state === "playing") {
          /* R85：playing 但 question 为空时也要同步状态并停掉等待态录音，不能两分支都不进 */
          pttStop();
          if (m.question) renderBattleQuestion(m.question, m.qi, m.total);
          else S.phase = "playing";
        }
        else if (m.state === "waiting") renderWait(S.room.code, m.ready || {});
        if (m.scores) updateScores(m.scores, m.correct);
        break;
      case "start":
        if (m.opponent) setOpponent(m.opponent);
        pttStop();   // R73：停掉等待态遗留录音；随后 renderBattleQuestion 会重建答题页对讲按钮
        if (m.question) renderBattleQuestion(m.question, 0, m.total);
        toast("⚔️ 对手已就位，开始！");
        break;
      case "progress":
        updateScores(m.scores, m.correct);
        break;
      case "next":
        if (m.question) renderBattleQuestion(m.question, m.qi, m.total);
        break;
      case "result":
        renderBattleResult(m);
        break;
      case "opleft":
        toast("对手离开了房间");
        break;
      case "voice":
        /* R73 修订：等待与对战中都播放对讲（发起人要求对战也保留）；离房/结算后 phase 为空则不播 */
        if (S.phase === "waiting" || S.phase === "playing") playVoice(m);
        break;
    }
  }
  function setMe(u) {
    var box = el("bt-me"); if (!box || !u) return;
    box.querySelector(".bp-ico").textContent = u.avatar || "🙂";
    box.querySelector("b").textContent = u.label || label(u);
  }
  function setOpponent(u) {
    var box = el("bt-op"); if (!box || !u) return;
    box.querySelector(".bp-ico").textContent = u.avatar || "🙂";
    box.querySelector("b").textContent = u.label || label(u);
  }
  function updateScores(scores, correct) {
    if (!scores || !S.uid) return;
    var op = Object.keys(scores).filter(function (k) { return k !== S.uid; })[0];
    var mine = scores[S.uid] || 0, theirs = op ? (scores[op] || 0) : 0;
    el("bt-me").querySelector("small").textContent = mine + " 分 · 答对 " + ((correct || {})[S.uid] || 0);
    el("bt-op").querySelector("small").textContent = theirs + " 分 · 答对 " + (op ? ((correct || {})[op] || 0) : 0);
    var mx = Math.max(100, mine, theirs);
    el("bb-me").style.width = (mine / mx * 100) + "%";
    el("bb-op").style.width = (theirs / mx * 100) + "%";
  }
  function renderWait(code, ready) {
    S.phase = "waiting";   // R73
    setMe(S.user || { nick: S.local.nick, avatar: S.local.avatar });
    setOpponent({ nick: "等待对手", avatar: "⏳" });
    updateScores({}, {});
    el("bt-room").textContent = "房间 " + code;
    /* R49：准备制——双方各自点「准备好」才开局，不再「对手一进来就自动开赛」 */
    el("bt-qcount").textContent = "等待双方准备…";
    var meReady = !!(ready && ready[S.uid]);
    var rows = "";
    if (ready) {
      Object.keys(ready).forEach(function (uid) {
        if (uid === S.uid) return;
        var u = (S.room && S.roomSnapshot && S.roomSnapshot.players || []).filter(function (p) { return p.uid === uid; })[0];
        rows += '<div class="bt-ready-row"><span>' + (u ? u.avatar + " " + esc(u.label || "对手") : "对手") + "</span>" +
          '<b class="' + (ready[uid] ? "ok" : "") + '">' + (ready[uid] ? "✅ 已准备" : "⌛ 准备中…") + "</b></div>";
      });
    }
    el("battle-body").innerHTML =
      '<div class="bt-wait"><div class="bt-code">房间号<b>' + esc(code) + "</b></div>" +
      "<p>把房间号发给<b>同年级</b>的小伙伴。双方都点「准备好」才开局，</p>" +
      '<div class="bt-ready">' +
        '<div class="bt-ready-row"><span>' + (S.user ? S.user.avatar + " " + esc(S.user.label || "我") : "我") + "</span>" +
          '<b class="' + (meReady ? "ok" : "") + '">' + (meReady ? "✅ 已准备" : "⌛ 准备中…") + "</b></div>" +
        rows +
      "</div>" +
      (meReady
        ? '<button class="btn-ghost focusable" data-net="unready">↩️ 取消准备</button>'
        : '<button class="btn-primary focusable" data-net="ready">✅ 准备好！</button>') +
      /* R73：对讲只在「等待房间」态开放——等人时先聊两句，开局后自动移除 */
      '<div class="bt-talkrow" id="bt-talkrow">' +
        (PTT.supported
          ? '<button class="bt-ptt focusable" id="bt-ptt" type="button" data-act="ptt" title="按住发言；遥控器按 OK 开始、再按 OK 发送">🎙️ 按住发言</button>'
          : '<span class="bt-ptt off">🎙️ 此设备不支持按住发言</span>') +
        '<button class="bt-vmute focusable" data-net="vmute" type="button">' + (S.voiceMuted ? "🔇 对方已静音" : "🔊 对方语音开") + "</button>" +
      "</div>" +
      '<button class="btn-ghost focusable" data-net="leave" style="margin-top:10px">取消等待 · 返回大厅</button></div>';
    bindPtt();
    refreshFocusSafe();
  }
  function renderBattleQuestion(q, qi, total) {
    S.phase = "playing";   // R73
    S.curQi = qi; S.locked = false; S.qStart = Date.now();
    setMe(S.user || { nick: S.local.nick, avatar: S.local.avatar });
    el("bt-qcount").textContent = "第 " + (qi + 1) + " / " + total + " 题";
    var label = { word: "🖼️ 看图识词", grammar: "📐 语法小达人", sentence: "💬 情景选句" }[q.type] || "📝 题目";
    /* 语法题干是英文（含下划线占位），其余题干是中文/emoji；只有英文题干配小喇叭 */
    var qText = q.type === "grammar" ? esc(q.q) + spk(q.q) : esc(q.q);
    el("battle-body").innerHTML =
      '<div class="bt-q"><div class="bt-qtype">' + label + " · " + CONTENT.byId(S.local.grade).name + "限定</div>" +
      '<div class="bt-qtext">' + qText + "</div>" +
      '<div class="bt-qsub">' + esc(q.sub) + "</div>" +
      '<div class="bt-opts">' + q.options.map(function (o, i) {
        /* 选项都是英文，每个都配小喇叭（点喇叭只朗读，不提交答案）。
           用 div+role=button：button 不能嵌套 button。 */
        return '<div class="bt-opt focusable" role="button" tabindex="0" data-net="opt" data-i="' + i + '"><span class="k">' + (i + 1) + '</span><span class="opt-text">' + esc(o) + spk(o) + "</span></div>";
      }).join("") + "</div>" +
      '<div class="bt-feedback" id="bt-fb">⏱ 答得越快，奖励分越高</div>' +
      /* R73 修订：对战中保留对讲（发起人改主意），按钮放大、与反馈拉开间距；双模触发同等待页 */
      '<div class="bt-talkrow bt-talkrow--battle" id="bt-talkrow">' +
        (PTT.supported
          ? '<button class="bt-ptt focusable" id="bt-ptt" type="button" data-act="ptt" title="按住发言；遥控器按 OK 开始、再按 OK 发送">🎙️ 按住发言</button>'
          : '<span class="bt-ptt off">🎙️ 此设备不支持按住发言</span>') +
        '<button class="bt-vmute focusable" data-net="vmute" type="button">' + (S.voiceMuted ? "🔇 对方已静音" : "🔊 对方语音开") + "</button>" +
      "</div></div>";
    bindPtt();
    refreshFocusSafe();
  }
  /* ---------------- R50：按住发言（MediaRecorder → POST → SSE 中继 → 对方 Audio 播放） ----------------
     半双工：按住录音（≤6s 自动截断）、松手整段发送，对方端收到即播，自己不回放。
     与发音主链路（VOICE/DynamicsCompressor）完全独立，用 Audio.volume 0.85 不压题目音效。 */
  /* R83：同步状态机（busy / wantStop / token），根治 getUserMedia 异步窗口竞态：
     连按不产生第二段录音、即按即松不误发长语音、所有异常路径都停麦克风轨。 */
  var PTT = { supported: !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
              rec: null, stream: null, chunks: [], maxTimer: null,
              busy: false, wantStop: false, token: 0 };
  function pttPickMime() {
    var cands = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
    for (var i = 0; i < cands.length; i++) {
      try { if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(cands[i])) return cands[i]; } catch (e) {}
    }
    return "";
  }
  function pttResetBtn() {
    var btn = el("bt-ptt");
    if (btn) { btn.classList.remove("recording"); btn.textContent = "🎙️ 按住发言"; }
  }
  /* 统一清理：停麦克风轨、清 6s 截断定时器、清同步标志、复位按钮（含判空） */
  function pttCleanup(tk) {
    if (tk !== undefined && tk !== PTT.token) return;
    if (PTT.maxTimer) { clearTimeout(PTT.maxTimer); PTT.maxTimer = null; }
    if (PTT.stream) {
      try { PTT.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      PTT.stream = null;
    }
    PTT.rec = null; PTT.busy = false; PTT.wantStop = false;
    pttResetBtn();
  }
  /* R73 修订：等待房间与对战答题页都开放对讲；离房 / 结算后 phase 为空即关闭 */
  function pttOpen() { return S.phase === "waiting" || S.phase === "playing"; }
  function bindPtt() {
    var btn = el("bt-ptt");
    if (!btn || btn.dataset.pttBound === "1") return;
    btn.dataset.pttBound = "1";
    btn.addEventListener("pointerdown", function (e) { e.preventDefault(); pttStart(btn); });
    btn.addEventListener("pointerup", function (e) { e.preventDefault(); pttStop(); });
    btn.addEventListener("pointerleave", function () { pttStop(); });
    btn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }
  /* R73：遥控器 / 键盘 OK 切换式——按一下开始录音，再按一下发送。
     鼠标 / 触屏仍走 pointerdown/up 的按住语义；activate("ptt") 只由 OK/键盘触发。
     R83：用 PTT.busy 而非 PTT.rec 判断，异步授权等待期间再按 OK 是「松手」而非起第二段录音。 */
  function pttToggle() {
    if (!PTT.supported) { toast("此设备不支持按住发言"); return; }
    if (PTT.busy) pttStop();          // 再按一次 = 松手发送 / 取消
    else pttStart(el("bt-ptt"));      // 按一下 = 开始录音
  }
  function pttStart(btn) {
    if (!PTT.supported || PTT.busy) return;
    if (!pttOpen() || !S.room) return;   // R73 修订：等待与对战都允许发言
    var tk = ++PTT.token, t0 = Date.now(), b = btn || el("bt-ptt");
    PTT.busy = true; PTT.wantStop = false; PTT.chunks = [];
    if (b) { b.classList.add("recording"); b.textContent = "🔴 松手发送…"; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      /* 回调返回前已松手或离房：立即停轨，绝不再启动录音 */
      if (tk !== PTT.token || !PTT.busy || !pttOpen() || !S.room) {
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
        pttCleanup(tk);
        return;
      }
      PTT.stream = stream;
      try {
        var mime = pttPickMime();
        var rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 });
        PTT.rec = rec;
        rec.ondataavailable = function (e) {
          if (tk === PTT.token && e.data && e.data.size) PTT.chunks.push(e.data);
        };
        rec.onstop = function () {
          var used = rec.mimeType || "audio/webm";
          var blob = new Blob(PTT.chunks, { type: used });
          var elapsed = Date.now() - t0;
          pttCleanup(tk);   // 停轨 / 清 timer / 清同步标志 / 复位按钮
          if (tk !== PTT.token) return;
          /* R73：离房 / 结算后才结束的录音——不发送、不抛错 */
          if (!pttOpen() || !S.room || !S.room.code) return;
          /* R83：即按即松或过短误触不误发长语音 */
          if (elapsed < 350 || blob.size < 800) return;
          var fr = new FileReader();
          fr.onload = function () {
            if (!pttOpen() || !S.room || !S.room.code) return;   // FileReader 异步期间可能已离房
            var audio = String(fr.result).split(",")[1] || "";
            if (audio.length > 48000) { toast("语音太长，按住别超过 6 秒"); return; }
            var code = S.room.code;
            req("/api/battle/voice", "POST", { uid: S.uid, code: code, audio: audio,
              mime: used.indexOf("mp4") >= 0 ? "audio/mp4" : "audio/webm" })
              .then(function (r) { if (r.status !== 200) toast((r.data && r.data.message) || "语音发送失败"); });
          };
          fr.readAsDataURL(blob);
        };
        rec.start();
        PTT.maxTimer = setTimeout(function () {
          if (tk === PTT.token && PTT.rec === rec && rec.state === "recording") rec.stop();
        }, 6000);   // 6s 自动截断
        /* 授权 promise 落地前用户已松手：立刻停止，不产生长录音 */
        if (PTT.wantStop && rec.state === "recording") rec.stop();
      } catch (err) {
        pttCleanup(tk);
        toast("录音启动失败，请重试");
      }
    }).catch(function () {
      if (tk !== PTT.token) return;
      pttCleanup(tk);
      toast("无法访问麦克风，请检查权限");
    });
  }
  function pttStop() {
    if (!PTT.busy && !PTT.rec) { pttResetBtn(); return; }
    PTT.wantStop = true;          // promise 未落地时：落地即停
    if (PTT.maxTimer) { clearTimeout(PTT.maxTimer); PTT.maxTimer = null; }
    if (PTT.rec && PTT.rec.state === "recording") PTT.rec.stop();
    else { PTT.busy = false; PTT.wantStop = false; pttResetBtn(); }
  }
  function playVoice(m) {
    if (S.voiceMuted || !m || !m.audio) return;
    try {
      var b64 = m.audio.indexOf(",") >= 0 ? m.audio.split(",")[1] : m.audio;
      var bin = atob(b64), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      var a = new Audio(URL.createObjectURL(new Blob([arr], { type: m.mime || "audio/webm" })));
      a.volume = 0.85;
      a.onended = function () { URL.revokeObjectURL(a.src); };
      a.play().catch(function () {});
    } catch (e) {}
  }
  function answerBattle(i) {
    if (S.locked || !S.room || S.curQi < 0) return;
    S.locked = true;
    var ms = Date.now() - S.qStart;
    var btns = document.querySelectorAll(".bt-opt");
    btns.forEach(function (b) { b.classList.add("disabled"); });
    req("/api/battle/answer", "POST", {
      uid: S.uid, code: S.room.code, qi: S.curQi, choice: i, ms: ms
    }).then(function (r) {
      var d = r.data || {};
      if (r.status !== 200) { toast("提交失败，等待下一题"); return; }
      var right = d.answer;
      btns.forEach(function (b, j) {
        if (j === right) b.classList.add("correct");
        else if (j === i) b.classList.add("wrong");
      });
      var fb = el("bt-fb");
      if (fb) fb.innerHTML = d.correct
        ? "✓ 答对了！+" + d.gained + " 分 · 等对手答完自动进入下一题"
        : "✕ 答错了 · 正确答案：" + esc((document.querySelectorAll(".bt-opt span:last-child")[right] || {}).textContent || "") +
          "<br>💡 " + esc(d.tip || "");
      if (typeof sfx === "function") sfx(d.correct ? "right" : "wrong");
    }).catch(function () { toast("网络异常，等待服务端推进"); });
  }
  function renderBattleResult(m) {
    S.phase = "done";   // R73
    pttStop();          // R73：结算时停掉可能的等待态遗留录音
    closeStream();
    var op = Object.keys(m.scores || {}).filter(function (k) { return k !== S.uid; })[0];
    var mine = (m.scores || {})[S.uid] || 0, theirs = op ? m.scores[op] : 0;
    var win = m.winner === S.uid, draw = !m.winner;
    var bonus = (m.reward || {})[S.uid] || 0;
    el("bt-qcount").textContent = "本局结束";
    updateScores(m.scores, m.correct);
    el("battle-body").innerHTML =
      '<div class="bt-result"><div class="bt-res-title">' + (draw ? "🤝 平局！" : win ? "🏆 你赢了！" : "💪 差一点点") + "</div>" +
      '<div class="bt-res-score">我 ' + mine + " : " + theirs + " 对手</div>" +
      '<div class="bt-res-sub">答对 ' + ((m.correct || {})[S.uid] || 0) + " / " + m.questionCount +
        " 题 · 积分奖励 +" + bonus + " · 本年级累计 " + ((m.totalScore || {})[S.uid] || 0) + " 分</div>" +
      '<button class="btn-primary focusable" data-net="again" style="height:70px;font-size:24px">⚔️ 再来一局</button>' +
      '<button class="btn-ghost focusable" data-net="lobby" style="height:70px;font-size:22px">返回大厅</button></div>';
    if (typeof sfx === "function") sfx(win ? "win" : "lose");
    req("/api/user?uid=" + encodeURIComponent(S.uid), "GET").then(function (r) {
      if (r.status === 200) { S.user = r.data.user; renderHud(); }
    });
    refreshFocusSafe();
  }
  function leaveBattle() {
    pttStop();   // R73：离房先停录音，onstop 已做 S.room 空值保护，不会误发
    if (S.room) req("/api/room/leave", "POST", { uid: S.uid, code: S.room.code }).catch(function () {});
    closeStream(); S.room = null; S.locked = false; S.phase = "";
    openLobby();
  }
  function refreshFocusSafe() {
    /* R73：battle-body 每次 innerHTML 重建后焦点链变化，先失效缓存，
       否则对讲等新注入的 focusable 按钮进不了焦点链（遥控器够不到）。 */
    if (typeof invalidateFocus === "function") invalidateFocus();
    if (typeof refreshFocus === "function") {
      /* R73：等待页焦点优先级 —— 准备好 → 对讲 → 取消等待 / 返回大厅 */
      var first = document.querySelector("#scr-battle .bt-opt") ||
                  document.querySelector("#scr-battle .bt-result .btn-primary") ||
                  document.querySelector("#scr-battle .bt-wait [data-net='ready']") ||
                  document.querySelector("#scr-battle .bt-wait #bt-ptt") ||
                  document.querySelector("#scr-battle .bt-wait .btn-ghost") ||
                  document.querySelector("#scr-battle .focusable");
      if (first) refreshFocus(first);
    }
  }

  /* ---------------- 事件委托：所有联网按钮用 data-net ---------------- */
  function bindNetClicks() {
    var app = el("app");
    if (!app || app.dataset.netBound) return;
    app.dataset.netBound = "1";
    app.addEventListener("click", function (e) {
      /* R33：小喇叭已由 game.js 的 #app click 委托统一处理（绑定在前、覆盖全站）。
         此处不再重复拦截 .spk —— 同元素上的两个监听器 preventDefault/stopPropagation
         挡不住兄弟监听器，曾导致点一次喇叭触发两次 speakAny。 */
      var t = e.target.closest("[data-net]");
      if (!t) return;
      var a = t.dataset.net;
      if (a === "avatar") {
        document.querySelectorAll("#pf-avatars .avatar").forEach(function (x) { x.classList.remove("sel"); });
        t.classList.add("sel");
      } else if (a === "grade") {
        document.querySelectorAll("#pf-grades .gp").forEach(function (x) { x.classList.remove("sel"); });
        t.classList.add("sel");
      }       else if (a === "save") saveProfile();
      else if (a === "setpass") setPassword();
      else if (a === "login") doLogin((el("login-username") || {}).value, (el("login-pass") || {}).value);
      else if (a === "logout") logout();
      else if (a === "create") createRoom();
      else if (a === "join") joinRoom((el("lb-code") || {}).value);
      else if (a === "join-code") joinRoom(t.dataset.code);
      else if (a === "refresh") renderLobby();
      else if (a === "rank") openRank();
      else if (a === "admin-entry") {                           // R68：独立管理入口；R87：写 #admin 让浏览器后退可退出
        if (window.location.hash === "#admin") showAdminLogin();
        else window.location.hash = "#admin";
      }
      else if (a === "admin-back") exitAdmin();                // R78/R87：一键回普通登录并清管理态
      else if (a === "admin-exit") exitAdmin();                // R87：管理面板内退出，进出对称
      else if (a === "admin-login") adminLogin();
      else if (a === "admin-refresh") renderAdmin();
      else if (a === "adm-reset") adminAction("reset", t);
      else if (a === "adm-del") adminAction("del", t);
      else if (a === "adm-purge") adminAction("purge", t);     // R88：不可逆彻底删除（两步确认）
      else if (a === "rb") { S.rankBoard = t.dataset.b; renderRank(); }   // R48：切榜
      else if (a === "rp") { S.rankPeriod = t.dataset.p; renderRank(); }
      else if (a === "ready") { req("/api/room/ready", "POST", { uid: S.uid, code: S.room.code, ready: true }); }   // R49：准备
      else if (a === "unready") { req("/api/room/ready", "POST", { uid: S.uid, code: S.room.code, ready: false }); }   // R49：取消准备
      else if (a === "vmute") {
        /* R50：本地一键静音对方语音（只影响本机播放） */
        S.voiceMuted = !S.voiceMuted;
        t.textContent = S.voiceMuted ? "🔇 对方已静音" : "🔊 对方语音开";
      }
      else if (a === "opt") answerBattle(+t.dataset.i);
      else if (a === "leave") leaveBattle();
      else if (a === "again") { createRoom(); }
      else if (a === "lobby") openLobby();
    });
  }
  function bindInputs() {
    var nick = el("pf-nick");
    if (nick && !nick.dataset.bound) {
      nick.dataset.bound = "1";
      nick.addEventListener("keydown", function (e) {
        e.stopPropagation();
        if (e.key === "Enter") saveProfile();
      });
    }
    var uname = el("login-username");
    if (uname && !uname.dataset.bound) {
      uname.dataset.bound = "1";
      uname.addEventListener("keydown", function (e) {
        e.stopPropagation();
        if (e.key === "Enter") { var p = el("login-pass"); if (p) p.focus(); }
      });
    }
    var passIn = el("login-pass");
    if (passIn && !passIn.dataset.bound) {
      passIn.dataset.bound = "1";
      passIn.addEventListener("keydown", function (e) {
        e.stopPropagation();
        if (e.key === "Enter") doLogin((el("login-username") || {}).value, this.value);
      });
    }
    /* R78：管理员口令框也支持回车提交；showAdminLogin 重渲染后会重新绑定 */
    var adminPass = el("admin-pass");
    if (adminPass && !adminPass.dataset.bound) {
      adminPass.dataset.bound = "1";
      adminPass.addEventListener("keydown", function (e) {
        e.stopPropagation();
        if (e.key === "Enter") adminLogin();
      });
    }
    var oldP = el("pf-oldpass"), newP = el("pf-newpass");
    [oldP, newP].forEach(function (inp) {
      if (inp && !inp.dataset.bound) {
        inp.dataset.bound = "1";
        inp.addEventListener("keydown", function (e) { e.stopPropagation(); });
      }
    });
    var code = el("lb-code");
    if (code && !code.dataset.bound) {
      code.dataset.bound = "1";
      code.addEventListener("input", function () { this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); });
      code.addEventListener("keydown", function (e) {
        e.stopPropagation();
        if (e.key === "Enter") joinRoom(this.value);
      });
    }
  }

  var api = {
    get ready() { return S.ready; },
    get user() { return S.user; },
    get uid() { return S.uid; },
    get room() { return S.room; },
    init: init,
    setGrade: setGrade, submitScore: submitScore,
    openProfile: openProfile, openLobby: openLobby, openRank: openRank, openStats: openStats, openAdmin: openAdmin,
    _renderStats: renderStats, _renderAdmin: renderAdmin, _exitAdmin: exitAdmin,
    _setAdminToken: function (t) { S.adminToken = t || ""; },
    leaveBattle: leaveBattle, answerBattle: answerBattle, pttToggle: pttToggle,
    /* 调试 / 测试用：渲染对战页三种真实状态，便于验收布局 */
    _preview: function (type, data) {
      data = data || {};
      if (!S.room) S.room = { code: "PREV", host: true };
      showScreen("battle", "#bt-leave");
      if (type === "wait") renderWait("PREV");
      else if (type === "question") {
        var q = data.q || { type: "grammar", q: "___ am a student.", sub: "我是一名学生。", options: ["I", "You", "He", "They"] };
        renderBattleQuestion(q, data.qi === undefined ? 2 : data.qi, 10);
      } else if (type === "result") {
        var op = "opponent";
        renderBattleResult({ scores: data.scores || (function () { var o = {}; o[S.uid] = 1180; o[op] = 920; return o; })(),
          correct: (function () { var o = {}; o[S.uid] = 8; return o; })(),
          winner: S.uid, reward: (function () { var o = {}; o[S.uid] = 200; return o; })(),
          totalScore: (function () { var o = {}; o[S.uid] = 2600; return o; })(), questionCount: 10 });
      }
    },
    _state: S, _req: req, _createRoom: createRoom, _joinRoom: joinRoom, _renderRank: renderRank
  };
  if (typeof window !== "undefined") window.NET = api;
  return api;
})();

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", NET.init);
else NET.init();
