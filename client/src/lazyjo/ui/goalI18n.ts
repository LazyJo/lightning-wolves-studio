/* The release-goal texts in JAVEDA's 11 languages (Jo 2026-12-30). Only the goal bar + its pop-up speak them; the rest of the
   Universe stays English. Language = ?lang=, else the shop's pick (lw-merch-lang), else JAVEDA's (javeda.lang), else the phone.
   Own copy on purpose: the Universe never imports JAVEDA or shop code. Rows: [nl, fr, es, de, it, tr, ja, zh, tw, pt]. */
const ORDER = ["nl", "fr", "es", "de", "it", "tr", "ja", "zh", "tw", "pt"];
const OK = new Set(["en", ...ORDER]);

function pick(): string {
  try {
    const q = new URLSearchParams(location.search).get("lang");
    if (q && OK.has(q)) return q;
    for (const k of ["lw-merch-lang", "javeda.lang"]) { const v = localStorage.getItem(k); if (v && OK.has(v)) return v; }
  } catch { /* private mode */ }
  try {
    for (const l of navigator.languages?.length ? navigator.languages : [navigator.language || "en"]) {
      const x = String(l).toLowerCase();
      if (x.startsWith("zh")) return /hant|tw|hk|mo/.test(x) ? "tw" : "zh";
      const b = x.slice(0, 2); if (OK.has(b)) return b;
    }
  } catch { /* no navigator */ }
  return "en";
}
export const GOAL_LANG = pick();

