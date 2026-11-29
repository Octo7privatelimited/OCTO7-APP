/* OCTO7 - "My IDs" add-on.
   Loaded AFTER the main script of index.html:  <script src="ids.js"></script>
   One person can have up to 3 IDs (Main, Left, Right). Switch between IDs easily. */
(() => {
  ICO.idcard = '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><path d="M5 16c.6-1.5 1.8-2 3-2s2.4.5 3 2M14 10h5M14 14h4"/>';
  MENU.splice(MENU.length - 1, 0, ["idcard", "My IDs", "myids"]);
  PAGES.myids = {t: "My IDs", f: myids};

  async function switchToId(code) {
    const {data: m, error} = await sb.from("members").select("*").eq("user_id", code).maybeSingle();
    if (error || !m) { toast("Could not switch ID.", true); return; }
    const {data: p} = await sb.from("member_profiles").select("*").eq("user_id", m.user_id).maybeSingle();
    const st = m.status !== "Active" ? m.status.toLowerCase() : (m.is_activated ? "active" : "pending");
    me = {...(p || {}), ...m, id: authUser.id, member_code: m.user_id, status: st};
    toast("Switched to " + code);
    go("portal");
  }

  async function myids() {
    const ids = await call(sb.rpc("my_ids"));
    $("#v").innerHTML = `<div class="card"><h2>Your IDs</h2>
      <p class="note">One account has 3 IDs (Main, Left, Right). Tap Switch on any ID to view its portal and wallet.</p>
      ${(ids || []).map(x => {
        const cur = x.member_code === me.member_code;
        return `<div class="row"><span><b>${esc(x.member_code)}</b>${cur ? ' <span class="tag">Current</span>' : ""}<br><span class="note">${x.is_main ? "Main ID" : "Child ID"}${x.parent_code ? ", under " + esc(x.parent_code) + " (" + (x.side === "L" ? "left" : "right") + ")" : ""}</span></span>${cur ? "" : `<button class="btn ghost sw-id" data-c="${esc(x.member_code)}" style="width:auto;padding:6px 12px">Switch</button>`}</div>`;
      }).join("")}</div>`;

    $("#v").querySelectorAll(".sw-id").forEach(b => {
      b.onclick = () => act(b, () => switchToId(b.dataset.c));
    });
  }
})();
