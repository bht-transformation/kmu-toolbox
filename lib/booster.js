(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const {facts,rewards} = window.BOOSTER;
  const sync = window.BoosterSync;
  const embedded = new URLSearchParams(location.search).get("embed") === "1";
  const fmt = new Intl.NumberFormat("de-DE", {maximumFractionDigits:2});
  const percent = n => fmt.format(n) + " %";
  const empty = () => ({total:0, count:0, prizes:0});
  const validData = d => d && Number.isInteger(d.total) && d.total >= 0 && d.total <= 9999 &&
    Number.isInteger(d.count) && d.count >= 0 && d.count <= d.total &&
    Number.isInteger(d.prizes) && d.prizes >= 0 && d.prizes < 2 ** rewards.length;

  // Die URL enthält nur beim Scannen den Code. Die laufende Runde gehört
  // zu diesem Browsertab, auch nach einem Neuladen.
  const key = history.state?.booster || ("kmu-booster:" + sync.random(12));
  history.replaceState({booster:key}, "", location.href);
  function remember() {
    try {
      if (round) sessionStorage.setItem(key, JSON.stringify(round));
      else sessionStorage.removeItem(key);
    } catch { /* Der Livebetrieb funktioniert auch ohne Sitzungsspeicher. */ }
  }
  let round = null, link = null, ready = false, lastSeen = 0, started = 0, problem = "";
  let lastBoard = "", previousFact = -1, previousPrizes = 0;
  let initialized = false, celebration;
  const isPhone = () => round?.mode === "phone";
  const live = () => ready && Date.now() - lastSeen < 14000;
  const status = (text, on = false) => {
    if ($("status").textContent !== text) $("status").textContent = text;
    $("status").classList.toggle("on", on);
  };

  function showFact(index) {
    if (previousFact === index) return;
    const [at,title,copy,source,url] = facts[index];
    $("threshold").textContent = at ? percent(at) : "Los geht’s!";
    $("headline").textContent = title;
    $("story").replaceChildren();
    copy.split("*").forEach((part,i) => {
      if (i % 2 === 0) $("story").append(part);
      else {
        const strong = document.createElement("strong");
        strong.textContent = part;
        $("story").append(strong);
      }
    });
    $("source").hidden = !url;
    $("source").textContent = url ? "Quelle · " + source + " ↗" : "";
    if (url) $("source").href = url;
    else $("source").removeAttribute("href");
    $("fact").classList.remove("fresh");
    if (index > previousFact) requestAnimationFrame(() => $("fact").classList.add("fresh"));
    previousFact = index;
  }

  function displayData(d) {
    if (!d.total) return;
    const fingerprint = JSON.stringify([round.mode,d.total,d.count,d.prizes]);
    if (lastBoard === fingerprint) return;
    lastBoard = fingerprint;
    const level = 100 * d.count / d.total;
    // Schwellen vor der Rundung des Anzeigewerts in Hundertstelprozent prüfen.
    const reached = at => d.count * 10000 >= Math.round(at * 100) * d.total;
    const complete = d.count === d.total;
    const numbers = d.count + " von " + d.total;
    $("phoneCount").textContent = numbers;
    $("phonePercent").textContent = percent(level) + " beteiligt";
    $("minus").disabled = d.count === 0;
    $("plus").disabled = complete;
    $("reset").disabled = d.count === 0;
    $("prizes").replaceChildren();
    $("prizes").hidden = !d.prizes;
    let won = 0, latest = "", next = "";
    rewards.forEach(([at,title],i) => {
      const bit = 1 << i;
      if (!(d.prizes & bit)) return;
      const item = document.createElement("span");
      if (reached(at)) {
        won |= bit;
        item.className = "won" + (previousPrizes & bit ? "" : " fresh");
        item.textContent = "✓ " + percent(at) + " · " + title;
        latest = "✓ Freigeschaltet · " + title;
      } else {
        item.textContent = percent(at) + " · " + title;
        if (!next) next = "Ab " + item.textContent;
      }
      $("prizes").append(item);
    });
    const unlocked = won & ~previousPrizes;
    previousPrizes = won;
    $("phonePrize").textContent = latest || next;
    $("phonePrize").classList.toggle("earned",!!latest);
    if (isPhone()) return;

    $("percent").textContent = percent(level);
    $("numbers").textContent = numbers + (d.total === 1 ? " Person" : " Personen");
    $("verb").textContent = (d.count === 1 ? "hat" : "haben") + " sich beteiligt.";
    $("progress").style.setProperty("--level", level + "%");
    $("progress").setAttribute("aria-valuenow", level.toFixed(2));
    $("progress").setAttribute("aria-valuetext", numbers + " · " + percent(level));
    $("board").classList.toggle("complete",complete);
    let index = 0;
    while (index + 1 < facts.length && reached(facts[index + 1][0])) index++;
    showFact(index);
    $("prompt").hidden = index === 0 || complete;
    if (unlocked && d.count > 0) {
      clearTimeout(celebration);
      $("achievement").textContent = latest;
      $("achievement").hidden = false;
      celebration = setTimeout(() => { $("achievement").hidden = true; },6500);
    } else if ($("achievement").textContent !== latest) {
      $("achievement").hidden = true;
    }
  }

  function pairing() {
    const url = new URL(location.href);
    url.search = sync.local ? "?local=1" : "";
    url.hash = "handy=" + round.code;
    $("code").textContent = round.code;
    const testOnly = sync.local || url.protocol === "file:" || ["localhost","127.0.0.1","[::1]"].includes(url.hostname);
    $("pairText").textContent = testOnly
      ? "Öffne den Booster in einem zweiten Tab und gib dort den Code ein."
      : "Scanne als Moderation den QR-Code oder öffne den Beteiligungsbooster am Handy und gib den Code ein.";
    $("pairHint").textContent = sync.local ? "Testmodus · nur in diesem Browser."
      : testOnly ? "Lokale Vorschau · für den QR-Code am Handy die veröffentlichte Seite öffnen."
      : "Nur für die Moderation. Kopple dein Handy am besten vor der Sitzung.";
    $("qr").hidden = testOnly;
    if (!testOnly) {
      const qr = qrcode(0,"M");
      qr.addData(url.toString());
      qr.make();
      $("qr").innerHTML = qr.createSvgTag({cellSize:4,margin:0,scalable:true});
    }
  }

  function render() {
    $("start").hidden = !!round;
    $("session").hidden = !round;
    if (!round) return;
    const phone = isPhone(), solo = round.mode === "solo", host = round.mode === "host";
    const pairingNow = host && !round.owner;
    const waiting = !pairingNow && (phone && !initialized || !round.data.total);
    const slow = Date.now() - started > 9000;
    const pending = phone && round.rev > round.confirmed;
    $("session").classList.toggle("solo",solo);
    $("pair").hidden = !pairingNow;
    $("wait").hidden = !waiting;
    $("board").hidden = phone || pairingNow || waiting;
    $("controls").hidden = host || waiting;
    $("configure").hidden = host || (phone && !initialized);
    $("manual").hidden = !host || pairingNow;
    $("switch").hidden = phone || pairingNow;
    $("switch").textContent = solo ? "Handy verbinden" : "Handy wechseln";
    $("full").hidden = phone || !document.fullscreenEnabled;
    $("end").textContent = phone ? "Zurück" : "Beenden";
    $("changeServer").hidden = sync.local;
    $("code").hidden = !ready;
    if (pairingNow) {
      $("qr").hidden = !ready || $("qr").hidden;
      $("pairTitle").textContent = ready ? "Handy verbinden" : slow ? "Keine Verbindung" : "Verbinde mit dem Server …";
      if (!ready) {
        $("pairText").textContent = slow ? "Versuche den anderen Server oder zähle direkt auf diesem Gerät." : "Der Code für die Moderation erscheint gleich.";
        $("pairHint").textContent = "";
      }
    }
    if (waiting) {
      const joining = phone && !initialized;
      $("waitTitle").textContent = joining ? (problem || (slow ? "Kein Beamer gefunden" : "Verbinde mit dem Beamer …"))
        : host ? "Dein Handy ist verbunden!" : "Wie viele machen mit?";
      $("waitText").textContent = joining ? (problem ? "Geh zurück und verbinde dich mit einem neuen Code." :
        slow ? "Prüfe den Code und die Internetverbindung. Der Beamer muss geöffnet bleiben." : "Der Beamer muss geöffnet bleiben.")
        : host ? "Gib am Handy ein, wie viele Personen vor Ort sind." : "Trage die Zahl der Anwesenden ein.";
    }
    if (solo) status("Steuerung an diesem Gerät",true);
    else if (problem) status("Verbindung beendet");
    else if (pairingNow) status(ready ? "Warte auf die Moderation" : "Serververbindung wird aufgebaut …");
    else if (phone && !initialized) status("Code " + round.code);
    else if (!live()) status(phone ? "Offline · Änderungen warten auf den Beamer" : "Handy getrennt · Stand bleibt erhalten");
    else if (pending) status("Übertrage …");
    else status(phone ? "Mit Beamer verbunden" : "Handy verbunden",true);
    displayData(round.data);
  }

  // Nur die Moderation schreibt. Eine höhere Version ersetzt immer den ganzen
  // Stand. Damit zählen schnelle Klicks und wiederholte MQTT-Pakete genau einmal.
  function send() {
    if (!ready || !round || problem) return;
    if (isPhone()) {
      if (round.rev > round.confirmed) link.send({type:"set", id:round.owner, rev:round.rev, data:round.data});
      else link.send({type:"hello", id:round.owner});
    } else if (round.owner) {
      link.send({type:"state", id:round.owner, rev:round.rev, data:round.data});
    }
  }

  function receive(msg) {
    if (!round || problem || !msg || !/^[A-HJ-NP-Z2-9]{14}$/.test(msg.id)) return;
    const stateOK = Number.isSafeInteger(msg.rev) && msg.rev >= 0 && validData(msg.data);
    if (!isPhone()) {
      if (msg.type !== "hello" && !(msg.type === "set" && stateOK)) return;
      if (round.owner && round.owner !== msg.id) {
        link.send({type:"busy",id:msg.id});
        return;
      }
      if (!round.owner) {
        round.owner = msg.id;
        remember();
      }
      lastSeen = Date.now();
      if (msg.type === "set" && msg.rev > round.rev) {
        round.rev = msg.rev;
        round.data = msg.data;
        remember();
      }
      send();
    } else {
      if (msg.id !== round.owner) return;
      if (msg.type === "busy" || msg.type === "end") {
        problem = msg.type === "busy" ? "Schon mit einem Handy verbunden" : "Runde beendet";
        initialized = false;
        $("settings").close();
        link.close();
        render();
        return;
      }
      if (msg.type !== "state" || !stateOK) return;
      lastSeen = Date.now();
      if (msg.rev >= round.rev) {
        round.data = msg.data;
        round.rev = round.confirmed = msg.rev;
        remember();
      }
      const first = !initialized;
      initialized = true;
      if (first && !round.data.total) openSettings();
    }
    render();
  }

  function disconnect() {
    const old = link;
    if (old && round.mode === "host" && round.owner) {
      old.send({type:"end",id:round.owner});
      setTimeout(() => old.close(),500);
    } else old?.close();
    link = null;
    ready = initialized = false;
    lastSeen = 0;
    lastBoard = problem = "";
    previousFact = -1;
    previousPrizes = 0;
    clearTimeout(celebration);
    $("achievement").hidden = true;
  }

  function start(next) {
    disconnect();
    round = next;
    remember();
    started = Date.now();
    window.scrollTo(0,0);
    if (round && round.mode !== "solo") {
      const current = round;
      link = sync.open(round.code,!isPhone(),connected => {
        if (round !== current) return;
        ready = connected;
        if (ready && !isPhone() && !round.owner) pairing();
        send();
        render();
      }, msg => { if (round === current) receive(msg); });
    }
    render();
    if (round?.mode === "solo" && !round.data.total) openSettings();
  }
  function host(solo = false, previous = "") {
    start({mode:solo ? "solo" : "host", code:solo ? "" : sync.makeCode(previous),
      owner:"", rev:0, data:round?.data || empty()});
  }
  function join(code) {
    if (!sync.valid(code)) {
      $("joinError").textContent = "Bitte prüfe den achtstelligen Code vom Beamer.";
      return;
    }
    $("joinError").textContent = "";
    let owner = sync.random(14);
    try {
      // Nach „Zurück“ kann derselbe Tab die Steuerung wieder aufnehmen.
      const id = key + ":owner:" + code;
      owner = sessionStorage.getItem(id) || owner;
      sessionStorage.setItem(id, owner);
    } catch {}
    start({mode:"phone", code, owner, rev:0, confirmed:0, data:empty()});
  }
  function change(patch) {
    const next = {...round.data,...patch};
    if (!validData(next)) return;
    round.data = next;
    round.rev++;
    remember();
    render();
    send();
  }
  function quit() {
    if (isPhone()) {
      if (round.rev > round.confirmed && !confirm("Ungesendete Änderungen verwerfen?")) return;
    } else if (round.data.total && !confirm("Runde beenden und Stand löschen?")) return;
    if (document.fullscreenElement) document.exitFullscreen();
    if (location.hash) history.replaceState(history.state,"",location.pathname + location.search);
    $("inputCode").value = "";
    start(null);
  }

  rewards.forEach(([at,title],i) => {
    const label = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.value = 1 << i;
    const b = document.createElement("b");
    b.textContent = percent(at);
    label.append(box,b,title);
    $("options").append(label);
  });
  const boxes = Array.from($("options").querySelectorAll("input"));
  function openSettings() {
    const d = round.data;
    $("total").value = d.total || "";
    $("total").min = Math.max(1,d.count);
    $("minimum").textContent = d.count ? "Bereits beteiligt · " + d.count + (d.count === 1 ? " Person" : " Personen") : "";
    $("save").textContent = d.total ? "Speichern" : "Runde starten";
    boxes.forEach(box => box.checked = !!(d.prizes & Number(box.value)));
    $("settings").showModal();
  }
  $("setup").onsubmit = e => {
    e.preventDefault();
    const prizes = boxes.reduce((mask,box) => box.checked ? mask | Number(box.value) : mask,0);
    change({total:$("total").valueAsNumber,prizes});
    $("settings").close();
    $("plus").focus({preventScroll:true});
  };
  $("join").onsubmit = e => {
    e.preventDefault();
    join($("inputCode").value.toUpperCase().replace(/[\s-]/g,""));
  };
  $("cancel").onclick = () => $("settings").close();
  $("edit").onclick = $("configure").onclick = openSettings;
  $("launch").onclick = () => host();
  $("here").onclick = $("solo").onclick = () => host(true);
  $("manual").onclick = () => { if (confirm("Handy trennen und hier weiterzählen? Der Stand bleibt erhalten.")) host(true); };
  $("switch").onclick = () => {
    if (round.mode === "solo" || confirm("Neuen Code anzeigen und das bisherige Handy trennen? Der Stand bleibt erhalten.")) host(false,round.code);
  };
  $("changeServer").onclick = () => host(false,round.code);
  $("plus").onclick = () => change({count:round.data.count + 1});
  $("minus").onclick = () => change({count:round.data.count - 1});
  $("reset").onclick = () => { if (confirm("Zähler auf null setzen? Die Zahl der Anwesenden und die Auswahl der Belohnungen bleiben erhalten.")) change({count:0}); };
  $("end").onclick = quit;
  $("full").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  document.addEventListener("fullscreenchange", () => $("full").textContent = document.fullscreenElement ? "Vollbild verlassen" : "Vollbild");
  setInterval(() => {
    if (!round || round.mode === "solo" || problem) return;
    if (isPhone()) send();
    render();
  },3000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) send(); });

  window.addEventListener("hashchange", () => {
    const code = new URLSearchParams(location.hash.slice(1)).get("handy");
    if (sync.valid(code) && code !== round?.code) {
      $("settings").close();
      join(code);
    }
  });

  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(key)); } catch {}
  const scan = new URLSearchParams(location.hash.slice(1)).get("handy");
  if (validData(saved?.data) && (saved.mode === "solo" || sync.valid(saved.code)) && (!scan || scan === saved.code)) start(saved);
  else if (scan) join(scan);
  else if (embedded) host();
})();
