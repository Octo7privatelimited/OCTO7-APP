/* OCTO7 | auth.js - welcome, public pages, login, registration, activation */
function guestShop() {
  me = {member_code: "", guest: true};
  const q = new URLSearchParams(location.search).get("ref"), r = q ? "ref=" + encodeURIComponent(q) : "";
  app.innerHTML = `<main id="v" style="padding-bottom:80px"></main><nav style="position:fixed;left:0;right:0;bottom:0;z-index:60;display:flex;background:#fff;border-top:1px solid #ddd">${[["Home", "index.html?" + r], ["My Account", "index.html?login=1"], ["Bag", "retail.html?bag=1&" + r]].map(([l, h]) => `<a class="link" style="flex:1;text-align:center;padding:14px 0" href="${h}">${l}</a>`).join("")}</nav>`;
  /* a visitor from a member's link keeps that sponsor on the Sign Up form */
  if (q) sb.rpc("retail_sponsor", {p_ref: q}).then(({data}) => { const a = app.querySelector('a[href="index.html?login=1"]'); if (a && data) a.href = "index.html?login=1&sp=" + encodeURIComponent(data); });
  applyTheme("shop");   /* link / app visitors: white page, same as the product page */
  shop();
}
function welcomeView() {
  // visitors see the shop first; ?login or ?sp shows the login screens
  if (!/[?&](login|sp)=/.test(location.search) && !isBusiness()) { guestShop(); return; }
  applyTheme("");   /* welcome and login screens stay dark */
  app.innerHTML = `<div class="w2 enter"><div class="wtop"><img src="wordmark.webp" alt="OCTO7" onerror="this.replaceWith(Object.assign(document.createElement('h1'),{textContent:'OCTO7'}))"></div>
  <div class="wmid"><img src="globe.webp" alt="OCTO7 logo" onerror="this.remove()"></div>
  <div class="wbot"><button class="signin" id="si">Sign In</button><p class="su">Don’t have an account? <button class="sup" id="su">Sign Up</button></p>
  <div class="wf">${[["about", "About us"], ["products", "Products"], ["opp", "Opportunity"], ["contact", "Contact us"]].map(([k, l], i) => `${i ? "<i>|</i>" : ""}<button data-k="${k}">${l}</button>`).join("")}</div></div></div>`;
  $("#si").onclick = () => authView("login");
  $("#su").onclick = () => authView("reg");
  app.querySelectorAll(".wf button").forEach(b => b.onclick = () => pubView(b.dataset.k));
}
const PUBT = {about: "About us", products: "Products", opp: "Opportunity", contact: "Contact us"};
/* About us text: shown when the founder has not saved his own text in Founder Administration > Website Pages.
   If he saves a text there, that text is shown instead. */
const ABOUT_TEXT = [
  "OCTO7 is a modern direct selling and network marketing enterprise committed to bringing premium-quality apparel and a diverse range of products to the market through a simple, transparent, and innovative business model.",
  "Driven by transparency, innovation, and advanced digital technology, OCTO7 is dedicated to creating meaningful business opportunities that encourage entrepreneurship, support financial growth, and contribute to an improved quality of life for its members.",
  "Through its evolving digital platform and collaborative business network, OCTO7 strives to empower individuals, foster lasting relationships, and build a sustainable business ecosystem founded on shared growth, trust, and long-term value."];
/* Opportunity text: shown when the founder has not saved his own text in Founder Administration > Website Pages.
   If he saves a text there, that text is shown instead. */
