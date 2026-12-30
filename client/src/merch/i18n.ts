import { useSyncExternalStore } from "react";

/* The merch shop in the visitor's language (Jo 2026-12-08: "like JAVEDA, a language translator for all people").
   Same languages as JAVEDA (Português = Portugal's, Jo 2026-12-30: "tu", telemóvel). The choice: this shop's own pick (lw-merch-lang), else the one picked in JAVEDA
   (javeda.lang, same site), else the phone's language, else English. The picker sits in the top bar; a pick re-draws the page
   (no reload, so the storm and the cart stay). t("English text", {vars}) looks the sentence up below; a sentence that isn't
   there stays English. Names (Lazy Jo, Stay Up, Poké-Monde, the giant words) are never translated. */

export const LANGS: [string, string][] = [["en", "English"], ["nl", "Nederlands"], ["fr", "Français"], ["es", "Español"], ["pt", "Português"], ["de", "Deutsch"],
  ["it", "Italiano"], ["tr", "Türkçe"], ["ja", "日本語"], ["zh", "简体中文"], ["tw", "繁體中文"]];
const ORDER = ["nl", "fr", "es", "de", "it", "tr", "ja", "zh", "tw", "pt"]; // pt last: new languages go at the end so the rows below keep their positions
export const SHORT: Record<string, string> = { ja: "日本語", zh: "简体", tw: "繁體" };
const LOCALES: Record<string, string> = { en: "en-IE", nl: "nl-BE", fr: "fr-BE", es: "es-ES", de: "de-DE", it: "it-IT", tr: "tr-TR", pt: "pt-PT", ja: "ja-JP", zh: "zh-CN", tw: "zh-TW" };
const KEY = "lw-merch-lang";
const ok = (s: string | null) => !!s && LANGS.some((l) => l[0] === s);
const fromPhone = () => {
  try {
    for (const l of navigator.languages?.length ? navigator.languages : [navigator.language || "en"]) {
      const x = String(l).toLowerCase(); if (x.startsWith("zh")) return /hant|tw|hk|mo/.test(x) ? "tw" : "zh";
      if (ok(x.slice(0, 2))) return x.slice(0, 2);
    }
  } catch { /* old browsers */ }
  return "en";
};
const pick = () => {
  try { const a = localStorage.getItem(KEY); if (ok(a)) return a!; const b = localStorage.getItem("javeda.lang"); if (ok(b)) return b!; } catch { /* private mode */ }
  return fromPhone();
};

let LANG = pick();
const subs = new Set<() => void>();
const mark = () => { try { document.documentElement.lang = ({ zh: "zh-Hans", tw: "zh-Hant" } as Record<string, string>)[LANG] || LANG; } catch { /* no DOM */ } };
mark();
export const lang = () => LANG;
export const locale = () => LOCALES[LANG] || "en-IE";
export function setLang(l: string) {
  if (!ok(l) || l === LANG) return;
  LANG = l; mark();
  try { localStorage.setItem(KEY, l); } catch { /* private mode */ }
  subs.forEach((f) => f());
}
/** re-draws the component (and everything under it) when the language changes */
export const useLang = () => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => LANG, () => LANG);

export function t(en: string, v?: Record<string, string | number>) {
  let s = en;
  if (LANG !== "en") { const row = T[en]; const x = row?.[ORDER.indexOf(LANG)]; if (x) s = x; }
  if (v) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
  return s;
}

