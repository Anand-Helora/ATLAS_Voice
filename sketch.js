let recognition;
let speechSupported = false;
let listening = false;

let itemId = "";
let returnUrl = "";

let transcriptBrut = "";
let resultatNettoye = "";
let statut = "Initialisation...";

let btnStart;
let btnStop;
let btnCopier;
let btnRetour;
let btnReset;

let inputResultat;
let inputBrut;
let itemIdDisplay;
let statutDiv;

function setup() {
  noCanvas();

  connecterInterface();
  lireParametresUrl();
  initialiserSpeechRecognition();
}

function connecterInterface() {
  btnStart = document.getElementById("btnStart");
  btnStop = document.getElementById("btnStop");
  btnCopier = document.getElementById("btnCopier");
  btnRetour = document.getElementById("btnRetour");
  btnReset = document.getElementById("btnReset");

  inputResultat = document.getElementById("inputResultat");
  inputBrut = document.getElementById("inputBrut");
  itemIdDisplay = document.getElementById("itemIdDisplay");
  statutDiv = document.getElementById("statut");

  btnStart.addEventListener("click", demarrerEcoute);
  btnStop.addEventListener("click", arreterEcoute);
  btnCopier.addEventListener("click", copierResultat);
  btnRetour.addEventListener("click", retourPowerApps);
  btnReset.addEventListener("click", reset);

  inputResultat.addEventListener("click", () => {
    inputResultat.select();
  });

  inputResultat.addEventListener("input", () => {
    inputResultat.value = nettoyerResultatFinal(inputResultat.value);
  });
}

function lireParametresUrl() {
  const params = new URLSearchParams(window.location.search);

  itemId = params.get("itemId") || "";
  returnUrl = params.get("returnUrl") || "";

  itemIdDisplay.innerText = itemId || "Non fourni";
}

function initialiserSpeechRecognition() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    speechSupported = false;
    statut =
      "Reconnaissance vocale non supportée par ce navigateur. Essaie avec Chrome ou Edge.";
    majStatut();

    btnStart.disabled = true;
    btnStop.disabled = true;
    return;
  }

  speechSupported = true;

  recognition = new SpeechRecognition();

  recognition.lang = "fr-FR";
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  recognition.onstart = () => {
    listening = true;
    statut = "Écoute en cours... parle maintenant.";
    majStatut();
    vibrerCourt();

    btnStart.disabled = true;
    btnStop.disabled = false;
  };

  recognition.onresult = event => {
    let texteFinal = "";
    let texteIntermediaire = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const texte = event.results[i][0].transcript;

      if (event.results[i].isFinal) {
        texteFinal += texte;
      } else {
        texteIntermediaire += texte;
      }
    }

    const texteReconnu = (texteFinal || texteIntermediaire || "").trim();

    if (texteReconnu !== "") {
      transcriptBrut = texteReconnu;
      inputBrut.value = transcriptBrut;

      resultatNettoye = nettoyerDepuisVocal(transcriptBrut);
      inputResultat.value = resultatNettoye;
    }
  };

  recognition.onerror = event => {
    console.error(event);

    if (event.error === "not-allowed") {
      statut = "Micro refusé. Autorise le micro dans le navigateur.";
    } else if (event.error === "no-speech") {
      statut = "Aucune parole détectée. Réessaie en parlant plus près.";
    } else {
      statut = "Erreur reconnaissance vocale : " + event.error;
    }

    listening = false;
    majStatut();

    btnStart.disabled = false;
    btnStop.disabled = true;
  };

  recognition.onend = () => {
    listening = false;

    if (inputResultat.value) {
      statut = "Écoute terminée. Vérifie le résultat avant retour Power Apps.";
    } else {
      statut = "Écoute terminée, mais aucun code reconnu.";
    }

    majStatut();

    btnStart.disabled = false;
    btnStop.disabled = true;
  };

  btnStop.disabled = true;

  statut = "Reconnaissance vocale prête.";
  majStatut();
}

function demarrerEcoute() {
  if (!speechSupported || !recognition) {
    statut = "Reconnaissance vocale indisponible.";
    majStatut();
    return;
  }

  try {
    transcriptBrut = "";
    resultatNettoye = "";

    inputBrut.value = "";
    inputResultat.value = "";

    recognition.start();
  } catch (err) {
    console.error(err);
    statut = "Impossible de démarrer l’écoute. Attends une seconde puis réessaie.";
    majStatut();

    btnStart.disabled = false;
    btnStop.disabled = true;
  }
}