const OPP_TITLE = "OCTO7 Business Opportunity", OPP_SUB = "Discover Opportunities. Build Your Future.";
const OPP_INTRO = "OCTO7 offers an opportunity to become part of a modern direct selling and network marketing business ecosystem, bringing together quality products, digital technology, and a collaborative business model.";
const OPP_POINTS = [
  ["Explore a Diverse Product Range", "Discover premium-quality apparel collections and a diverse range of other products. Be part of a product-focused business model that creates opportunities for product promotion, customer engagement, and market expansion."],
  ["Build Your Own Business Network", "Develop your own business network by introducing new members, building teams, and creating meaningful business connections through OCTO7's network marketing platform."],
  ["Multiple Income Opportunities", "OCTO7 offers structured commission and incentive opportunities through its business model, allowing eligible members to participate in different income-generating activities based on their business performance and the company's compensation structure."],
  ["Technology-Driven Business Platform", "Manage and monitor your business activities through OCTO7's digital platform, with convenient access to membership information, team details, product orders, and business performance."],
  ["Growth Through Teamwork", "Develop leadership, communication, and entrepreneurial skills through collaboration, teamwork, and active participation in the OCTO7 business network."],
  ["Recognition & Rewards", "Achieve business milestones and qualify for applicable ranks, recognition, and rewards in accordance with OCTO7's business plan and qualification criteria."],
  ["Start Your OCTO7 Journey", "Become part of the OCTO7 business network and explore the possibilities of building your own product-based direct selling business."]];
const OPP_CLOSE = "Your Opportunity. Your Growth. Your Future.", OPP_JOIN = "Join OCTO7 and take the next step towards building your business journey.";
const OPP_NOTE = "Business opportunities and earnings are subject to individual performance, eligibility criteria, and the applicable terms and conditions of the OCTO7 Business Plan.";
const oppCard = () => `<div class="card"><h2 style="font-size:1.25rem;margin:0 0 4px">${esc(OPP_TITLE)}</h2>
  <p style="color:#E3CD8B;font-weight:600;margin:0 0 14px">${esc(OPP_SUB)}</p>
  <p style="line-height:1.65;font-size:1rem;margin:0 0 6px">${esc(OPP_INTRO)}</p></div>
  ${OPP_POINTS.map(([h, t], n) => `<div class="card"><h2 style="font-size:1.05rem;margin:0 0 8px">${n + 1}. ${esc(h)}</h2><p style="line-height:1.65;font-size:1rem;margin:0">${esc(t)}</p></div>`).join("")}
  <div class="card ctr"><h2 style="font-size:1.15rem;margin:0 0 8px;color:#E3CD8B">${esc(OPP_CLOSE)}</h2><p style="line-height:1.65;font-size:1rem;margin:0">${esc(OPP_JOIN)}</p></div>
  <p class="note" style="margin:4px 4px 16px;line-height:1.5">${esc(OPP_NOTE)}</p>`;
const aboutCard = () => `<div class="card"><h2 style="font-size:1.25rem;margin:0 0 14px">About OCTO7</h2>${ABOUT_TEXT.map((t, n) => `<p style="line-height:1.65;font-size:1rem;margin:0 0 ${n < ABOUT_TEXT.length - 1 ? 16 : 0}px">${esc(t)}</p>`).join("")}</div>`;
async function pubView(k) {
  if (k === "products") { location.href = "retail.html"; return; }
  app.innerHTML = `<div class="tb enter"><button class="bk" id="bk" aria-label="Back">←</button><b>${PUBT[k]}</b></div><main id="v" class="enter"><p class="mut">Loading…</p></main>`;
  $("#bk").onclick = welcomeView;
  const blk = t => t ? `<div class="card" style="white-space:pre-wrap">${esc(t)}</div>` : '<div class="card"><p class="mut">This information will be added soon.</p></div>';
  if (k === "products") {
    const {data} = await sb.from("products").select("id,name,description,price").eq("active", true).order("created_at");
    $("#v").innerHTML = (data || []).map(x => `<div class="card"><b>${esc(x.name)}</b><br><span class="note">${esc(x.description || "")}</span><br><b>${inr(x.price)}</b></div>`).join("") || blk("");
    return;
  }
  const i = (await sb.rpc("public_info")).data || {};
  if (k === "about") $("#v").innerHTML = String(i.about_text || "").trim() ? blk(i.about_text) : aboutCard();
  else if (k === "opp") $("#v").innerHTML = String(i.opportunity_text || "").trim() ? blk(i.opportunity_text) : oppCard();
  else $("#v").innerHTML = `<div class="card">${i.help_phone ? `<div class="row"><span>Phone</span><a class="link" href="tel:${esc(i.help_phone)}">${esc(i.help_phone)}</a></div>` : ""}${i.help_email ? `<div class="row"><span>Email</span><a class="link" href="mailto:${esc(i.help_email)}">${esc(i.help_email)}</a></div>` : ""}${i.help_hours ? `<div class="row"><span>Hours</span><b>${esc(i.help_hours)}</b></div>` : ""}${i.help_phone || i.help_email || i.help_hours ? "" : '<p class="mut">Contact details will be added soon.</p>'}</div>`;
}