const T: Record<string, string[]> = {
  "Make it public · together": ["Maak het publiek · samen", "Rendons-le public · ensemble", "Hagámoslo público · juntos", "Mach ihn öffentlich · gemeinsam", "Rendiamola pubblica · insieme", "Yayına al · birlikte", "公開しよう · みんなで", "公开发行 · 一起", "公開發行 · 一起", "Torna-a pública · juntos"],
  "Make it public, together": ["Samen maken we het publiek", "Rendons-le public, ensemble", "Hagámoslo público, juntos", "Machen wir ihn gemeinsam öffentlich", "Rendiamola pubblica, insieme", "Birlikte yayına alalım", "みんなで公開しよう", "一起让它公开发行", "一起讓它公開發行", "Vamos torná-la pública, juntos"],
  "Goal reached": ["Doel bereikt", "Objectif atteint", "Meta alcanzada", "Ziel erreicht", "Obiettivo raggiunto", "Hedefe ulaşıldı", "目標達成", "目标达成", "目標達成", "Objetivo alcançado"],
  "Make it public": ["Maak het publiek", "Rendons-le public", "Hazlo público", "Mach ihn öffentlich", "Rendila pubblica", "Yayına al", "公開しよう", "公开发行", "公開發行", "Torna-a pública"],
  "Going public": ["Komt uit", "Bientôt public", "Sale pronto", "Kommt raus", "Sta per uscire", "Yayına çıkıyor", "公開決定", "即将发行", "即將發行", "Vai sair"],
  "When {goal} people own a song, {title} comes out on Spotify, Apple Music and every streaming platform, and JAVEDA's Level {level} opens for everyone.": [
    "Als {goal} mensen een nummer hebben, komt {title} uit op Spotify, Apple Music en elk streamingplatform, en gaat JAVEDA's Level {level} voor iedereen open.",
    "Quand {goal} personnes possèdent un morceau, {title} sort sur Spotify, Apple Music et toutes les plateformes de streaming, et le niveau {level} de JAVEDA s'ouvre pour tout le monde.",
    "Cuando {goal} personas tengan una canción, {title} sale en Spotify, Apple Music y todas las plataformas de streaming, y el nivel {level} de JAVEDA se abre para todos.",
    "Wenn {goal} Leute einen Song besitzen, erscheint {title} auf Spotify, Apple Music und allen Streaming-Plattformen, und JAVEDAs Level {level} öffnet sich für alle.",
    "Quando {goal} persone avranno una canzone, {title} esce su Spotify, Apple Music e tutte le piattaforme di streaming, e il livello {level} di JAVEDA si apre per tutti.",
    "{goal} kişi bir şarkıya sahip olduğunda {title} Spotify, Apple Music ve tüm dijital platformlarda yayınlanır ve JAVEDA'nın {level}. seviyesi herkese açılır.",
    "{goal}人が曲を手に入れると、{title}がSpotify、Apple Musicほか全ての配信サービスで公開され、JAVEDAのレベル{level}がみんなに開放されます。",
    "当 {goal} 人拥有一首歌时，{title} 将在 Spotify、Apple Music 和所有流媒体平台上线，JAVEDA 的第 {level} 关也将向所有人开放。",
    "當 {goal} 人擁有一首歌時，{title} 將在 Spotify、Apple Music 和所有串流平台上架，JAVEDA 的第 {level} 關也將向所有人開放。",
    "Quando {goal} pessoas tiverem uma música, {title} sai no Spotify, Apple Music e em todas as plataformas de streaming, e o Nível {level} do JAVEDA abre para todos."],
  "You did it! {title} comes out on Spotify, Apple Music and every streaming platform soon, and JAVEDA's Level {level} opens for everyone.": [
    "Gelukt! {title} komt binnenkort uit op Spotify, Apple Music en elk streamingplatform, en JAVEDA's Level {level} gaat voor iedereen open.",
    "Vous l'avez fait ! {title} sort bientôt sur Spotify, Apple Music et toutes les plateformes de streaming, et le niveau {level} de JAVEDA s'ouvre pour tout le monde.",
    "¡Lo lograsteis! {title} sale pronto en Spotify, Apple Music y todas las plataformas de streaming, y el nivel {level} de JAVEDA se abre para todos.",
    "Geschafft! {title} erscheint bald auf Spotify, Apple Music und allen Streaming-Plattformen, und JAVEDAs Level {level} öffnet sich für alle.",
    "Ce l'avete fatta! {title} esce presto su Spotify, Apple Music e tutte le piattaforme di streaming, e il livello {level} di JAVEDA si apre per tutti.",
    "Başardınız! {title} yakında Spotify, Apple Music ve tüm dijital platformlarda yayınlanacak ve JAVEDA'nın {level}. seviyesi herkese açılıyor.",
    "やったね！{title}はまもなくSpotify、Apple Musicほか全ての配信サービスで公開され、JAVEDAのレベル{level}がみんなに開放されます。",
    "你们做到了！{title} 即将在 Spotify、Apple Music 和所有流媒体平台上线，JAVEDA 的第 {level} 关现在向所有人开放。",
    "你們做到了！{title} 即將在 Spotify、Apple Music 和所有串流平台上架，JAVEDA 的第 {level} 關現在向所有人開放。",
    "Conseguiram! {title} sai em breve no Spotify, Apple Music e em todas as plataformas de streaming, e o Nível {level} do JAVEDA abre para todos."],
  "Each buyer counts once. A merch order counts five times.": ["Elke koper telt één keer. Een merch-bestelling telt vijf keer.", "Chaque acheteur compte une fois. Une commande de merch compte cinq fois.", "Cada comprador cuenta una vez. Un pedido de merch cuenta cinco veces.", "Jeder Käufer zählt einmal. Eine Merch-Bestellung zählt fünfmal.", "Ogni acquirente conta una volta. Un ordine di merch conta cinque volte.", "Her alıcı bir kez sayılır. Bir merch siparişi beş kez sayılır.", "購入者は1人1回カウント。グッズの注文は5回分になります。", "每位买家计一次。一笔周边订单计五次。", "每位買家計一次。一筆周邊訂單計五次。", "Cada comprador conta uma vez. Uma encomenda de merch conta cinco vezes."],
  "Pick a song": ["Kies een nummer", "Choisis un morceau", "Elige una canción", "Song auswählen", "Scegli una canzone", "Şarkı seç", "曲を選ぶ", "选一首歌", "選一首歌", "Escolhe uma música"],
  "Merch": ["Merch", "Merch", "Merch", "Merch", "Merch", "Merch", "グッズ", "周边", "周邊", "Merch"],
  "Not now": ["Nu niet", "Pas maintenant", "Ahora no", "Jetzt nicht", "Non ora", "Şimdi değil", "今はいい", "以后再说", "以後再說", "Agora não"],
  "Yes!": ["Ja!", "Oui !", "¡Sí!", "Ja!", "Sì!", "Evet!", "やった！", "太好了！", "太好了！", "Sim!"],
  "supporters": ["supporters", "supporters", "fans", "Supporter", "sostenitori", "destekçi", "サポーター", "支持者", "支持者", "apoiantes"],
  "Close": ["Sluiten", "Fermer", "Cerrar", "Schließen", "Chiudi", "Kapat", "閉じる", "关闭", "關閉", "Fechar"],
  "How it works": ["Hoe het werkt", "Comment ça marche", "Cómo funciona", "So funktioniert's", "Come funziona", "Nasıl çalışır", "仕組み", "怎么运作", "怎麼運作", "Como funciona"],
  "{title}: {n} of {goal} supporters.": ["{title}: {n} van {goal} supporters.", "{title} : {n} sur {goal} supporters.", "{title}: {n} de {goal} fans.", "{title}: {n} von {goal} Supportern.", "{title}: {n} su {goal} sostenitori.", "{title}: {goal} destekçiden {n}.", "{title}：{goal}人中{n}人のサポーター。", "{title}：{n}/{goal} 位支持者。", "{title}：{n}/{goal} 位支持者。", "{title}: {n} de {goal} apoiantes."],
};

/** t("English sentence", {vars}) -> this device's language; a sentence not in the table stays English. */
export function gt(en: string, v?: Record<string, string | number>): string {
  const i = ORDER.indexOf(GOAL_LANG);
  let s = (i >= 0 && T[en]?.[i]) || en;
  if (v) for (const k in v) s = s.split(`{${k}}`).join(String(v[k]));
  return s;
}
