// Gemeinsame Aktionen für die Steckbriefe auf der Startseite und im Meetingplaner.
window.TOOLBOX.toolActions = function toolActions(tool, newTab = false) {
  const analog = tool.art === "analog";
  const path = analog ? "pdf/" + tool.id + ".html" : tool.href;
  const local = new URLSearchParams(location.search).get("local") === "1";
  // Die öffentliche Seite teilen, ohne #Fragment, lokale Parameter oder Sitzungsdaten.
  const shareUrl = new URL(path, document.querySelector('link[rel="canonical"]').href);
  shareUrl.search = shareUrl.hash = "";

  const row = document.createElement("div");
  row.className = "pop-actions";
  const open = document.createElement("a");
  open.className = tool.soon ? "btn" : "btn primary";
  open.href = path + (local && !analog ? "?local=1" : "");
  open.textContent = tool.soon ? "Zur Vorschau" : analog ? "PDF öffnen" : "Tool starten";
  if (analog || newTab) {
    open.target = "_blank";
    open.rel = "noopener";
  }

  const share = document.createElement("button");
  share.type = "button";
  share.className = "btn share";
  share.title = "Link zu „" + tool.name + "“ kopieren";
  share.setAttribute("aria-label", "Teilen – " + share.title);
  share.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <g class="nodes"><path d="M8 10.5 16 6M8 13.5 16 18"/><circle cx="5" cy="12" r="3"/><circle cx="19" cy="4.5" r="3"/><circle cx="19" cy="19.5" r="3"/></g>
    <path class="tick" d="m4 12 5 5L20 6"/>
  </svg><span role="status">Teilen</span>`;
  const label = share.querySelector("span");
  let reset;
  share.onclick = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl.href);
    } catch {
      window.prompt("Link zum Kopieren", shareUrl.href);
      return;
    }
    clearTimeout(reset);
    share.classList.add("copied");
    label.textContent = "Kopiert";
    reset = setTimeout(() => {
      share.classList.remove("copied");
      label.textContent = "Teilen";
    }, 2200);
  };
  row.append(open, share);
  return row;
};