function authView(mode = "login") {
  if (mode === "reg") return regView();
  app.innerHTML = `<main class="auth"><button class="link back" id="bk">Back</button>
  <h2 style="font-size:1.6rem;margin:6px 0 12px">Member login</h2>
  <form id="f" class="card">${idField("uid", "User ID")}${pwf("pw", "Password", "current-password")}<button class="btn">Log in</button></form>
  <button class="link" id="fp">Forgot password?</button><br><button class="link" id="sw">New member? Register</button></main>`;
  $("#bk").onclick = welcomeView; $("#sw").onclick = () => authView("reg"); $("#fp").onclick = forgotView;
  $("#f").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    act($(".btn"), async () => {
      const code = fullId(f.get("uid")), password = f.get("pw");
      const em = await call(sb.rpc("login_identity", {p_code: code}));
      if (!em) { toast("Wrong user ID or password.", true); return; }
      if (em === "LOCKED") { toast("Too many wrong attempts. Please try again after 15 minutes.", true); return; }
      const {error} = await sb.auth.signInWithPassword(em.startsWith("tel:") ? {phone: "+" + em.slice(4), password} : {email: em, password});
      await sb.rpc("record_login_attempt", {p_user: code, p_success: !error});
      if (error) { toast("Wrong user ID or password.", true); return; }
      await loadMe();
    });
  };
}

/* forgot password: OTP to the registered email or verified mobile, then set a new password */
function forgotView() {
  app.innerHTML = `<main class="auth"><button class="link back" id="bk">Back</button>
  <h2 style="font-size:1.6rem;margin:6px 0 12px">Forgot password</h2>
  <p class="mut">Enter your User ID and the email address or verified mobile number registered with it. This works for Main IDs and Child IDs. We will send an OTP.</p>
  <form id="ff" class="card">${idField("uid", "User ID")}<label>Email or mobile number<input name="c" required autocomplete="off"></label>
  <button class="btn" type="button" id="fs">Send OTP</button>
  <div id="fo" hidden><label style="margin-top:14px">Type OTP<input name="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="12"></label>
  ${pwf("pw", "New password", "new-password")}${pwf("pw2", "Confirm new password", "new-password")}
  <button class="btn gold" type="button" id="fc">Set new password</button></div></form></main>`;
  $("#bk").onclick = () => authView("login");
  const f = $("#ff"); let ctx = null;
  $("#fs").onclick = e => act(e.target, async () => {
    const c = f.c.value.trim(), code = fullId(f.uid.value);
    if (!c || !code) { toast("Enter the User ID and the email or mobile number.", true); return; }
    const isMail = c.includes("@"), digits = c.replace(/\D/g, "");
    if (!isMail && digits.length < 10) { toast("Enter a valid email address or mobile number.", true); return; }
    const cred = isMail ? {email: c} : {phone: "+91" + digits.slice(-10)};
    const tmp = supabase.createClient(SB_URL, SB_KEY, {auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false}});
    const r = await tmp.auth.signInWithOtp({...cred, options: {shouldCreateUser: false}});
    if (r.error) { toast("No account with a verified " + (isMail ? "email" : "mobile number") + " was found. Try your email, or verify your mobile number in Profile Details after login.", true); return; }
    ctx = {tmp, cred, mail: isMail, code};
    $("#fo").hidden = false; toast(isMail ? "OTP sent to the email address." : "OTP sent by SMS.");
  });
  $("#fc").onclick = e => act(e.target, async () => {
    const token = f.otp.value.trim(), pw = f.pw.value, pw2 = f.pw2.value;
    if (!ctx || !token) { toast("Type the OTP first.", true); return; }
    if (pw.length < 6) { toast("Password must be at least 6 characters.", true); return; }
    if (pw !== pw2) { toast("The two passwords do not match.", true); return; }
    const r = await ctx.tmp.auth.verifyOtp({...ctx.cred, token, type: ctx.mail ? "email" : "sms"});
    if (r.error || !r.data.user) { toast("The OTP is wrong or has expired.", true); return; }
    const u = await ctx.tmp.rpc("reset_id_password", {p_code: ctx.code, p_password: pw});
    if (u.error) { toast(u.error.message, true); return; }
    await ctx.tmp.auth.signOut();
    toast("Password changed. Please log in with your User ID and new password.");
    authView("login");
  });
}

