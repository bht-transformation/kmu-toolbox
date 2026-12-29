/* Derselbe MQTT-Transport wie bei der Stimmungsampel. Der Beamer öffnet
   einen Raum, der erste verbundene Browser übernimmt die Moderation.
   Keine gespeicherten MQTT-Nachrichten. Der Code bleibt auf den Geräten. */
window.BoosterSync = (() => {
  const brokers = [
    "wss://broker.hivemq.com:8884/mqtt",
    "wss://broker.emqx.io:8084/mqtt"
  ];
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const local = new URLSearchParams(location.search).get("local") === "1";
  const random = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => alphabet[x % 32]).join("");
  const valid = code => /^[AB][A-HJ-NP-Z2-9]{7}$/.test(code);
  const makeCode = previous => alphabet[previous ? (alphabet.indexOf(previous[0]) + 1) % brokers.length : 0] + random(7);

  function open(code, host, onReady, receive) {
    const incoming = host ? "in" : "out";
    const outgoing = host ? "out" : "in";
    if (local) {
      const channel = new BroadcastChannel("kmu-booster/" + code);
      channel.onmessage = e => { if (e.data.to === incoming) receive(e.data.msg); };
      queueMicrotask(() => onReady(true));
      return {
        send(msg) { channel.postMessage({to:outgoing, msg}); },
        close() { channel.close(); }
      };
    }

    // Getrennte Ableitungen für öffentlichen Kanalnamen und Nachrichtenschlüssel.
    // Wer den kurzen Raumcode kennt, kann in die Sitzung. Keine sensiblen Daten senden.
    let client, key, topic, closed = false;
    const bytes = new TextEncoder();
    const prefix = "kmu-toolbox/booster/v1/";
    const digest = label => crypto.subtle.digest("SHA-256", bytes.encode(prefix + label + code));
    async function connect() {
      const id = new Uint8Array(await digest("room/"));
      topic = prefix + Array.from(id, b => b.toString(16).padStart(2, "0")).join("") + "/";
      key = await crypto.subtle.importKey("raw", await digest("message/"), "AES-GCM", false, ["encrypt","decrypt"]);
      if (closed) return;
      client = mqtt.connect(brokers[alphabet.indexOf(code[0])], {
        clientId:"bb_" + random(14), clean:true, reconnectPeriod:2500, connectTimeout:7000,
        keepalive:20, resubscribe:false, queueQoSZero:false
      });
      client.on("connect", () => {
        client.subscribe(topic + incoming, {qos:1}, (err, grants) => {
          if (!closed) onReady(!err && grants?.[0]?.qos < 128);
        });
      });
      client.on("message", async (name, data, packet) => {
        if (closed || name !== topic + incoming || packet.retain || data.length > 1024) return;
        try {
          const decoded = await crypto.subtle.decrypt({
            name:"AES-GCM", iv:data.subarray(0,12), additionalData:bytes.encode(incoming)
          }, key, data.subarray(12));
          const msg = JSON.parse(new TextDecoder().decode(decoded));
          if (!closed && msg && typeof msg === "object") receive(msg);
        } catch { /* Fremde Nachrichten ignorieren. */ }
      });
      for (const event of ["offline","error","close"]) {
        client.on(event, () => { if (!closed) onReady(false); });
      }
    }
    connect().catch(() => { if (!closed) onReady(false); });
    return {
      async send(msg) {
        if (!client?.connected || closed) return;
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const cipher = await crypto.subtle.encrypt({
          name:"AES-GCM", iv, additionalData:bytes.encode(outgoing)
        }, key, bytes.encode(JSON.stringify(msg)));
        const data = new Uint8Array(iv.length + cipher.byteLength);
        data.set(iv);
        data.set(new Uint8Array(cipher), iv.length);
        if (!closed && client.connected) client.publish(topic + outgoing, data, {qos:1, retain:false});
      },
      close() {
        closed = true;
        client?.end(true);
      }
    };
  }
  return {open, local, valid, makeCode, random};
})();
