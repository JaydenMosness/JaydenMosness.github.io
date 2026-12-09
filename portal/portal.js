/* Shared helpers for the staff portal.
   Load after the Supabase script and config.js. */
(function () {
  var cfg = window.PORTAL_CONFIG;
  var sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY);

  // The inspection checklist. Add or rename items here.
  var CHECKLIST = [
    { key: 'turf', label: 'Turf, beds, and edging' },
    { key: 'trees', label: 'Trees and shrubs (health, pruning needs)' },
    { key: 'irrigation', label: 'Irrigation coverage and repairs' },
    { key: 'walkways', label: 'Walkways, lots, and drainage' },
    { key: 'snow', label: 'Snow and ice completion and safety' }
  ];

  var STATUS = { good: 'Good', attention: 'Needs attention', na: 'N/A' };
  var BADGE = { good: 'badge-good', attention: 'badge-attn', na: 'badge-na' };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtDate(iso) {
    try {
      return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
    } catch (e) {
      return iso;
    }
  }

  function badge(status) {
    return '<span class="badge ' + (BADGE[status] || 'badge-na') + '">' +
      esc(STATUS[status] || 'Not set') + '</span>';
  }

  function countAttention(results) {
    var r = results || {};
    return Object.keys(r).filter(function (k) {
      return r[k] && r[k].status === 'attention';
    }).length;
  }

  async function getProfile() {
    var s = await sb.auth.getSession();
    var session = s.data && s.data.session;
    if (!session) return null;
    var r = await sb.from('profiles')
      .select('id, full_name, email, role')
      .eq('id', session.user.id)
      .single();
    if (r.error) {
      console.error(r.error);
      return null;
    }
    return r.data;
  }

  function homeFor(profile) {
    return profile.role === 'owner' ? 'owner.html' : 'employee.html';
  }

  // Send people to the login page, or to the right page for their role.
  async function requireRole(role) {
    var p = await getProfile();
    if (!p) {
      window.location.replace('index.html');
      return null;
    }
    if (role && p.role !== role) {
      window.location.replace(homeFor(p));
      return null;
    }
    return p;
  }

  async function signOut() {
    await sb.auth.signOut();
    window.location.href = 'index.html';
  }

  window.Portal = {
    sb: sb,
    esc: esc,
    fmtDate: fmtDate,
    badge: badge,
    countAttention: countAttention,
    getProfile: getProfile,
    homeFor: homeFor,
    requireRole: requireRole,
    signOut: signOut,
    CHECKLIST: CHECKLIST,
    STATUS: STATUS
  };
})();