/* registration form
   mode "public": public Sign Up page, the sponsor ID is typed and the side is chosen under the sponsor
   mode "slot": opened from a vacant place in Genealogy; the person registering (for example the leader) types any sponsor ID,
   the placement ID is the tapped place (only the ID is shown) and the side is taken from that place */
function regHtml(c) {
  const slot = c.mode === "slot";
  const sponsorField = slot
    ? idField("sp", "Sponsor ID")
    : idField("sp", "Sponsor ID", true, idRest(c.sponsor));
  const placeField = slot
    ? `<label>Placement ID<input name="pa" value="${esc(c.pre.parent)}" readonly></label><input type="hidden" name="side" value="${esc(c.pre.side)}">`
    : `<label>Side under your sponsor<select name="side"><option value="L">Left</option><option value="R">Right</option></select></label>`;
  return `<form id="rf" class="card">
    <label>Full name<input name="name" required autocomplete="off"></label>
    <label>Mobile number<input name="mobile" inputmode="tel" required autocomplete="off"></label>
    <label>Email address (optional)<input name="email" type="email" autocomplete="off"></label>
    ${sponsorField}
    ${placeField}
    ${pwf("pw", "New password", "new-password")}${pwf("pw2", "Confirm password", "new-password")}
    <label>Verification<select name="otpm"><option value="" disabled selected>Enter OTP</option><option value="email">Email OTP</option><option value="sms">SMS OTP</option></select></label>
    ${consentBox()}
    <button class="btn" type="button" id="so" disabled>Send OTP</button>
    <div id="ob" hidden><label style="margin-top:14px">Type OTP<input name="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="10"></label><button class="btn gold" type="button" id="co" disabled>Confirm OTP</button></div></form>`;
}
function regLogic(c) {
  const f = $("#rf"); let ctx = null;
  f.consent.onchange = () => { $("#so").disabled = $("#co").disabled = !f.consent.checked; };
  /* removes the login made by a registration attempt that did not finish, so nothing is left behind */
  const dropAttempt = async x => {
    if (!x) return;
    try { await x.tmp.rpc("cleanup_failed_signup"); } catch (_) {}
    try { await x.tmp.auth.signOut(); } catch (_) {}
  };
  $("#so").onclick = e => act(e.target, async () => {
    if (!f.consent.checked || !f.reportValidity()) return;
    const d = Object.fromEntries(new FormData(f)), sp = fullId(d.sp), m = d.otpm, email = (d.email || "").trim(), mob = String(d.mobile).replace(/\D/g, "");
    if (d.pw !== d.pw2) { toast("The two passwords do not match.", true); return; }
    if (!m) { toast("Choose Email OTP or SMS OTP.", true); return; }
    if (m === "email" && !email) { toast("Enter an email address to get an email OTP.", true); return; }
    if (mob.length < 10) { toast("Enter a valid mobile number.", true); return; }
    if (!(await call(sb.rpc("check_sponsor", {p_code: sp})))) { toast("Sponsor ID not found. Check it or contact the company.", true); return; }
    /* only members whose registration fully succeeded count as already registered */
    const st = await call(sb.rpc("contact_status", {p_email: email, p_mobile: mob}));
    if (st === "full") { toast("This email or mobile already has 3 IDs.", true); return; }
    if (st === "conflict") { toast("This email or mobile belongs to another member.", true); return; }
    if (st !== "new") { toast("This email or mobile number already has an ID.", true); return; }
    /* free this email or mobile from any earlier attempt that did not finish */
    await dropAttempt(ctx); ctx = null;
    try { await sb.rpc("release_contact", {p_email: email, p_mobile: mob}); } catch (_) {}
    const tmp = supabase.createClient(SB_URL, SB_KEY, {auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false}});
    const cred = m === "email" ? {email} : {phone: "+91" + mob.slice(-10)}, side = d.side;
    const parent = c.mode === "public" ? null : fullId(d.pa);
    const {data, error} = await tmp.auth.signUp({...cred, password: d.pw, options: {data: {full_name: d.name.trim(), mobile: mob}}});
    if (error) { toast(error.message, true); return; }
    if (!data.user || data.user.identities?.length === 0) { toast("This email or mobile number is already registered.", true); return; }
    if (data.session) {
      await dropAttempt({tmp});
      toast("OTP verification is switched off on the server. Please contact the company.", true); return;
    }
    ctx = {tmp, cred, m, side, sp, d, mob, email, parent};
    $("#ob").hidden = false; toast(m === "email" ? "OTP sent to the email address." : "OTP sent by SMS.");
  });
  $("#co").onclick = e => act(e.target, async () => {
    const token = f.otp.value.trim();
    if (!f.consent.checked) return;
    if (!ctx || !token) { toast("Type the OTP first.", true); return; }
    let r = await ctx.tmp.auth.verifyOtp({...ctx.cred, token, type: ctx.m === "email" ? "signup" : "sms"});
    if (r.error && ctx.m === "email") r = await ctx.tmp.auth.verifyOtp({...ctx.cred, token, type: "email"});
    if (r.error || !r.data.user) { toast("The OTP is wrong or has expired." + (r.error ? " (" + r.error.message + ")" : ""), true); return; }
    /* register_member creates the Main ID and its Left and Right Child IDs in order; only an activated sponsor is allowed */
    let reg;
    try {
      reg = await ctx.tmp.rpc("register_member", {
        p_name: ctx.d.name.trim(),
        p_mobile: ctx.mob,
        p_email: ctx.email || null,
        p_sponsor: ctx.sp,
        p_parent: ctx.parent,
        p_position: ctx.side
      });
    } catch (ex) {
      reg = {error: {message: ex && ex.message ? ex.message : "Network problem"}};
    }
    if (reg.error) {
      /* registration failed: delete the new login so the email or mobile stays free */
      await dropAttempt(ctx); ctx = null;
      $("#ob").hidden = true; f.otp.value = "";
      toast("Registration failed: " + reg.error.message + ". Please check the details and try again.", true);
      return;
    }
    await ctx.tmp.rpc("record_consent", {p_version: APP_VERSION});
    await c.done(reg.data, ctx);
  });
}
const okCard = (code, note, btn) => `<div class="card ctr"><h2 class="pos">Registration successful</h2><p class="note">Member ID</p><p class="id" style="font-size:1.6rem">${idHtml(code)}</p><p class="note">${note}</p>${btn || ""}</div>`;
function regView() {
  app.innerHTML = `<main class="auth"><button class="link back" id="bk">Back</button><h2 style="font-size:1.6rem;margin:6px 0 12px">New member registration</h2>${regHtml({mode: "public", sponsor: new URLSearchParams(location.search).get("sp") || ""})}<button class="link" id="sw">I already have an account</button></main>`;
  $("#bk").onclick = welcomeView; $("#sw").onclick = () => authView("login");
  regLogic({mode: "public", done: async (code, ctx) => {
    await ctx.tmp.auth.signOut();
    markBusiness();
    $("#rf").outerHTML = okCard(code, "Use this User ID and your password to log in.", '<button class="btn" id="gl">Go to login</button>');
    $("#gl").onclick = () => authView("login");
  }});
}