/* ---- the sentences: [Nederlands, Français, Español, Deutsch, Italiano, Türkçe, 日本語, 简体中文, 繁體中文, Português] ---- */
const T: Record<string, string[]> = {
  // the picker
  "Language": ["Taal", "Langue", "Idioma", "Sprache", "Lingua", "Dil", "言語", "语言", "語言", "Idioma"],

  // the storm home
  "Locked": ["Op slot", "Verrouillé", "Bloqueado", "Gesperrt", "Bloccato", "Kilitli", "ロック中", "未解锁", "未解鎖", "Bloqueado"],
  "Enter ›": ["Binnen ›", "Entrer ›", "Entrar ›", "Rein ›", "Entra ›", "Gir ›", "入る ›", "进入 ›", "進入 ›", "Entrar ›"],
  "Lightning Wolves merch": ["Lightning Wolves merch", "Merch Lightning Wolves", "Merch de Lightning Wolves", "Lightning Wolves Merch", "Merch Lightning Wolves", "Lightning Wolves merch", "Lightning Wolves グッズ", "Lightning Wolves 周边", "Lightning Wolves 周邊", "Merch Lightning Wolves"],
  "Lightning Wolves merch: pick a wolf": ["Lightning Wolves merch: kies een wolf", "Merch Lightning Wolves : choisis un loup", "Merch de Lightning Wolves: elige un lobo", "Lightning Wolves Merch: wähl einen Wolf", "Merch Lightning Wolves: scegli un lupo", "Lightning Wolves merch: bir kurt seç", "Lightning Wolves グッズ：ウルフを選ぼう", "Lightning Wolves 周边：选一只狼", "Lightning Wolves 周邊：選一隻狼", "Merch Lightning Wolves: escolhe um lobo"],
  "Thunder sound on: turn off": ["Donder aan: zet uit", "Tonnerre activé : couper", "Trueno activado: apagar", "Donner an: ausschalten", "Tuono attivo: spegni", "Gök gürültüsü açık: kapat", "雷の音オン：オフにする", "雷声已开：关闭", "雷聲已開：關閉", "Som do trovão ligado: desligar"],
  "Thunder sound off: turn on": ["Donder uit: zet aan", "Tonnerre coupé : activer", "Trueno apagado: activar", "Donner aus: einschalten", "Tuono spento: accendi", "Gök gürültüsü kapalı: aç", "雷の音オフ：オンにする", "雷声已关：打开", "雷聲已關：打開", "Som do trovão desligado: ligar"],
  "Pick your wolf": ["Kies je wolf", "Choisis ton loup", "Elige tu lobo", "Wähl deinen Wolf", "Scegli il tuo lupo", "Kurdunu seç", "ウルフを選ぼう", "选你的狼", "選你的狼", "Escolhe o teu lobo"],
  "More wolves": ["Meer wolven", "Plus de loups", "Más lobos", "Mehr Wölfe", "Altri lupi", "Daha fazla kurt", "ほかのウルフ", "更多的狼", "更多的狼", "Mais lobos"],
  "Back to Lazy Jo": ["Terug naar Lazy Jo", "Retour à Lazy Jo", "Volver a Lazy Jo", "Zurück zu Lazy Jo", "Torna a Lazy Jo", "Lazy Jo’ya dön", "Lazy Jo に戻る", "回到 Lazy Jo", "回到 Lazy Jo", "Voltar ao Lazy Jo"],
  "{name}: open": ["{name}: open", "{name} : ouvert", "{name}: abierto", "{name}: offen", "{name}: aperto", "{name}: açık", "{name}：オープン", "{name}：已开放", "{name}：已開放", "{name}: aberto"],
  "{name}, locked": ["{name}, op slot", "{name}, verrouillé", "{name}, bloqueado", "{name}, gesperrt", "{name}, bloccato", "{name}, kilitli", "{name}、ロック中", "{name}，未解锁", "{name}，未解鎖", "{name}, bloqueado"],
  "A wolf, locked": ["Een wolf, op slot", "Un loup, verrouillé", "Un lobo, bloqueado", "Ein Wolf, gesperrt", "Un lupo, bloccato", "Bir kurt, kilitli", "ロック中のウルフ", "一只狼，未解锁", "一隻狼，未解鎖", "Um lobo, bloqueado"],
  "{name}: locked for now.": ["{name}: nog op slot.", "{name} : verrouillé pour l’instant.", "{name}: bloqueado por ahora.", "{name}: noch gesperrt.", "{name}: bloccato per ora.", "{name}: şimdilik kilitli.", "{name}：今はまだロック中。", "{name}：暂未解锁。", "{name}：暫未解鎖。", "{name}: bloqueado por agora."],
  "A new wolf: locked for now.": ["Een nieuwe wolf: nog op slot.", "Un nouveau loup : verrouillé pour l’instant.", "Un lobo nuevo: bloqueado por ahora.", "Ein neuer Wolf: noch gesperrt.", "Un nuovo lupo: bloccato per ora.", "Yeni bir kurt: şimdilik kilitli.", "新しいウルフ：今はまだロック中。", "一只新狼：暂未解锁。", "一隻新狼：暫未解鎖。", "Um lobo novo: bloqueado por agora."],
  "Notify me": ["Laat het me weten", "Préviens-moi", "Avísame", "Sag mir Bescheid", "Avvisami", "Haber ver", "お知らせを受け取る", "通知我", "通知我", "Avisa-me"],
  "Tell me when {name} drops": ["Laat me weten wanneer {name} dropt", "Préviens-moi quand {name} sort sa collection", "Avísame cuando {name} lance su colección", "Sag mir, wenn {name} droppt", "Avvisami quando esce {name}", "{name} çıkınca haber ver", "{name} の発売を知らせて", "{name} 上新时通知我", "{name} 上新時通知我", "Avisa-me quando {name} lançar a coleção"],
  "Tell me when this wolf drops": ["Laat me weten wanneer deze wolf dropt", "Préviens-moi quand ce loup sort sa collection", "Avísame cuando este lobo lance su colección", "Sag mir, wenn dieser Wolf droppt", "Avvisami quando esce questo lupo", "Bu kurt çıkınca haber ver", "このウルフの発売を知らせて", "这只狼上新时通知我", "這隻狼上新時通知我", "Avisa-me quando este lobo lançar a coleção"],
  "More wolves coming": ["Er komen meer wolven", "D’autres loups arrivent", "Llegan más lobos", "Mehr Wölfe kommen", "Altri lupi in arrivo", "Daha fazla kurt geliyor", "ほかのウルフも近日登場", "更多的狼即将到来", "更多的狼即將到來", "Vêm aí mais lobos"],
  "Tap a wolf": ["Tik op een wolf", "Touche un loup", "Toca un lobo", "Tipp auf einen Wolf", "Tocca un lupo", "Bir kurda dokun", "ウルフをタップ", "点一只狼", "點一隻狼", "Toca num lobo"],

  // the fan sign-ups
  "Yes, send me news from Lightning Wolves and Lazy Jo: new merch drops, music and shows. I can unsubscribe anytime.": [
    "Ja, stuur me nieuws van Lightning Wolves en Lazy Jo: nieuwe merch, muziek en shows. Ik kan me altijd afmelden.",
    "Oui, envoyez-moi les nouvelles de Lightning Wolves et Lazy Jo : nouveau merch, musique et concerts. Je peux me désinscrire à tout moment.",
    "Sí, enviadme noticias de Lightning Wolves y Lazy Jo: nuevo merch, música y conciertos. Puedo darme de baja cuando quiera.",
    "Ja, schickt mir News von Lightning Wolves und Lazy Jo: neues Merch, Musik und Shows. Ich kann mich jederzeit abmelden.",
    "Sì, mandatemi le novità di Lightning Wolves e Lazy Jo: nuovo merch, musica e concerti. Posso disiscrivermi quando voglio.",
    "Evet, Lightning Wolves ve Lazy Jo’dan haberler gönderin: yeni merch, müzik ve konserler. İstediğim zaman abonelikten çıkabilirim.",
    "はい、Lightning Wolves と Lazy Jo のお知らせ（新しいグッズ、音楽、ライブ）を受け取ります。いつでも配信停止できます。",
    "是的，给我发送 Lightning Wolves 和 Lazy Jo 的消息：新周边、音乐和演出。我可以随时退订。",
    "是的，給我發送 Lightning Wolves 和 Lazy Jo 的消息：新周邊、音樂和演出。我可以隨時退訂。",
    "Sim, enviem-me novidades dos Lightning Wolves e do Lazy Jo: merch novo, música e concertos. Posso cancelar a subscrição a qualquer momento."],
  "Tick the box so we can email you.": ["Vink het vakje aan zodat we je kunnen mailen.", "Coche la case pour qu’on puisse t’écrire.", "Marca la casilla para que podamos escribirte.", "Setz den Haken, damit wir dir schreiben dürfen.", "Spunta la casella così possiamo scriverti.", "Sana e-posta gönderebilmemiz için kutuyu işaretle.", "メールを送れるようにチェックを入れてください。", "勾选此框，我们才能给你发邮件。", "勾選此框，我們才能給你寄信。", "Marca a caixa para te podermos enviar e-mails."],
  "Couldn’t sign you up. Try again in a minute.": ["Aanmelden lukte niet. Probeer het zo opnieuw.", "L’inscription n’a pas marché. Réessaie dans une minute.", "No se pudo completar el registro. Inténtalo en un minuto.", "Anmeldung hat nicht geklappt. Versuch es gleich nochmal.", "Iscrizione non riuscita. Riprova tra un minuto.", "Kayıt olmadı. Bir dakika sonra tekrar dene.", "登録できませんでした。少ししてからもう一度お試しください。", "注册没有成功，请稍后再试。", "註冊沒有成功，請稍後再試。", "Não foi possível inscrever-te. Tenta outra vez daqui a um minuto."],
  "Couldn’t sign you up.": ["Aanmelden lukte niet.", "L’inscription n’a pas marché.", "No se pudo completar el registro.", "Anmeldung hat nicht geklappt.", "Iscrizione non riuscita.", "Kayıt olmadı.", "登録できませんでした。", "注册没有成功。", "註冊沒有成功。", "Não foi possível inscrever-te."],
  "You’re on the list": ["Je staat op de lijst", "Tu es sur la liste", "Estás en la lista", "Du stehst auf der Liste", "Sei nella lista", "Listedesin", "リストに登録されました", "你已在名单上", "你已在名單上", "Estás na lista"],
  "Check your inbox and tap the link to confirm. Already on the list? Then you’re set.": [
    "Check je inbox en tik op de link om te bevestigen. Stond je er al op? Dan is alles in orde.",
    "Regarde ta boîte mail et touche le lien pour confirmer. Déjà sur la liste ? Alors c’est bon.",
    "Mira tu correo y toca el enlace para confirmar. ¿Ya estabas en la lista? Entonces ya está.",
    "Schau in dein Postfach und tipp auf den Link zum Bestätigen. Schon auf der Liste? Dann passt alles.",
    "Controlla la posta e tocca il link per confermare. Eri già nella lista? Allora sei a posto.",
    "Gelen kutunu kontrol et ve onaylamak için bağlantıya dokun. Zaten listede misin? O zaman tamamsın.",
    "受信箱を確認して、リンクをタップして確定してください。すでに登録済みなら、そのままで大丈夫です。",
    "查看收件箱，点链接确认。已经在名单上？那就好了。",
    "查看收件匣，點連結確認。已經在名單上？那就好了。",
    "Vê a tua caixa de correio e toca no link para confirmar. Já estavas na lista? Então está tudo certo."],
  "Your email": ["Je e-mail", "Ton e-mail", "Tu correo", "Deine E-Mail", "La tua email", "E-posta adresin", "メールアドレス", "你的邮箱", "你的電子郵件", "O teu e-mail"],
  "Privacy": ["Privacy", "Confidentialité", "Privacidad", "Datenschutz", "Privacy", "Gizlilik", "プライバシー", "隐私", "隱私", "Privacidade"],
  "one email to confirm, unsubscribe in one click": ["één mail om te bevestigen, afmelden met één klik", "un e-mail pour confirmer, désinscription en un clic", "un correo para confirmar, baja con un clic", "eine Mail zum Bestätigen, Abmelden mit einem Klick", "una email per confermare, disiscrizione con un clic", "onay için tek e-posta, tek tıkla abonelikten çık", "確認メールは1通、配信停止はワンクリック", "一封确认邮件，一键退订", "一封確認信，一鍵退訂", "um e-mail para confirmar, cancelas com um clique"],

  // a wolf's world
  "Shop the drop": ["Shop de drop", "Voir la collection", "Ver la colección", "Zum Drop", "Scopri il drop", "Koleksiyona göz at", "コレクションを見る", "逛这一波新品", "逛這一波新品", "Ver a coleção"],
  "Watch the intro": ["Bekijk de intro", "Voir l’intro", "Ver la intro", "Intro ansehen", "Guarda l’intro", "İntroyu izle", "イントロを見る", "看开场", "看開場", "Ver a intro"],
  "Get the pack · {price}": ["Haal het pack · {price}", "Prendre le pack · {price}", "Consigue el pack · {price}", "Hol dir das Pack · {price}", "Prendi il pack · {price}", "Paketi al · {price}", "パックを手に入れる · {price}", "购买这个包 · {price}", "購買這個包 · {price}", "Leva o pack · {price}"],
  "Shop {name}": ["Shop {name}", "Boutique {name}", "Tienda de {name}", "{name} shoppen", "Scopri {name}", "{name} mağazası", "{name} のショップ", "逛 {name}", "逛 {name}", "Loja de {name}"],
  "{name} · Official merch": ["{name} · Officiële merch", "{name} · Merch officiel", "{name} · Merch oficial", "{name} · Offizielles Merch", "{name} · Merch ufficiale", "{name} · Resmi merch", "{name} · 公式グッズ", "{name} · 官方周边", "{name} · 官方周邊", "{name} · Merch oficial"],
  "The drop": ["De drop", "La collection", "La colección", "Der Drop", "Il drop", "Koleksiyon", "コレクション", "这一波新品", "這一波新品", "A coleção"],
  "Filter": ["Filter", "Filtrer", "Filtrar", "Filter", "Filtra", "Filtre", "絞り込み", "筛选", "篩選", "Filtrar"],
  "All": ["Alles", "Tout", "Todo", "Alles", "Tutto", "Tümü", "すべて", "全部", "全部", "Tudo"],
  "Hoodies": ["Hoodies", "Sweats à capuche", "Sudaderas", "Hoodies", "Felpe", "Kapüşonlular", "パーカー", "连帽衫", "連帽衫", "Hoodies"],
  "Tees": ["T-shirts", "T-shirts", "Camisetas", "T-Shirts", "T-shirt", "Tişörtler", "Tシャツ", "T 恤", "T 恤", "T-shirts"],
  "Caps": ["Petten", "Casquettes", "Gorras", "Caps", "Cappellini", "Şapkalar", "キャップ", "帽子", "帽子", "Bonés"],
  "Bags": ["Tassen", "Sacs", "Bolsas", "Taschen", "Borse", "Çantalar", "バッグ", "包", "包", "Sacos"],
  "Nothing in this one yet.": ["Hier staat nog niets.", "Rien ici pour l’instant.", "Aún no hay nada aquí.", "Hier ist noch nichts.", "Ancora niente qui.", "Burada henüz bir şey yok.", "まだ何もありません。", "这里还没有东西。", "這裡還沒有東西。", "Ainda não há nada aqui."],
  "Printed when you order": ["Gedrukt als je bestelt", "Imprimé à la commande", "Se imprime al pedir", "Gedruckt, wenn du bestellst", "Stampato quando ordini", "Sipariş verince basılır", "注文を受けてから印刷", "下单后印制", "下單後印製", "Impresso quando encomendas"],
  "Arrives in about 1–2 weeks": ["Binnen zo’n 1–2 weken bij je", "Arrive en 1 à 2 semaines environ", "Llega en 1–2 semanas aprox.", "Kommt in etwa 1–2 Wochen", "Arriva in circa 1–2 settimane", "Yaklaşık 1–2 haftada gelir", "約1〜2週間でお届け", "大约 1–2 周送达", "大約 1–2 週送達", "Chega em cerca de 1–2 semanas"],
  "14 days to return": ["14 dagen om te retourneren", "14 jours pour retourner", "14 días para devolver", "14 Tage Rückgabe", "14 giorni per il reso", "14 gün içinde iade", "14日以内なら返品可", "14 天内可退货", "14 天內可退貨", "14 dias para devolver"],
  "Other worlds": ["Andere werelden", "Autres mondes", "Otros mundos", "Andere Welten", "Altri mondi", "Diğer dünyalar", "ほかの世界", "其他世界", "其他世界", "Outros mundos"],
  "Also in the pack": ["Ook in de pack", "Aussi dans la meute", "También en la manada", "Auch im Rudel", "Anche nel branco", "Sürüde ayrıca", "パックの仲間", "同一狼群", "同一狼群", "Também na alcateia"],
  "All wolves": ["Alle wolven", "Tous les loups", "Todos los lobos", "Alle Wölfe", "Tutti i lupi", "Tüm kurtlar", "すべてのウルフ", "所有的狼", "所有的狼", "Todos os lobos"],
  "Next drop": ["Volgende drop", "Prochaine collection", "Próxima colección", "Nächster Drop", "Prossimo drop", "Sonraki koleksiyon", "次のコレクション", "下一波新品", "下一波新品", "Próxima coleção"],
  "Count me in": ["Ik doe mee", "Je suis partant", "Me apunto", "Ich bin dabei", "Ci sto", "Ben de varım", "参加する", "算我一个", "算我一個", "Conta comigo"],
  "Be first for the next drop": ["Wees de eerste bij de volgende drop", "Sois le premier pour la prochaine collection", "Sé el primero en la próxima colección", "Sei als Erstes beim nächsten Drop dabei", "Sii il primo al prossimo drop", "Sonraki koleksiyonda ilk sen ol", "次のコレクションを最初にチェック", "第一时间抢下一波新品", "第一時間搶下一波新品", "Sê o primeiro na próxima coleção"],
  "New pieces and new wolves land here first. One email when they do.": [
    "Nieuwe stukken en nieuwe wolven komen hier eerst. Eén mail als het zover is.",
    "Les nouvelles pièces et les nouveaux loups arrivent ici en premier. Un e-mail quand c’est le cas.",
    "Las piezas nuevas y los lobos nuevos llegan aquí primero. Un correo cuando lleguen.",
    "Neue Teile und neue Wölfe landen zuerst hier. Eine Mail, wenn es so weit ist.",
    "Nuovi pezzi e nuovi lupi arrivano prima qui. Una email quando succede.",
    "Yeni parçalar ve yeni kurtlar önce burada. Geldiklerinde tek bir e-posta.",
    "新しいアイテムも新しいウルフもまずここに登場。そのときはメールを1通お送りします。",
    "新品和新的狼都会先在这里上线。上线时发你一封邮件。",
    "新品和新的狼都會先在這裡上線。上線時寄你一封信。",
    "Peças novas e lobos novos chegam aqui primeiro. Um e-mail quando chegarem."],
  "Back to Lightning Wolves merch, all wolves": ["Terug naar Lightning Wolves merch, alle wolven", "Retour au merch Lightning Wolves, tous les loups", "Volver al merch de Lightning Wolves, todos los lobos", "Zurück zum Lightning Wolves Merch, alle Wölfe", "Torna al merch Lightning Wolves, tutti i lupi", "Lightning Wolves merch’e dön, tüm kurtlar", "Lightning Wolves グッズへ戻る（すべてのウルフ）", "回到 Lightning Wolves 周边，所有的狼", "回到 Lightning Wolves 周邊，所有的狼", "Voltar ao merch Lightning Wolves, todos os lobos"],
  "Lightning Wolves home": ["Lightning Wolves home", "Accueil Lightning Wolves", "Inicio de Lightning Wolves", "Lightning Wolves Startseite", "Home Lightning Wolves", "Lightning Wolves ana sayfa", "Lightning Wolves ホーム", "Lightning Wolves 首页", "Lightning Wolves 首頁", "Início Lightning Wolves"],
  "Preview": ["Preview", "Aperçu", "Vista previa", "Vorschau", "Anteprima", "Önizleme", "プレビュー", "预览", "預覽", "Pré-visualização"],
  "Added · {title}": ["Toegevoegd · {title}", "Ajouté · {title}", "Añadido · {title}", "Hinzugefügt · {title}", "Aggiunto · {title}", "Eklendi · {title}", "追加しました · {title}", "已加入 · {title}", "已加入 · {title}", "Adicionado · {title}"],
  "View cart": ["Bekijk winkelmand", "Voir le panier", "Ver carrito", "Warenkorb ansehen", "Vedi carrello", "Sepeti gör", "カートを見る", "查看购物车", "查看購物車", "Ver carrinho"],
  "You’re in. You’ll hear about the next drop first.": ["Je bent erbij. Je hoort als eerste over de volgende drop.", "C’est fait. Tu seras le premier au courant de la prochaine collection.", "Ya estás dentro. Te enterarás primero de la próxima colección.", "Du bist dabei. Vom nächsten Drop hörst du zuerst.", "Ci sei. Saprai per primo del prossimo drop.", "Artık listedesin. Sonraki koleksiyonu ilk sen duyacaksın.", "登録完了。次のコレクションを真っ先にお知らせします。", "成功加入。下一波新品你会第一个知道。", "成功加入。下一波新品你會第一個知道。", "Já estás dentro. Vais ser o primeiro a saber da próxima coleção."],
  "Cart: {n}": ["Winkelmand: {n}", "Panier : {n}", "Carrito: {n}", "Warenkorb: {n}", "Carrello: {n}", "Sepet: {n}", "カート：{n}", "购物车：{n}", "購物車：{n}", "Carrinho: {n}"],

  // the intro
  "{name}: intro": ["{name}: intro", "{name} : intro", "{name}: intro", "{name}: Intro", "{name}: intro", "{name}: intro", "{name}：イントロ", "{name}：开场", "{name}：開場", "{name}: intro"],
  "Lightning Wolves presents": ["Lightning Wolves presenteert", "Lightning Wolves présente", "Lightning Wolves presenta", "Lightning Wolves präsentiert", "Lightning Wolves presenta", "Lightning Wolves sunar", "Lightning Wolves プレゼンツ", "Lightning Wolves 呈现", "Lightning Wolves 呈現", "Lightning Wolves apresenta"],
  "The world of": ["De wereld van", "Le monde de", "El mundo de", "Die Welt von", "Il mondo di", "Dünyası:", "ワールド", "的世界", "的世界", "O mundo de"],
  "🔊 Tap for sound": ["🔊 Tik voor geluid", "🔊 Touche pour le son", "🔊 Toca para el sonido", "🔊 Tippen für Ton", "🔊 Tocca per l’audio", "🔊 Ses için dokun", "🔊 タップで音を出す", "🔊 点击开启声音", "🔊 點擊開啟聲音", "🔊 Toca para ouvir"],
  "🔇 Mute": ["🔇 Geluid uit", "🔇 Couper le son", "🔇 Silenciar", "🔇 Stumm", "🔇 Muto", "🔇 Sesi kapat", "🔇 ミュート", "🔇 静音", "🔇 靜音", "🔇 Sem som"],
  "Skip ›": ["Overslaan ›", "Passer ›", "Saltar ›", "Überspringen ›", "Salta ›", "Geç ›", "スキップ ›", "跳过 ›", "跳過 ›", "Saltar ›"],

  // the product page
  "Lazy Jo wearing the {title}": ["Lazy Jo in de {title}", "Lazy Jo porte le {title}", "Lazy Jo con la {title}", "Lazy Jo im {title}", "Lazy Jo indossa la {title}", "{title} giyen Lazy Jo", "{title} を着た Lazy Jo", "穿着 {title} 的 Lazy Jo", "穿著 {title} 的 Lazy Jo", "Lazy Jo com {title} vestido"],
  "Colours": ["Kleuren", "Couleurs", "Colores", "Farben", "Colori", "Renkler", "カラー", "颜色", "顏色", "Cores"],
  "Colour: {c}": ["Kleur: {c}", "Couleur : {c}", "Color: {c}", "Farbe: {c}", "Colore: {c}", "Renk: {c}", "カラー：{c}", "颜色：{c}", "顏色：{c}", "Cor: {c}"],
  "Back to the shop": ["Terug naar de shop", "Retour à la boutique", "Volver a la tienda", "Zurück zum Shop", "Torna al negozio", "Mağazaya dön", "ショップに戻る", "回到商店", "回到商店", "Voltar à loja"],
  "Show": ["Toon", "Voir", "Ver", "Zeigen", "Mostra", "Göster", "表示", "显示", "顯示", "Mostrar"],
  "Front": ["Voor", "Devant", "Delante", "Vorne", "Fronte", "Ön", "前", "正面", "正面", "Frente"],
  "Back": ["Achter", "Dos", "Detrás", "Hinten", "Retro", "Arka", "後ろ", "背面", "背面", "Costas"],
  "Photos": ["Foto’s", "Photos", "Fotos", "Fotos", "Foto", "Fotoğraflar", "写真", "照片", "照片", "Fotos"],
  "Photo {i} of {n}": ["Foto {i} van {n}", "Photo {i} sur {n}", "Foto {i} de {n}", "Foto {i} von {n}", "Foto {i} di {n}", "Fotoğraf {i} / {n}", "写真 {i} / {n}", "第 {i} 张，共 {n} 张", "第 {i} 張，共 {n} 張", "Foto {i} de {n}"],
  "Made": ["Gemaakt", "Matière", "Material", "Material", "Materiale", "Malzeme", "素材", "材质", "材質", "Material"],
  "Print": ["Print", "Impression", "Estampado", "Druck", "Stampa", "Baskı", "プリント", "印花", "印花", "Estampado"],
  "Care": ["Productie", "Fabrication", "Fabricación", "Herstellung", "Produzione", "Üretim", "製造", "制作", "製作", "Produção"],
  "Ships": ["Verzending", "Livraison", "Envío", "Versand", "Spedizione", "Kargo", "配送", "发货", "出貨", "Envio"],
  "Returns": ["Retour", "Retours", "Devoluciones", "Rückgabe", "Resi", "İade", "返品", "退货", "退貨", "Devoluções"],
  "Printed to order, usually 1–2 weeks to arrive": ["Gedrukt op bestelling, meestal 1–2 weken onderweg", "Imprimé à la commande, arrive en général en 1 à 2 semaines", "Se imprime al pedir, suele llegar en 1–2 semanas", "Auf Bestellung gedruckt, meist 1–2 Wochen unterwegs", "Stampato su ordinazione, di solito arriva in 1–2 settimane", "Siparişe özel basılır, genelde 1–2 haftada gelir", "注文後に印刷、通常1〜2週間でお届け", "按单印制，通常 1–2 周送达", "按單印製，通常 1–2 週送達", "Impresso por encomenda, normalmente chega em 1–2 semanas"],
  "Through {shop}": ["Via {shop}", "Via {shop}", "A través de {shop}", "Über {shop}", "Tramite {shop}", "{shop} üzerinden", "{shop} 経由", "通过 {shop}", "透過 {shop}", "Através da {shop}"],
  "14 days to change your mind": ["14 dagen bedenktijd", "14 jours pour changer d’avis", "14 días para cambiar de opinión", "14 Tage, um es dir anders zu überlegen", "14 giorni per cambiare idea", "Fikrini değiştirmek için 14 gün", "14日以内なら返品OK", "14 天内可反悔", "14 天內可反悔", "14 dias para mudares de ideias"],
  "Tell me when it's on {shop}": ["Laat me weten wanneer het op {shop} staat", "Préviens-moi quand il sera sur {shop}", "Avísame cuando esté en {shop}", "Sag mir, wenn es auf {shop} ist", "Avvisami quando sarà su {shop}", "{shop}’da çıkınca haber ver", "{shop} で発売されたら知らせて", "在 {shop} 上架时通知我", "在 {shop} 上架時通知我", "Avisa-me quando estiver na {shop}"],
  "Hide the size guide": ["Verberg de maattabel", "Masquer le guide des tailles", "Ocultar la guía de tallas", "Größentabelle ausblenden", "Nascondi la guida taglie", "Beden tablosunu gizle", "サイズガイドを閉じる", "隐藏尺码表", "隱藏尺碼表", "Esconder o guia de tamanhos"],
  "Size guide": ["Maattabel", "Guide des tailles", "Guía de tallas", "Größentabelle", "Guida taglie", "Beden tablosu", "サイズガイド", "尺码表", "尺碼表", "Guia de tamanhos"],
  "Size": ["Maat", "Taille", "Talla", "Größe", "Taglia", "Beden", "サイズ", "尺码", "尺碼", "Tamanho"],
  "Chest (cm)": ["Borst (cm)", "Poitrine (cm)", "Pecho (cm)", "Brust (cm)", "Petto (cm)", "Göğüs (cm)", "胸囲 (cm)", "胸围 (cm)", "胸圍 (cm)", "Peito (cm)"],
  "Length (cm)": ["Lengte (cm)", "Longueur (cm)", "Largo (cm)", "Länge (cm)", "Lunghezza (cm)", "Boy (cm)", "着丈 (cm)", "衣长 (cm)", "衣長 (cm)", "Comprimento (cm)"],
  "Choose and add to cart": ["Kies en leg in je winkelmand", "Choisis et ajoute au panier", "Elige y añade al carrito", "Auswählen und in den Warenkorb", "Scegli e aggiungi al carrello", "Seç ve sepete ekle", "選んでカートに追加", "选好后加入购物车", "選好後加入購物車", "Escolhe e adiciona ao carrinho"],
  "Buy on {shop} · {price}": ["Koop op {shop} · {price}", "Acheter sur {shop} · {price}", "Comprar en {shop} · {price}", "Auf {shop} kaufen · {price}", "Compra su {shop} · {price}", "{shop}’dan al · {price}", "{shop} で購入 · {price}", "在 {shop} 购买 · {price}", "在 {shop} 購買 · {price}", "Comprar na {shop} · {price}"],
  "(opens {shop})": ["(opent {shop})", "(ouvre {shop})", "(abre {shop})", "(öffnet {shop})", "(apre {shop})", "({shop} açılır)", "（{shop} が開きます）", "（打开 {shop}）", "（打開 {shop}）", "(abre a {shop})"],
  "Soon on {shop} · {price}": ["Binnenkort op {shop} · {price}", "Bientôt sur {shop} · {price}", "Pronto en {shop} · {price}", "Bald auf {shop} · {price}", "Presto su {shop} · {price}", "Yakında {shop}’da · {price}", "{shop} で近日発売 · {price}", "即将在 {shop} 上架 · {price}", "即將在 {shop} 上架 · {price}", "Em breve na {shop} · {price}"],
  "Pick your size": ["Kies je maat", "Choisis ta taille", "Elige tu talla", "Wähl deine Größe", "Scegli la taglia", "Bedenini seç", "サイズを選んでください", "选择尺码", "選擇尺碼", "Escolhe o teu tamanho"],
  "Sold out in this size": ["Uitverkocht in deze maat", "Épuisé dans cette taille", "Agotado en esta talla", "In dieser Größe ausverkauft", "Esaurito in questa taglia", "Bu beden tükendi", "このサイズは売り切れ", "此尺码已售罄", "此尺碼已售罄", "Esgotado neste tamanho"],
  "Add to cart · {price}": ["In winkelmand · {price}", "Ajouter au panier · {price}", "Añadir al carrito · {price}", "In den Warenkorb · {price}", "Aggiungi al carrello · {price}", "Sepete ekle · {price}", "カートに追加 · {price}", "加入购物车 · {price}", "加入購物車 · {price}", "Adicionar ao carrinho · {price}"],
  "Close": ["Sluiten", "Fermer", "Cerrar", "Schließen", "Chiudi", "Kapat", "閉じる", "关闭", "關閉", "Fechar"],
  "Previous photo": ["Vorige foto", "Photo précédente", "Foto anterior", "Vorheriges Foto", "Foto precedente", "Önceki fotoğraf", "前の写真", "上一张", "上一張", "Foto anterior"],
  "Next photo": ["Volgende foto", "Photo suivante", "Foto siguiente", "Nächstes Foto", "Foto successiva", "Sonraki fotoğraf", "次の写真", "下一张", "下一張", "Foto seguinte"],
  "White": ["Wit", "Blanc", "Blanco", "Weiß", "Bianco", "Beyaz", "ホワイト", "白色", "白色", "Branco"],
  "Black": ["Zwart", "Noir", "Negro", "Schwarz", "Nero", "Siyah", "ブラック", "黑色", "黑色", "Preto"],
  "One size": ["Eén maat", "Taille unique", "Talla única", "Einheitsgröße", "Taglia unica", "Tek beden", "フリーサイズ", "均码", "均碼", "Tamanho único"],

  // the cart
  "Your cart": ["Je winkelmand", "Ton panier", "Tu carrito", "Dein Warenkorb", "Il tuo carrello", "Sepetin", "カート", "你的购物车", "你的購物車", "O teu carrinho"],
  "Nothing here yet. Find something that fits.": ["Nog niets hier. Zoek iets dat past.", "Rien pour l’instant. Trouve ce qui te va.", "Aún no hay nada. Encuentra algo que te quede.", "Noch nichts drin. Such dir was Passendes.", "Ancora niente. Trova qualcosa che ti sta bene.", "Henüz bir şey yok. Sana yakışanı bul.", "まだ何も入っていません。似合うものを見つけよう。", "还是空的。挑一件适合你的吧。", "還是空的。挑一件適合你的吧。", "Ainda não há nada. Encontra algo que te fique bem."],
  "One less": ["Eén minder", "Un de moins", "Uno menos", "Eins weniger", "Uno in meno", "Bir eksilt", "1つ減らす", "减一件", "減一件", "Menos um"],
  "One more": ["Eén meer", "Un de plus", "Uno más", "Eins mehr", "Uno in più", "Bir ekle", "1つ増やす", "加一件", "加一件", "Mais um"],
  "Subtotal": ["Subtotaal", "Sous-total", "Subtotal", "Zwischensumme", "Subtotale", "Ara toplam", "小計", "小计", "小計", "Subtotal"],
  "Ship to": ["Verzenden naar", "Livrer en", "Enviar a", "Liefern nach", "Spedisci in", "Gönderim yeri", "配送先", "寄送至", "寄送至", "Enviar para"],
  "VAT included. Shipping is added at checkout.": ["Btw inbegrepen. Verzending komt erbij bij het afrekenen.", "TVA comprise. La livraison s’ajoute au paiement.", "IVA incluido. El envío se añade al pagar.", "Inkl. MwSt. Versand kommt an der Kasse dazu.", "IVA inclusa. La spedizione si aggiunge al pagamento.", "KDV dahil. Kargo ödemede eklenir.", "税込。送料はお会計時に加算されます。", "含增值税。运费在结账时添加。", "含增值稅。運費在結帳時加上。", "IVA incluído. O envio é somado ao finalizar a compra."],
  "VAT included. Shipping is added at checkout, printed just for you, ships in 3–7 working days.": [
    "Btw inbegrepen. Verzending komt erbij bij het afrekenen. Speciaal voor jou gedrukt, verzonden binnen 3–7 werkdagen.",
    "TVA comprise. La livraison s’ajoute au paiement. Imprimé rien que pour toi, expédié en 3 à 7 jours ouvrés.",
    "IVA incluido. El envío se añade al pagar. Impreso solo para ti, sale en 3–7 días laborables.",
    "Inkl. MwSt. Versand kommt an der Kasse dazu. Nur für dich gedruckt, verschickt in 3–7 Werktagen.",
    "IVA inclusa. La spedizione si aggiunge al pagamento. Stampato solo per te, spedito in 3–7 giorni lavorativi.",
    "KDV dahil. Kargo ödemede eklenir. Sadece senin için basılır, 3–7 iş gününde kargoya verilir.",
    "税込。送料はお会計時に加算。あなたのためだけに印刷し、3〜7営業日で発送します。",
    "含增值税。运费在结账时添加。专为你印制，3–7 个工作日内发货。",
    "含增值稅。運費在結帳時加上。專為你印製，3–7 個工作天內出貨。",
    "IVA incluído. O envio é somado ao finalizar a compra. Impresso só para ti, enviado em 3–7 dias úteis."],
  "Shipping and VAT are worked out at checkout.": ["Verzending en btw worden berekend bij het afrekenen.", "La livraison et la TVA sont calculées au paiement.", "El envío y el IVA se calculan al pagar.", "Versand und MwSt. werden an der Kasse berechnet.", "Spedizione e IVA si calcolano al pagamento.", "Kargo ve KDV ödemede hesaplanır.", "送料と税はお会計時に計算されます。", "运费和增值税在结账时计算。", "運費和增值稅在結帳時計算。", "O envio e o IVA são calculados ao finalizar a compra."],
  "Opening checkout…": ["Afrekenen openen…", "Ouverture du paiement…", "Abriendo el pago…", "Kasse wird geöffnet…", "Apro il pagamento…", "Ödeme açılıyor…", "お会計を開いています…", "正在打开结账…", "正在打開結帳…", "A abrir o pagamento…"],
  "Checkout": ["Afrekenen", "Payer", "Pagar", "Zur Kasse", "Paga", "Ödeme", "お会計", "结账", "結帳", "Finalizar compra"],
  "Checkout didn’t open - try again in a minute": ["Afrekenen lukte niet - probeer het zo opnieuw", "Le paiement ne s’est pas ouvert - réessaie dans une minute", "El pago no se abrió - inténtalo en un minuto", "Die Kasse ging nicht auf - versuch es gleich nochmal", "Il pagamento non si è aperto - riprova tra un minuto", "Ödeme açılmadı - bir dakika sonra tekrar dene", "お会計を開けませんでした。少ししてからお試しください", "结账没有打开，请稍后再试", "結帳沒有打開，請稍後再試", "O pagamento não abriu - tenta outra vez daqui a um minuto"],
  "No connection - try again": ["Geen verbinding - probeer opnieuw", "Pas de connexion - réessaie", "Sin conexión - inténtalo de nuevo", "Keine Verbindung - versuch es nochmal", "Nessuna connessione - riprova", "Bağlantı yok - tekrar dene", "接続がありません。もう一度お試しください", "没有网络，请再试一次", "沒有網路，請再試一次", "Sem ligação - tenta outra vez"],
  "Checkout opens soon, the shop is still being set up. Your cart stays saved on this device.": [
    "Afrekenen kan binnenkort, de shop wordt nog ingericht. Je winkelmand blijft bewaard op dit toestel.",
    "Le paiement ouvre bientôt, la boutique est encore en préparation. Ton panier reste enregistré sur cet appareil.",
    "El pago abre pronto, la tienda aún se está preparando. Tu carrito se queda guardado en este dispositivo.",
    "Die Kasse öffnet bald, der Shop wird noch eingerichtet. Dein Warenkorb bleibt auf diesem Gerät gespeichert.",
    "Il pagamento apre presto, il negozio è ancora in allestimento. Il carrello resta salvato su questo dispositivo.",
    "Ödeme yakında açılıyor, mağaza hâlâ hazırlanıyor. Sepetin bu cihazda kayıtlı kalır.",
    "お会計はまもなく開始します。ショップは準備中です。カートはこの端末に保存されます。",
    "结账即将开放，商店还在准备中。你的购物车会保存在这台设备上。",
    "結帳即將開放，商店還在準備中。你的購物車會保存在這台裝置上。",
    "Finalizar compra abre em breve, a loja ainda está a ser preparada. O teu carrinho fica guardado neste dispositivo."],

  // back from the checkout
  "Order confirmed": ["Bestelling bevestigd", "Commande confirmée", "Pedido confirmado", "Bestellung bestätigt", "Ordine confermato", "Sipariş onaylandı", "注文が確定しました", "订单已确认", "訂單已確認", "Encomenda confirmada"],
  "Almost there": ["Bijna klaar", "Presque fini", "Casi listo", "Fast geschafft", "Quasi fatto", "Neredeyse tamam", "あと少し", "快好了", "快好了", "Quase lá"],
  "It’s yours": ["Hij is van jou", "C’est à toi", "Es tuyo", "Gehört dir", "È tuo", "Artık senin", "あなたのものです", "归你了", "歸你了", "É teu"],
  "Checking your order…": ["Je bestelling wordt gecheckt…", "Vérification de ta commande…", "Comprobando tu pedido…", "Deine Bestellung wird geprüft…", "Controllo l’ordine…", "Siparişin kontrol ediliyor…", "注文を確認しています…", "正在核对你的订单…", "正在核對你的訂單…", "A verificar a tua encomenda…"],
  "Your payment went through. The confirmation email is on its way.": ["Je betaling is gelukt. De bevestigingsmail is onderweg.", "Ton paiement est passé. L’e-mail de confirmation arrive.", "Tu pago se ha completado. El correo de confirmación va en camino.", "Deine Zahlung ist durch. Die Bestätigungsmail ist unterwegs.", "Il pagamento è andato a buon fine. L’email di conferma è in arrivo.", "Ödemen tamamlandı. Onay e-postası yolda.", "お支払いが完了しました。確認メールをお送りしています。", "付款成功。确认邮件正在发送。", "付款成功。確認信正在寄出。", "O teu pagamento foi aceite. O e-mail de confirmação está a caminho."],
  "Thanks for running with the pack. It’s being printed just for you and should reach you in about 1–2 weeks.": [
    "Bedankt dat je met de pack meeloopt. Hij wordt speciaal voor jou gedrukt en is er over zo’n 1–2 weken.",
    "Merci de courir avec la meute. C’est imprimé rien que pour toi et ça devrait arriver dans 1 à 2 semaines environ.",
    "Gracias por correr con la manada. Se imprime solo para ti y debería llegarte en 1–2 semanas.",
    "Danke, dass du mit dem Rudel läufst. Es wird nur für dich gedruckt und ist in etwa 1–2 Wochen bei dir.",
    "Grazie per correre con il branco. Viene stampato solo per te e dovrebbe arrivare in circa 1–2 settimane.",
    "Sürüyle koştuğun için teşekkürler. Sadece senin için basılıyor, yaklaşık 1–2 haftada sende olur.",
    "パックの仲間になってくれてありがとう。あなたのためだけに印刷し、約1〜2週間でお届けします。",
    "感谢你和狼群一起奔跑。它正为你专门印制，大约 1–2 周送到。",
    "感謝你和狼群一起奔跑。它正為你專門印製，大約 1–2 週送到。",
    "Obrigado por correres com a alcateia. Está a ser impresso só para ti e deve chegar em cerca de 1–2 semanas."],
  "A confirmation is on its way to {email}, and a tracking link follows when it ships.": [
    "Er is een bevestiging onderweg naar {email}, en een track-en-trace-link volgt zodra het verzonden is.",
    "Une confirmation part vers {email}, et un lien de suivi suit à l’expédition.",
    "Va una confirmación a {email}, y un enlace de seguimiento cuando se envíe.",
    "Eine Bestätigung geht an {email}, ein Tracking-Link folgt beim Versand.",
    "Una conferma sta arrivando a {email}, e un link di tracciamento seguirà alla spedizione.",
    "{email} adresine bir onay gidiyor, kargoya verilince takip bağlantısı gelecek.",
    "{email} に確認メールを送っています。発送時に追跡リンクもお送りします。",
    "确认邮件已发往 {email}，发货后会再发物流链接。",
    "確認信已寄往 {email}，出貨後會再寄物流連結。",
    "Vai uma confirmação a caminho de {email} e, quando for enviado, recebes um link de seguimento."],
  "Get the next drop first": ["Krijg de volgende drop als eerste", "Reçois la prochaine collection en premier", "Recibe la próxima colección antes que nadie", "Hol dir den nächsten Drop als Erstes", "Ricevi per primo il prossimo drop", "Sonraki koleksiyonu ilk sen al", "次のコレクションを最初に", "第一时间拿到下一波新品", "第一時間拿到下一波新品", "Recebe a próxima coleção primeiro"],
  "New pieces, new wolves: you hear it before anyone else.": ["Nieuwe stukken, nieuwe wolven: jij hoort het voor iedereen.", "Nouvelles pièces, nouveaux loups : tu le sais avant tout le monde.", "Piezas nuevas, lobos nuevos: te enteras antes que nadie.", "Neue Teile, neue Wölfe: du erfährst es vor allen anderen.", "Nuovi pezzi, nuovi lupi: lo sai prima di tutti.", "Yeni parçalar, yeni kurtlar: herkesten önce sen duyarsın.", "新しいアイテム、新しいウルフ：誰よりも先にお知らせ。", "新品、新的狼：你比谁都先知道。", "新品、新的狼：你比誰都先知道。", "Peças novas, lobos novos: sabes antes de toda a gente."],
  "Your payment is still being confirmed. You’ll get an email as soon as it’s through.": ["Je betaling wordt nog bevestigd. Je krijgt een mail zodra het rond is.", "Ton paiement est encore en cours de confirmation. Tu recevras un e-mail dès que c’est bon.", "Tu pago aún se está confirmando. Recibirás un correo en cuanto esté listo.", "Deine Zahlung wird noch bestätigt. Du bekommst eine Mail, sobald sie durch ist.", "Il pagamento è ancora in conferma. Riceverai una email appena va a buon fine.", "Ödemen hâlâ onaylanıyor. Tamamlanınca e-posta alacaksın.", "お支払いはまだ確認中です。完了したらメールでお知らせします。", "你的付款还在确认中。一完成就会发邮件给你。", "你的付款還在確認中。一完成就會寄信給你。", "O teu pagamento ainda está a ser confirmado. Recebes um e-mail assim que estiver concluído."],

  // the worlds and the pieces (names stay as they are)
  "Straight out the booth. Printed the moment you order.": ["Vers uit de booth. Gedrukt zodra je bestelt.", "Tout droit sorti de la cabine. Imprimé dès que tu commandes.", "Recién salido de la cabina. Se imprime en cuanto pides.", "Direkt aus der Booth. Gedruckt, sobald du bestellst.", "Appena uscito dalla cabina. Stampato appena ordini.", "Doğrudan kabinden. Sipariş verdiğin an basılır.", "ブースから直送。注文した瞬間に印刷。", "刚出录音棚。你一下单就印。", "剛出錄音室。你一下單就印。", "Acabado de sair da cabine. Impresso no momento em que encomendas."],
  "Lazy Jo in the studio, headphones on, shouting into the mic": ["Lazy Jo in de studio, koptelefoon op, roepend in de micro", "Lazy Jo en studio, casque sur les oreilles, qui crie dans le micro", "Lazy Jo en el estudio, con cascos, gritando al micro", "Lazy Jo im Studio, Kopfhörer auf, ruft ins Mikro", "Lazy Jo in studio, cuffie in testa, urla nel microfono", "Lazy Jo stüdyoda, kulaklık takmış, mikrofona bağırıyor", "スタジオでヘッドホンをつけ、マイクに叫ぶ Lazy Jo", "录音棚里的 Lazy Jo，戴着耳机对着麦克风大喊", "錄音室裡的 Lazy Jo，戴著耳機對著麥克風大喊", "Lazy Jo no estúdio, de auscultadores, a gritar para o microfone"],
  "Two sealed French boosters, one guaranteed ultra-rare and a JAVEDA card from Lazy Jo in every pack. French edition only, for now.": [
    "Twee verzegelde Franse boosters, één gegarandeerde ultra-rare en een JAVEDA-kaart van Lazy Jo in elk pack. Voorlopig alleen in het Frans.",
    "Deux boosters français scellés, une ultra-rare garantie et une carte JAVEDA de Lazy Jo dans chaque pack. Édition française uniquement, pour l’instant.",
    "Dos sobres franceses sellados, una ultra rara garantizada y una carta JAVEDA de Lazy Jo en cada pack. Solo edición francesa, por ahora.",
    "Zwei versiegelte französische Booster, eine garantierte Ultra-Rare und eine JAVEDA-Karte von Lazy Jo in jedem Pack. Vorerst nur auf Französisch.",
    "Due buste francesi sigillate, una ultra rara garantita e una carta JAVEDA di Lazy Jo in ogni pack. Solo edizione francese, per ora.",
    "Her pakette iki mühürlü Fransızca booster, bir garantili ultra nadir ve Lazy Jo’dan bir JAVEDA kartı. Şimdilik sadece Fransızca.",
    "各パックに封入済みのフランス語ブースター2つ、ウルトラレア1枚確定、Lazy Jo の JAVEDA カード入り。現在はフランス語版のみ。",
    "每包含两包密封的法语补充包、一张保底超稀有卡和一张 Lazy Jo 的 JAVEDA 卡。目前只有法语版。",
    "每包含兩包密封的法語補充包、一張保底超稀有卡和一張 Lazy Jo 的 JAVEDA 卡。目前只有法語版。",
    "Dois boosters franceses selados, uma ultrarrara garantida e uma carta JAVEDA do Lazy Jo em cada pack. Só edição francesa, por agora."],
  "Zirka · Mystery pack · Français": ["Zirka · Mystery pack · Frans", "Zirka · Pack mystère · Français", "Zirka · Pack misterioso · Francés", "Zirka · Mystery-Pack · Französisch", "Zirka · Pack misterioso · Francese", "Zirka · Gizemli paket · Fransızca", "Zirka · ミステリーパック · フランス語", "Zirka · 神秘包 · 法语", "Zirka · 神秘包 · 法語", "Zirka · Pack mistério · Francês"],
  "Sold on Amazon <i>·</i> Shipped by Zirka": ["Verkocht op Amazon <i>·</i> Verzonden door Zirka", "Vendu sur Amazon <i>·</i> Expédié par Zirka", "Vendido en Amazon <i>·</i> Enviado por Zirka", "Verkauft auf Amazon <i>·</i> Versand durch Zirka", "Venduto su Amazon <i>·</i> Spedito da Zirka", "Amazon’da satılır <i>·</i> Zirka gönderir", "Amazon で販売 <i>·</i> Zirka が発送", "在 Amazon 销售 <i>·</i> 由 Zirka 发货", "在 Amazon 銷售 <i>·</i> 由 Zirka 出貨", "Vendido na Amazon <i>·</i> Enviado pelo Zirka"],
  "The Lightning Wolves mark, for everyone who runs with the pack. The first pack drop is on its way.": [
    "Het Lightning Wolves-logo, voor iedereen die met de pack meeloopt. De eerste drop komt eraan.",
    "Le logo Lightning Wolves, pour tous ceux qui courent avec la meute. La première collection arrive.",
    "El logo de Lightning Wolves, para todos los que corren con la manada. La primera colección está en camino.",
    "Das Lightning-Wolves-Zeichen, für alle, die mit dem Rudel laufen. Der erste Drop ist unterwegs.",
    "Il marchio Lightning Wolves, per chi corre con il branco. Il primo drop è in arrivo.",
    "Sürüyle koşan herkes için Lightning Wolves logosu. İlk koleksiyon yolda.",
    "パックと走るすべての人へ、Lightning Wolves のマーク。最初のコレクションはまもなく。",
    "Lightning Wolves 的标志，献给每个与狼群同行的人。第一波新品即将到来。",
    "Lightning Wolves 的標誌，獻給每個與狼群同行的人。第一波新品即將到來。",
    "O símbolo Lightning Wolves, para todos os que correm com a alcateia. A primeira coleção está a caminho."],
  "New": ["Nieuw", "Nouveau", "Nuevo", "Neu", "Nuovo", "Yeni", "新作", "新品", "新品", "Novo"],
  "New · FR": ["Nieuw · FR", "Nouveau · FR", "Nuevo · FR", "Neu · FR", "Nuovo · FR", "Yeni · FR", "新作 · FR", "新品 · FR", "新品 · FR", "Novo · FR"],
  "LAZY JO · STAY UP in purple varsity letters with the saucer up front. On the back: Keep on going, can't stop.": [
    "LAZY JO · STAY UP in paarse varsity-letters met de schotel vooraan. Op de rug: Keep on going, can't stop.",
    "LAZY JO · STAY UP en lettres varsity violettes avec la soucoupe devant. Au dos : Keep on going, can't stop.",
    "LAZY JO · STAY UP en letras varsity moradas con el platillo delante. En la espalda: Keep on going, can't stop.",
    "LAZY JO · STAY UP in lila Varsity-Buchstaben mit der Untertasse vorne. Hinten: Keep on going, can't stop.",
    "LAZY JO · STAY UP in lettere varsity viola con il disco volante davanti. Sul retro: Keep on going, can't stop.",
    "Önde uçan daireyle mor varsity harflerle LAZY JO · STAY UP. Arkada: Keep on going, can't stop.",
    "前面に紫のカレッジ文字で LAZY JO · STAY UP と UFO。背中には Keep on going, can't stop。",
    "正面是紫色校园风字母 LAZY JO · STAY UP 和飞碟。背面：Keep on going, can't stop。",
    "正面是紫色校園風字母 LAZY JO · STAY UP 和飛碟。背面：Keep on going, can't stop。",
    "LAZY JO · STAY UP em letras varsity roxas com o disco voador à frente. Nas costas: Keep on going, can't stop."],
  "Lazy Jo pointing to the sky, printed down the side. On the back: the crowd with their hands up, STAY UP.": [
    "Lazy Jo die naar de hemel wijst, langs de zijkant gedrukt. Op de rug: het publiek met de handen in de lucht, STAY UP.",
    "Lazy Jo qui pointe le ciel, imprimé sur le côté. Au dos : la foule les mains en l’air, STAY UP.",
    "Lazy Jo señalando al cielo, estampado en el costado. En la espalda: el público con las manos arriba, STAY UP.",
    "Lazy Jo zeigt in den Himmel, seitlich gedruckt. Hinten: die Menge mit den Händen oben, STAY UP.",
    "Lazy Jo che indica il cielo, stampato sul lato. Sul retro: il pubblico con le mani in alto, STAY UP.",
    "Yanına basılı, gökyüzünü gösteren Lazy Jo. Arkada: elleri havada kalabalık, STAY UP.",
    "空を指さす Lazy Jo を脇にプリント。背中には手を上げる観客と STAY UP。",
    "侧面印着指向天空的 Lazy Jo。背面：举起双手的人群，STAY UP。",
    "側面印著指向天空的 Lazy Jo。背面：舉起雙手的人群，STAY UP。",
    "Lazy Jo a apontar para o céu, estampado na lateral. Nas costas: o público de mãos no ar, STAY UP."],
  "100% polyester, light sports fabric": ["100% polyester, lichte sportstof", "100 % polyester, tissu sport léger", "100% poliéster, tejido deportivo ligero", "100 % Polyester, leichter Sportstoff", "100% poliestere, tessuto sportivo leggero", "%100 polyester, hafif spor kumaşı", "ポリエステル100%、軽いスポーツ素材", "100% 涤纶，轻薄运动面料", "100% 聚酯纖維，輕薄運動面料", "100% poliéster, tecido desportivo leve"],
  "Printed front and back": ["Voor en achter bedrukt", "Imprimé devant et derrière", "Estampado delante y detrás", "Vorne und hinten bedruckt", "Stampato davanti e dietro", "Önü ve arkası baskılı", "前後プリント", "前后印花", "前後印花", "Estampado à frente e atrás"],
  "Photo print front and back": ["Fotoprint voor en achter", "Impression photo devant et derrière", "Estampado de foto delante y detrás", "Fotodruck vorne und hinten", "Stampa fotografica davanti e dietro", "Önde ve arkada fotoğraf baskı", "前後にフォトプリント", "前后照片印花", "前後照片印花", "Estampado com foto à frente e atrás"],
  "Printed on demand, just for you": ["Op bestelling gedrukt, speciaal voor jou", "Imprimé à la demande, rien que pour toi", "Impreso bajo pedido, solo para ti", "Auf Bestellung gedruckt, nur für dich", "Stampato su richiesta, solo per te", "Talep üzerine, sadece senin için basılır", "受注生産、あなただけのために", "按需印制，专属于你", "按需印製，專屬於你", "Impresso por encomenda, só para ti"],
  "STAY UP big on the back with the saucer and LAZY JO, the same piece small on the chest. Black, heavy and warm.": [
    "STAY UP groot op de rug met de schotel en LAZY JO, hetzelfde klein op de borst. Zwart, zwaar en warm.",
    "STAY UP en grand dans le dos avec la soucoupe et LAZY JO, le même en petit sur la poitrine. Noir, épais et chaud.",
    "STAY UP en grande en la espalda con el platillo y LAZY JO, lo mismo en pequeño en el pecho. Negra, gruesa y cálida.",
    "STAY UP groß auf dem Rücken mit der Untertasse und LAZY JO, dasselbe klein auf der Brust. Schwarz, schwer und warm.",
    "STAY UP in grande sulla schiena con il disco volante e LAZY JO, lo stesso in piccolo sul petto. Nera, pesante e calda.",
    "Sırtta uçan daire ve LAZY JO ile büyük STAY UP, göğüste aynısı küçük. Siyah, kalın ve sıcak.",
    "背中に UFO と LAZY JO の大きな STAY UP、胸に同じデザインを小さく。黒、厚手で暖か。",
    "背后是带飞碟和 LAZY JO 的大号 STAY UP，胸前是同款小图。黑色，厚实保暖。",
    "背後是帶飛碟和 LAZY JO 的大號 STAY UP，胸前是同款小圖。黑色，厚實保暖。",
    "STAY UP em grande nas costas com o disco voador e LAZY JO, o mesmo em pequeno no peito. Preto, encorpado e quente."],
  "Soft cotton-rich fleece, kangaroo pocket": ["Zachte fleece met veel katoen, buidelzak", "Molleton doux riche en coton, poche kangourou", "Felpa suave con mucho algodón, bolsillo canguro", "Weicher Fleece mit hohem Baumwollanteil, Kängurutasche", "Felpa morbida ricca di cotone, tasca a marsupio", "Yumuşak, pamuklu polar, kanguru cep", "綿高混の柔らかいフリース、カンガルーポケット", "柔软高棉抓绒，袋鼠口袋", "柔軟高棉刷毛，袋鼠口袋", "Felpa macia rica em algodão, bolso canguru"],
  "Zirka’s mystery pack: two sealed French boosters of 10 cards each and one ultra-rare card, guaranteed. Every pack also hides a JAVEDA card from Lazy Jo. Only in French for now.": [
    "Zirka’s mystery pack: twee verzegelde Franse boosters van 10 kaarten en één ultra-rare kaart, gegarandeerd. In elk pack zit ook een JAVEDA-kaart van Lazy Jo. Voorlopig alleen in het Frans.",
    "Le pack mystère de Zirka : deux boosters français scellés de 10 cartes et une carte ultra-rare garantie. Chaque pack cache aussi une carte JAVEDA de Lazy Jo. Uniquement en français pour l’instant.",
    "El pack misterioso de Zirka: dos sobres franceses sellados de 10 cartas y una carta ultra rara garantizada. Cada pack esconde también una carta JAVEDA de Lazy Jo. Solo en francés por ahora.",
    "Zirkas Mystery-Pack: zwei versiegelte französische Booster mit je 10 Karten und eine garantierte Ultra-Rare. In jedem Pack steckt auch eine JAVEDA-Karte von Lazy Jo. Vorerst nur auf Französisch.",
    "Il pack misterioso di Zirka: due buste francesi sigillate da 10 carte e una carta ultra rara garantita. In ogni pack c’è anche una carta JAVEDA di Lazy Jo. Per ora solo in francese.",
    "Zirka’nın gizemli paketi: 10’ar kartlık iki mühürlü Fransızca booster ve bir garantili ultra nadir kart. Her pakette ayrıca Lazy Jo’dan bir JAVEDA kartı var. Şimdilik sadece Fransızca.",
    "Zirka のミステリーパック：封入済みのフランス語ブースター（各10枚）2つと、ウルトラレア1枚確定。どのパックにも Lazy Jo の JAVEDA カードが入っています。現在はフランス語のみ。",
    "Zirka 的神秘包：两包密封的法语补充包（每包 10 张）和一张保底超稀有卡。每包还藏着一张 Lazy Jo 的 JAVEDA 卡。目前只有法语。",
    "Zirka 的神秘包：兩包密封的法語補充包（每包 10 張）和一張保底超稀有卡。每包還藏著一張 Lazy Jo 的 JAVEDA 卡。目前只有法語。",
    "O pack mistério do Zirka: dois boosters franceses selados de 10 cartas cada e uma carta ultrarrara garantida. Cada pack esconde também uma carta JAVEDA do Lazy Jo. Por agora, só em francês."],
  "Inside": ["Inhoud", "Contenu", "Contenido", "Inhalt", "Contenuto", "İçerik", "中身", "内含", "內含", "Conteúdo"],
  "Rare": ["Rare", "Rare", "Rara", "Rare", "Rara", "Nadir", "レア", "稀有", "稀有", "Rara"],
  "Bonus": ["Bonus", "Bonus", "Extra", "Bonus", "Bonus", "Bonus", "おまけ", "赠品", "贈品", "Bónus"],
  "French edition only (for now)": ["Alleen Franse editie (voorlopig)", "Édition française uniquement (pour l’instant)", "Solo edición francesa (por ahora)", "Nur französische Ausgabe (vorerst)", "Solo edizione francese (per ora)", "Sadece Fransızca baskı (şimdilik)", "フランス語版のみ（現在）", "仅法语版（目前）", "僅法語版（目前）", "Só edição francesa (por agora)"],
  "2 sealed French boosters, 10 cards each": ["2 verzegelde Franse boosters, elk 10 kaarten", "2 boosters français scellés, 10 cartes chacun", "2 sobres franceses sellados, 10 cartas cada uno", "2 versiegelte französische Booster, je 10 Karten", "2 buste francesi sigillate, 10 carte ciascuna", "2 mühürlü Fransızca booster, her biri 10 kart", "封入済みフランス語ブースター2つ（各10枚）", "2 包密封法语补充包，每包 10 张", "2 包密封法語補充包，每包 10 張", "2 boosters franceses selados, 10 cartas cada"],
  "1 ultra-rare card, guaranteed in every pack": ["1 ultra-rare kaart, gegarandeerd in elk pack", "1 carte ultra-rare, garantie dans chaque pack", "1 carta ultra rara, garantizada en cada pack", "1 Ultra-Rare-Karte, garantiert in jedem Pack", "1 carta ultra rara, garantita in ogni pack", "Her pakette garantili 1 ultra nadir kart", "ウルトラレア1枚、どのパックにも確定", "每包保底 1 张超稀有卡", "每包保底 1 張超稀有卡", "1 carta ultrarrara, garantida em cada pack"],
  "A JAVEDA card from Lazy Jo (in French)": ["Een JAVEDA-kaart van Lazy Jo (in het Frans)", "Une carte JAVEDA de Lazy Jo (en français)", "Una carta JAVEDA de Lazy Jo (en francés)", "Eine JAVEDA-Karte von Lazy Jo (auf Französisch)", "Una carta JAVEDA di Lazy Jo (in francese)", "Lazy Jo’dan bir JAVEDA kartı (Fransızca)", "Lazy Jo の JAVEDA カード（フランス語）", "一张 Lazy Jo 的 JAVEDA 卡（法语）", "一張 Lazy Jo 的 JAVEDA 卡（法語）", "Uma carta JAVEDA do Lazy Jo (em francês)"],
  "Sold on Amazon, sent by Zirka": ["Verkocht op Amazon, verzonden door Zirka", "Vendu sur Amazon, expédié par Zirka", "Vendido en Amazon, enviado por Zirka", "Verkauft auf Amazon, verschickt von Zirka", "Venduto su Amazon, spedito da Zirka", "Amazon’da satılır, Zirka gönderir", "Amazon で販売、Zirka が発送", "在 Amazon 销售，由 Zirka 发货", "在 Amazon 銷售，由 Zirka 出貨", "Vendido na Amazon, enviado pelo Zirka"],
  "STAY UP in college letters right across the buttons, LAZY JO above it, the saucer below. On the back: Keep on going, can't stop.": [
    "STAY UP in collegeletters dwars over de knopen, LAZY JO erboven, de ufo eronder. Op de rug: Keep on going, can't stop.",
    "STAY UP en lettres college en travers des boutons, LAZY JO au-dessus, la soucoupe en dessous. Au dos : Keep on going, can't stop.",
    "STAY UP en letras college cruzando los botones, LAZY JO encima y el platillo debajo. En la espalda: Keep on going, can't stop.",
    "STAY UP in College-Buchstaben quer über die Knöpfe, LAZY JO darüber, die Untertasse darunter. Hinten: Keep on going, can't stop.",
    "STAY UP in lettere college proprio sopra i bottoni, LAZY JO sopra, il disco volante sotto. Sul retro: Keep on going, can't stop.",
    "Düğmelerin tam üstünden geçen kolej harfleriyle STAY UP, üstünde LAZY JO, altında uçan daire. Sırtında: Keep on going, can't stop.",
    "ボタンをまたぐカレッジ文字のSTAY UP、その上にLAZY JO、下にUFO。背中には Keep on going, can't stop。",
    "学院风字母 STAY UP 横跨纽扣，上方是 LAZY JO，下方是飞碟。背面：Keep on going, can't stop。",
    "學院風字母 STAY UP 橫跨鈕扣，上方是 LAZY JO，下方是飛碟。背面：Keep on going, can't stop。",
    "STAY UP em letras college por cima dos botões, LAZY JO em cima, o disco voador em baixo. Nas costas: Keep on going, can't stop.",
  ],
  "Real button-up baseball jersey, white buttons": ["Echte baseballjersey met knopen, witte knopen", "Vrai maillot de baseball boutonné, boutons blancs", "Auténtica camiseta de béisbol con botones blancos", "Echtes Baseball-Trikot zum Knöpfen, weiße Knöpfe", "Vera maglia da baseball con bottoni bianchi", "Gerçek düğmeli beyzbol forması, beyaz düğmeler", "本格ボタン式ベースボールジャージ、白ボタン", "真正的纽扣式棒球衫，白色纽扣", "真正的鈕扣式棒球衫，白色鈕扣", "Verdadeira camisola de basebol com botões brancos"],
  "Medium-weight polyester, 230 g/m², dries fast": ["Middelzwaar polyester, 230 g/m², droogt snel", "Polyester moyen, 230 g/m², sèche vite", "Poliéster de peso medio, 230 g/m², se seca rápido", "Mittelschweres Polyester, 230 g/m², trocknet schnell", "Poliestere di medio peso, 230 g/m², asciuga in fretta", "Orta ağırlıkta polyester, 230 g/m², çabuk kurur", "中厚手ポリエステル、230 g/m²、速乾", "中等厚度涤纶，230 g/m²，速干", "中等厚度聚酯纖維，230 g/m²，速乾", "Poliéster de peso médio, 230 g/m², seca depressa"],
  "Printed all over, just for you": ["Helemaal bedrukt, speciaal voor jou", "Imprimé partout, rien que pour toi", "Estampado entero, solo para ti", "Rundum bedruckt, nur für dich", "Stampata ovunque, solo per te", "Baştan sona basılı, sadece senin için", "全面プリント、あなただけのために", "全身印花，专为你印制", "全身印花，專為你印製", "Estampada toda, só para ti"],
  "Printed to order, usually 2–3 weeks to arrive": ["Gedrukt op bestelling, meestal 2–3 weken onderweg", "Imprimé à la commande, arrive en général en 2 à 3 semaines", "Se imprime al pedir, suele llegar en 2–3 semanas", "Auf Bestellung gedruckt, meist 2–3 Wochen unterwegs", "Stampato su ordinazione, di solito arriva in 2–3 settimane", "Siparişe özel basılır, genelde 2–3 haftada gelir", "注文後に印刷、通常2〜3週間でお届け", "按单印制，通常 2–3 周送达", "按單印製，通常 2–3 週送達", "Impresso por encomenda, normalmente chega em 2–3 semanas"],
};
