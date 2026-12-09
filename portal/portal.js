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

  // Current local date and time, formatted for a datetime-local field.
  function nowLocal() {
    var d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }

  // ---- Photos (private Supabase Storage bucket) ----
  var BUCKET = 'inspection-photos';
  var MAX_PHOTOS = 10;

  // Shrink big phone photos before upload to save storage and time.
  function resizeImage(file, maxSide) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (blob) { resolve(blob || file); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  async function removePhotos(paths) {
    if (!paths || !paths.length) return;
    try { await sb.storage.from(BUCKET).remove(paths); } catch (e) { console.error(e); }
  }

  // Uploads the chosen photos into the user's own folder and returns their paths.
  async function uploadPhotos(files, userId) {
    if (files.length > MAX_PHOTOS) throw new Error('Please choose up to ' + MAX_PHOTOS + ' photos.');
    var paths = [];
    for (var i = 0; i < files.length; i++) {
      var blob = await resizeImage(files[i], 1600);
      var type = blob.type || files[i].type || 'image/jpeg';
      var ext = type === 'image/jpeg' ? 'jpg' : (type.split('/')[1] || 'jpg');
      var path = userId + '/' + Date.now() + '-' + i + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
      var r = await sb.storage.from(BUCKET).upload(path, blob, { contentType: type, upsert: false });
      if (r.error) {
        await removePhotos(paths);
        throw new Error('Photo upload failed: ' + r.error.message);
      }
      paths.push(path);
    }
    return paths;
  }

  // Shows thumbnails for the given photo paths (links open the full photo).
  async function renderPhotos(container, paths) {
    var r = await sb.storage.from(BUCKET).createSignedUrls(paths, 3600);
    if (r.error || !r.data) {
      container.innerHTML = '<p class="muted">Could not load photos.</p>';
      return;
    }
    var shown = r.data.filter(function (x) { return x.signedUrl; });
    if (!shown.length) {
      container.innerHTML = '<p class="muted">Could not load photos.</p>';
      return;
    }
    container.innerHTML = '<div class="photo-grid">' + shown.map(function (x) {
      return '<a href="' + esc(x.signedUrl) + '" target="_blank" rel="noopener">' +
        '<img src="' + esc(x.signedUrl) + '" alt="Inspection photo" loading="lazy"></a>';
    }).join('') + '</div>';
  }

  // Shows "3 photos selected" under a file picker.
  function bindPhotoInput(input, label) {
    input.addEventListener('change', function () {
      var n = input.files.length;
      if (n > MAX_PHOTOS) label.textContent = 'Too many photos. Please choose up to ' + MAX_PHOTOS + '.';
      else label.textContent = n ? n + ' photo' + (n === 1 ? '' : 's') + ' selected' : '';
    });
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
    nowLocal: nowLocal,
    uploadPhotos: uploadPhotos,
    removePhotos: removePhotos,
    renderPhotos: renderPhotos,
    bindPhotoInput: bindPhotoInput,
    MAX_PHOTOS: MAX_PHOTOS,
    CHECKLIST: CHECKLIST,
    STATUS: STATUS
  };
})();
