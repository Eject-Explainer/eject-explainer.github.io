// Download links, live download count and release notes, all from GitHub's public API.
// Unauthenticated visitors get 60 requests an hour, so results are cached for 5 minutes.
(() => {
  // Show clean addresses: /index.html becomes /, /guide/index.html becomes /guide/
  if (location.protocol.startsWith("http") && location.pathname.endsWith("/index.html")) {
    history.replaceState(null, "", location.pathname.slice(0, -10) + location.search + location.hash);
  }

  const repo = "eject-explainer/eject-explainer";
  const video = document.getElementById("demo");
  if (video && matchMedia("(prefers-reduced-motion: reduce)").matches) {
    video.removeAttribute("autoplay");
    video.pause();
  }
  if (repo.startsWith("__") || !document.getElementById("count")) return; // preview, or guide page

  const KEY = "releases:" + repo, FIVE_MINUTES = 5 * 60 * 1000;
  const $ = id => document.getElementById(id);

  async function load() {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (cached && Date.now() - cached.at < FIVE_MINUTES - 5000) return cached;
    try {
      const all = [];
      for (let page = 1; page <= 5; page++) {
        const response = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100&page=${page}`);
        if (!response.ok) throw new Error(response.status);
        const batch = await response.json();
        all.push(...batch);
        if (batch.length < 100) break;
      }
      const data = { at: Date.now(), releases: all.filter(r => !r.draft) };
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
      return data;
    } catch {
      return cached; // show the last known numbers
    }
  }

  function show({ at, releases }) {
    if (!releases.length) return;
    const total = releases.flatMap(r => r.assets)
      .filter(a => /\.(exe|zip)$/i.test(a.name))
      .reduce((sum, a) => sum + a.download_count, 0);
    const time = new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    $("count").textContent = `${total.toLocaleString()} downloads, as of ${time}`;

    const latest = releases.find(r => !r.prerelease);
    if (latest) {
      for (const [id, pattern] of [["get-setup", /Setup.*\.exe$/], ["get-zip", /Portable.*\.zip$/]]) {
        const asset = latest.assets.find(a => pattern.test(a.name));
        if (asset) $(id).href = asset.browser_download_url;
      }
      $("version").textContent = `Version ${latest.tag_name.replace(/^v/, "")} for Windows 10 and 11. No administrator rights needed to install.`;
    }

    $("releases").replaceChildren(...releases.slice(0, 10).map(release => {
      const item = document.createElement("div");
      item.className = "release";
      const title = document.createElement("h3");
      title.textContent = `${release.tag_name} (${(release.published_at || "").slice(0, 10)})`;
      const notes = document.createElement("pre");
      notes.textContent = release.body || "No notes.";
      item.append(title, notes);
      return item;
    }));
  }

  const update = () => load().then(data => data && show(data));
  update();
  setInterval(() => { if (!document.hidden) update(); }, FIVE_MINUTES);
})();