function arreterEcoute() {
  if (recognition && listening) {
    recognition.stop();
  }
}

function nettoyerDepuisVocal(txt) {
  if (!txt) return "";

  let t = txt.toLowerCase();

  t = t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, " ")
    .replace(/[-–—]/g, " ")
    .replace(/[.,;:!?]/g, " ")
    .replace(/\bdouble v\b/g, " doublev ")
    .replace(/\bi grec\b/g, " igrec ")
    .replace(/\s+/g, " ")
    .trim();

  t = t
    .replace(/\bslash\b/g, " / ")
    .replace(/\bslach\b/g, " / ")
    .replace(/\bbarre oblique\b/g, " / ")
    .replace(/\bbarre slash\b/g, " / ")
    .replace(/\btrait d union\b/g, " - ")
    .replace(/\btiret\b/g, " - ")
    .replace(/\bmoins\b/g, " - ")
    .replace(/\bpoint\b/g, " . ");

  t = t
    .replace(/\bnumero\b/g, " ")
    .replace(/\bnumeros\b/g, " ")
    .replace(/\bnuméro\b/g, " ")
    .replace(/\bbenor\b/g, " ")
    .replace(/\bcode\b/g, " ")
    .replace(/\blocal\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const tokens = t.split(" ").filter(x => x !== "");

  let resultat = "";
  let numericRunLength = 0;

  for (let i = 0; i < tokens.length; i++) {
    let token = tokens[i].trim();

    if (token === "/") {
      resultat += "/";
      numericRunLength = 0;
      continue;
    }

    if (token === "-") {
      resultat += "-";
      numericRunLength = 0;
      continue;
    }

    if (token === ".") {
      resultat += ".";
      numericRunLength = 0;
      continue;
    }

    if (/^[0-9]+$/.test(token)) {
      resultat += token;
      numericRunLength += token.length;
      continue;
    }

    if (estTokenNombreFrancais(token)) {
      const resNombre = lireNombreDepuisTokens(tokens, i, numericRunLength);

      resultat += resNombre.valeur;
      numericRunLength += resNombre.valeur.length;
      i = resNombre.indexFin;

      continue;
    }

    const lettre = convertirLettreVocale(token);

    if (lettre !== "") {
      resultat += lettre;
      numericRunLength = 0;
      continue;
    }

    if (/^[a-z0-9]+$/.test(token)) {
      resultat += token.toUpperCase();

      if (/[0-9]/.test(token)) {
        numericRunLength += token.replace(/[^0-9]/g, "").length;
      } else {
        numericRunLength = 0;
      }

      continue;
    }
  }

  return nettoyerResultatFinal(resultat);
}

function lireNombreDepuisTokens(tokens, indexDepart, numericRunLength) {
  const token = tokens[indexDepart];
  const suivant = tokens[indexDepart + 1] || "";

  if (estChiffreSimple(token)) {
    if (token === "quatre" && (suivant === "vingt" || suivant === "vingts")) {
      const phrase = collecterPhraseNombre(tokens, indexDepart);
      return {
        valeur: String(parserNombreFrancais(phrase)),
        indexFin: indexDepart + phrase.length - 1
      };
    }

    if (
      (suivant === "cent" || suivant === "cents" || suivant === "mille") &&
      numericRunLength === 0
    ) {
      const phrase = collecterPhraseNombre(tokens, indexDepart);
      return {
        valeur: String(parserNombreFrancais(phrase)),
        indexFin: indexDepart + phrase.length - 1
      };
    }

    return {
      valeur: motChiffreSimple(token),
      indexFin: indexDepart
    };
  }

  const phrase = collecterPhraseNombre(tokens, indexDepart);

  return {
    valeur: String(parserNombreFrancais(phrase)),
    indexFin: indexDepart + phrase.length - 1
  };
}

function collecterPhraseNombre(tokens, indexDepart) {
  let phrase = [];

  for (let i = indexDepart; i < tokens.length; i++) {
    const token = tokens[i];

    if (estTokenNombreFrancais(token) || token === "et") {
      phrase.push(token);
    } else {
      break;
    }
  }

  return phrase.filter(x => x !== "et");
}

