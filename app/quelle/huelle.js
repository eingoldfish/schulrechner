/** Verbindet die Web-App mit ihrer Umgebung: Android-Hülle oder Browser. Die Oberfläche selbst weiß davon nichts. */
(() => {
  const huelle = window.Capacitor?.Plugins?.Huelle;
  if (huelle) {
    // Statusleiste und Startfarbe folgen der Farbe der Oberfläche.
    const meta = document.querySelector('meta[name="theme-color"]');
    const melde = () => huelle.farbe({ farbe: meta.content });
    if (meta) { new MutationObserver(melde).observe(meta, { attributes: true, attributeFilter: ["content"] }); melde(); }
    // Zurück-Taste: erst ein offenes Fenster schließen, sonst geht die App in den Hintergrund.
    window.zurueck = () => {
      const offen = [...document.querySelectorAll("dialog[open]")].pop();
      if (!offen) return false;
      offen.close();
      return true;
    };
  } else if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