/* ---------- after sign in ---------- */
async function loadMe() {
  const {data: {user}} = await sb.auth.getUser();
  if (!user) return welcomeView();
  /* a staff login has no member profile: it opens the Founder Administration tiles that were given to him */
  const sa = (await sb.rpc("my_staff_access")).data;
  if (sa && sa.staff_id) return loadStaff(user, sa);
  staffInfo = null;
  const m = await fetchMe(user);
  if (!m) { toast("Your member profile was not found. Please contact the company.", true); await sb.auth.signOut(); return welcomeView(); }
  me = m; markBusiness(); await loadSettings();
  if (me.status === "blocked" || me.status === "suspended") return gate("Account " + me.status, "Please contact the company help line.");
  authUser = user;
  watchPending();
  isAdmin = (await sb.rpc("is_admin")).data === true;
  page = "portal"; hist = [];
  render();
}

/* staff: no member menu, only the tiles that the founder allowed */
let staffCheckedAt = 0, staffChecking = false;
async function loadStaff(user, s) {
  if (!s.is_active) {
    staffInfo = null;
    toast("Your staff access has been stopped. Please contact the company.", true);
    await sb.auth.signOut();
    return welcomeView();
  }
  await loadSettings();
  staffInfo = s; staffCheckedAt = Date.now(); markBusiness();
  me = {user_id: s.staff_id, member_code: s.staff_id, full_name: s.full_name, id_type: "staff", status: "active"};
  authUser = user; isAdmin = false;
  page = "fa"; faPath = []; hist = [];
  render();
}
/* checked on every page change: an Inactive staff is logged out at once, changed tiles apply at once */
async function staffRecheck() {
  if (!staffInfo || staffChecking || Date.now() - staffCheckedAt < 10000) return;
  staffChecking = true;
  try {
    const {data, error} = await sb.rpc("my_staff_access");
    if (error) {
      if (error.code === "PGRST301" || /jwt|token|session/i.test(error.message || "")) { toast("Please log in again.", true); await logout(); }
      return;
    }
    staffCheckedAt = Date.now();
    if (!data || !data.is_active) { toast("Your staff access has been stopped.", true); await logout(); return; }
    staffInfo = data;
  } finally { staffChecking = false; }
}
function gate(title, text, again) {
  app.innerHTML = `<main class="auth"><h1>${esc(title)}</h1><p class="mut">${esc(text)}</p>
  ${again ? '<button class="btn" id="ag">Check again</button>' : ""}<button class="link" id="lo">Log out</button></main>`;
  $("#lo").onclick = logout;
  if (again) $("#ag").onclick = () => loadMe();
}
async function logout() { await sb.auth.signOut(); me = null; staffInfo = null; isAdmin = false; page = "portal"; hist = []; welcomeView(); }