function estTokenNombreFrancais(token) {
  const nombres = [
    "zero",
    "zéro",
    "un",
    "une",
    "deux",
    "trois",
    "quatre",
    "cinq",
    "six",
    "sept",
    "huit",
    "neuf",
    "dix",
    "onze",
    "douze",
    "treize",
    "quatorze",
    "quinze",
    "seize",
    "vingt",
    "vingts",
    "trente",
    "quarante",
    "cinquante",
    "soixante",
    "septante",
    "huitante",
    "octante",
    "nonante",
    "cent",
    "cents",
    "mille"
  ];

  return nombres.includes(token);
}

function estChiffreSimple(token) {
  return [
    "zero",
    "zéro",
    "un",
    "une",
    "deux",
    "trois",
    "quatre",
    "cinq",
    "six",
    "sept",
    "huit",
    "neuf"
  ].includes(token);
}

function motChiffreSimple(mot) {
  const chiffres = {
    "zero": "0",
    "zéro": "0",
    "un": "1",
    "une": "1",
    "deux": "2",
    "trois": "3",
    "quatre": "4",
    "cinq": "5",
    "six": "6",
    "sept": "7",
    "huit": "8",
    "neuf": "9"
  };

  return chiffres[mot] || "";
}

function parserNombreFrancais(mots) {
  if (!mots || mots.length === 0) return 0;

  const indexMille = mots.indexOf("mille");

  if (indexMille !== -1) {
    const avant = mots.slice(0, indexMille);
    const apres = mots.slice(indexMille + 1);

    const multiplicateur = avant.length > 0 ? parserSousMille(avant) : 1;
    return multiplicateur * 1000 + parserSousMille(apres);
  }

  return parserSousMille(mots);
}

function parserSousMille(mots) {
  if (!mots || mots.length === 0) return 0;

  const indexCent = mots.findIndex(x => x === "cent" || x === "cents");

  if (indexCent !== -1) {
    const avant = mots.slice(0, indexCent);
    const apres = mots.slice(indexCent + 1);

    const multiplicateur = avant.length > 0 ? parserSousCent(avant) : 1;
    return multiplicateur * 100 + parserSousCent(apres);
  }

  return parserSousCent(mots);
}

function parserSousCent(mots) {
  if (!mots || mots.length === 0) return 0;

  const unites = {
    "zero": 0,
    "zéro": 0,
    "un": 1,
    "une": 1,
    "deux": 2,
    "trois": 3,
    "quatre": 4,
    "cinq": 5,
    "six": 6,
    "sept": 7,
    "huit": 8,
    "neuf": 9
  };

  const speciaux = {
    "dix": 10,
    "onze": 11,
    "douze": 12,
    "treize": 13,
    "quatorze": 14,
    "quinze": 15,
    "seize": 16
  };

  const dizaines = {
    "vingt": 20,
    "vingts": 20,
    "trente": 30,
    "quarante": 40,
    "cinquante": 50,
    "soixante": 60,
    "septante": 70,
    "huitante": 80,
    "octante": 80,
    "nonante": 90
  };

  let total = 0;

  for (let i = 0; i < mots.length; i++) {
    const mot = mots[i];

    if (
      mot === "quatre" &&
      i + 1 < mots.length &&
      (mots[i + 1] === "vingt" || mots[i + 1] === "vingts")
    ) {
      total += 80;
      i++;
      continue;
    }

    if (
      mot === "dix" &&
      i + 1 < mots.length &&
      unites[mots[i + 1]] !== undefined
    ) {
      total += 10 + unites[mots[i + 1]];
      i++;
      continue;
    }

    if (mot === "soixante" && i + 1 < mots.length) {
      const prochain = mots[i + 1];

      if (speciaux[prochain] !== undefined) {
        total += 60 + speciaux[prochain];
        i++;
        continue;
      }

      if (prochain === "dix") {
        total += 70;
        i++;
        continue;
      }
    }

    if (speciaux[mot] !== undefined) {
      total += speciaux[mot];
      continue;
    }

    if (dizaines[mot] !== undefined) {
      total += dizaines[mot];
      continue;
    }

    if (unites[mot] !== undefined) {
      total += unites[mot];
      continue;
    }
  }

  return total;
}

function convertirLettreVocale(token) {
  const lettres = {
    "a": "A",
    "be": "B",
    "b": "B",
    "ce": "C",
    "c": "C",

    "de": "D",
    "des": "D",
    "d": "D",
    "dee": "D",
    "delta": "D",

    "e": "E",
    "effe": "F",
    "f": "F",
    "ge": "G",
    "g": "G",
    "hache": "H",
    "h": "H",
    "i": "I",
    "ji": "J",
    "j": "J",
    "ka": "K",
    "k": "K",
    "elle": "L",
    "l": "L",
    "aime": "M",
    "m": "M",
    "haine": "N",
    "enne": "N",
    "n": "N",
    "o": "O",
    "pe": "P",
    "p": "P",
    "q": "Q",
    "air": "R",
    "r": "R",
    "esse": "S",
    "s": "S",
    "te": "T",
    "t": "T",
    "u": "U",
    "ve": "V",
    "v": "V",
    "doublev": "W",
    "w": "W",
    "x": "X",
    "igrec": "Y",
    "y": "Y",
    "zede": "Z",
    "z": "Z"
  };

  return lettres[token] || "";
}

function nettoyerResultatFinal(valeur) {
  if (!valeur) return "";

  let result = valeur
    .toUpperCase()
    .replace(/\s+/g, "")
    .trim();

  result = result.replace(/^DES(?=\d)/, "D");

  if (result === "DES") {
    result = "D";
  }

  result = corrigerOEnZero(result);

  result = result
    .replace(/\/+/g, "/")
    .replace(/-+/g, "-")
    .replace(/\.+/g, ".");

  return result;
}

function corrigerOEnZero(valeur) {
  let chars = valeur.split("");

  for (let i = 0; i < chars.length; i++) {
    const precedent = i > 0 ? chars[i - 1] : "";
    const suivant = i < chars.length - 1 ? chars[i + 1] : "";

    if (
      chars[i] === "O" &&
      (/[0-9]/.test(precedent) || /[0-9]/.test(suivant))
    ) {
      chars[i] = "0";
    }
  }

  return chars.join("");
}

async function copierResultat() {
  const valeur = getResultatFinal();

  if (!valeur) {
    statut = "Aucun résultat à copier.";
    majStatut();
    return;
  }

  inputResultat.value = valeur;

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(valeur);
      statut = "Résultat copié : " + valeur;
      majStatut();
      vibrerCourt();
      return;
    }
  } catch (err) {
    console.warn("Clipboard API impossible :", err);
  }

  try {
    inputResultat.focus();
    inputResultat.select();
    inputResultat.setSelectionRange(0, valeur.length);

    const ok = document.execCommand("copy");

    if (ok) {
      statut = "Résultat copié : " + valeur;
      vibrerCourt();
    } else {
      statut = "Copie automatique bloquée. Le texte est sélectionné, copie-le manuellement.";
    }

    majStatut();
    return;
  } catch (err) {
    console.error("Fallback copy impossible :", err);

    inputResultat.focus();
    inputResultat.select();

    statut = "Copie automatique impossible. Le texte est sélectionné, copie-le manuellement.";
    majStatut();
  }
}

function retourPowerApps() {
  const valeur = getResultatFinal();

  if (!valeur) {
    statut = "Aucun résultat à renvoyer.";
    majStatut();
    return;
  }

  if (!returnUrl) {
    statut = "returnUrl manquant. Résultat : " + valeur;
    majStatut();
    return;
  }

  const separateur = returnUrl.includes("?") ? "&" : "?";

  const urlRetour =
    returnUrl +
    separateur +
    "itemId=" + encodeURIComponent(itemId) +
    "&texteDetecte=" + encodeURIComponent(valeur) +
    "&speechBrut=" + encodeURIComponent(transcriptBrut);

  window.location.href = urlRetour;
}

function getResultatFinal() {
  return nettoyerResultatFinal(inputResultat.value);
}

function reset() {
  transcriptBrut = "";
  resultatNettoye = "";

  inputBrut.value = "";
  inputResultat.value = "";

  statut = "Réinitialisé. Tu peux recommencer.";
  majStatut();
}

function majStatut() {
  statutDiv.innerText = statut;
}

function vibrerCourt() {
  if (navigator.vibrate) {
    navigator.vibrate(40);
  }
}