/* not-yet-active members use the whole portal; a small bar on every page lets them activate with their pin */
let pendingWatch = false;
function openActivate() {
  const m = document.createElement("div"); m.className = "modal";
  m.innerHTML = `<div class="sheet" style="text-align:left"><h2>Activate your ID</h2>
  <p class="mut">Enter the secret pin you received from the company or your team leader.</p>
  <form id="af">${pwf("pin", "Activation pin", "off", 1)}<button class="btn">Activate</button></form>
  <button class="link" id="ac" type="button">Cancel</button></div>`;
  document.body.appendChild(m);
  $("#ac", m).onclick = () => m.remove();
  $("#af", m).onsubmit = e => {
    e.preventDefault();
    const pin = new FormData(e.target).get("pin");
    act($(".btn", m), async () => {
      await call(sb.rpc("activate_with_pin", {p_pin: pin}));
      m.remove(); toast("Your ID is active."); await loadMe();
    });
  };
}
function pendingBar() {
  if (!me || me.status !== "pending" || $("#pb")) return;
  const v = $("#v");
  if (!v || !$("nav")) return;
  const b = document.createElement("div");
  b.id = "pb"; b.className = "card";
  b.style.cssText = "width:calc(100% - 32px);max-width:528px;margin:8px auto 0;display:flex;align-items:center;justify-content:space-between;gap:10px";
  b.innerHTML = '<span class="note" style="margin:0">Your ID is not active yet.</span><button class="link" id="pbb" style="padding:0" type="button">Activate with pin</button>';
  v.before(b);
  $("#pbb").onclick = openActivate;
}
function watchPending() {
  if (!pendingWatch) { pendingWatch = true; new MutationObserver(pendingBar).observe(app, {childList: true}); }
}

/* kept only as a safe entry point: opens the normal portal (the activation bar is shown inside it) */
async function activateView() {
  const {data: {user}} = await sb.auth.getUser();
  if (!user) return welcomeView();
  authUser = user;
  isAdmin = (await sb.rpc("is_admin")).data === true;
  watchPending();
  page = "portal"; hist = [];
  render();
                          }
