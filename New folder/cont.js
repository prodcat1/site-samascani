/* =====================================================================
   SATUL SĂMĂȘCANI – conturile de utilizator (cont.js)

   Site-ul nu are server, deci conturile sunt o DEMONSTRAȚIE care
   funcționează doar în browserul vizitatorului:
   - lista de utilizatori se păstrează în localStorage;
   - parola NU se salvează ca text, ci ca amprentă SHA-256, calculată din
     „sare” (un șir aleatoriu, diferit pentru fiecare cont) + parolă;
   - sesiunea (cine este autentificat) stă în localStorage dacă s-a bifat
     „Ține-mă minte”, altfel în sessionStorage (dispare la închiderea browserului).

   Cuprins:
    1. Citirea și salvarea datelor
    2. Criptarea parolei
    3. Bara de sus: „Intră în cont” sau numele utilizatorului + „Ieșire”
    4. Verificarea câmpurilor
    5. Pagina „Contul meu”: autentificare, cont nou, profil
   ===================================================================== */
"use strict";

const CHEIE_UTILIZATORI = "samascani-utilizatori";   // lista conturilor
const CHEIE_SESIUNE = "samascani-sesiune";           // e-mailul utilizatorului autentificat

const PICTOGRAMA_OM =
  '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';

/* Funcții rulate după autentificare sau ieșire (de ex. completarea formularului de contact) */
const laSchimbareaContului = [];


/* ---------- 1. Citirea și salvarea datelor ---------- */
function citesteUtilizatorii() {
  try {
    return JSON.parse(localStorage.getItem(CHEIE_UTILIZATORI)) || [];
  } catch (eroare) {
    return [];   // stocare blocată sau date stricate
  }
}

/* Poate arunca o eroare dacă browserul blochează stocarea; cine o apelează o tratează */
function salveazaUtilizatorii(lista) {
  localStorage.setItem(CHEIE_UTILIZATORI, JSON.stringify(lista));
}

/* Întoarce utilizatorul autentificat sau null */
function utilizatorulCurent() {
  let email = null;
  try {
    email = sessionStorage.getItem(CHEIE_SESIUNE) || localStorage.getItem(CHEIE_SESIUNE);
  } catch (eroare) {
    return null;
  }
  if (!email) return null;
  return citesteUtilizatorii().find(function (u) { return u.email === email; }) || null;
}

function pornesteSesiunea(email, tineMinte) {
  inchideSesiunea();
  const stocare = tineMinte ? localStorage : sessionStorage;
  stocare.setItem(CHEIE_SESIUNE, email);
}

function inchideSesiunea() {
  try {
    localStorage.removeItem(CHEIE_SESIUNE);
    sessionStorage.removeItem(CHEIE_SESIUNE);
  } catch (eroare) {
    // nimic de șters
  }
}

/* Anunță toată pagina că s-a schimbat utilizatorul */
function anuntaSchimbareaContului() {
  deseneazaBaraCont();
  laSchimbareaContului.forEach(function (functie) { functie(); });
}

function iesiDinCont() {
  inchideSesiunea();
  anuntaSchimbareaContului();
}


/* ---------- 2. Criptarea parolei ---------- */
function criptareDisponibila() {
  return Boolean(window.crypto && window.crypto.subtle);
}

/* Transformă octeții în text hexazecimal, de ex. [255, 1] -> "ff01" */
function inHex(octeti) {
  return Array.from(octeti, function (octet) { return octet.toString(16).padStart(2, "0"); }).join("");
}

/* „Sarea”: 16 octeți aleatorii. Două conturi cu aceeași parolă au amprente diferite. */
function sareNoua() {
  const octeti = new Uint8Array(16);
  crypto.getRandomValues(octeti);
  return inHex(octeti);
}

/* Amprenta SHA-256 a textului sare + parolă. Funcția este async (asincronă):
   browserul calculează amprenta, iar „await” așteaptă rezultatul. */
async function amprentaParolei(parola, sare) {
  const date = new TextEncoder().encode(sare + parola);
  const rezultat = await crypto.subtle.digest("SHA-256", date);
  return inHex(new Uint8Array(rezultat));
}


/* ---------- 3. Bara de sus ---------- */
function deseneazaBaraCont() {
  const bara = document.querySelector("#bara-cont");
  if (!bara) return;

  const utilizator = utilizatorulCurent();

  const link = document.createElement("a");
  link.href = "cont.html";
  link.innerHTML = PICTOGRAMA_OM;
  if (location.pathname.endsWith("cont.html")) link.setAttribute("aria-current", "page");

  const text = document.createElement("span");
  link.append(text);
  bara.replaceChildren(link);

  if (utilizator) {
    // textContent: numele scris de utilizator nu este interpretat ca HTML
    text.textContent = utilizator.nume;
    link.setAttribute("aria-label", t("js.cont.aria", { nume: utilizator.nume }));

    const iesire = document.createElement("button");
    iesire.type = "button";
    iesire.className = "buton-text";
    iesire.textContent = t("com.cont.iesire");
    iesire.addEventListener("click", iesiDinCont);
    bara.append(iesire);
  } else {
    text.textContent = t("com.cont.intra");
  }
}


/* ---------- 4. Verificarea câmpurilor ----------
   Fiecare funcție întoarce "" dacă valoarea este corectă,
   altfel cheia mesajului de eroare din traduceri.js. */
function verificaNume(valoare) {
  if (valoare === "") return "js.nume.gol";
  if (!/^[\p{L}\s'-]{3,60}$/u.test(valoare)) return "js.nume.invalid";
  return "";
}

function verificaEmail(valoare) {
  if (valoare === "") return "js.email.gol";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valoare)) return "js.email.invalid";
  return "";
}

function verificaParolaNoua(valoare) {
  if (valoare === "") return "js.parola.gol";
  // minimum 8 caractere, cel puțin o literă și cel puțin o cifră
  if (valoare.length < 8 || !/\p{L}/u.test(valoare) || !/\d/.test(valoare)) return "js.parola.slaba";
  return "";
}

/* Scrie eroarea sub câmp, marchează câmpul și întoarce true dacă este corect */
function marcheazaCamp(camp, cheieEroare) {
  scrieMesaj(document.getElementById("eroare-" + camp.id), cheieEroare);
  camp.setAttribute("aria-invalid", String(cheieEroare !== ""));
  return cheieEroare === "";
}

/* Bifa „Arată parola” schimbă tipul câmpurilor din password în text și invers */
function legaBifaParola(bifa, formular) {
  bifa.addEventListener("change", function () {
    formular.querySelectorAll(".camp input[name*='parola'], .camp input[name*='confirmare']").forEach(function (camp) {
      camp.type = bifa.checked ? "text" : "password";
    });
  });
}


/* ---------- 5. Pagina „Contul meu” ---------- */
function pornestePaginaCont() {
  const zonaAutentificare = document.querySelector("#zona-autentificare");
  const zonaProfil = document.querySelector("#zona-profil");
  if (!zonaAutentificare || !zonaProfil) return;

  const formLogin = document.querySelector("#formular-login");
  const formInregistrare = document.querySelector("#formular-inregistrare");
  const eroareLogin = document.querySelector("#eroare-login");
  const eroareInregistrare = document.querySelector("#eroare-inregistrare");

  // Arată formularele SAU profilul, după cum există un utilizator autentificat
  function afiseazaStarea() {
    const utilizator = utilizatorulCurent();
    zonaAutentificare.hidden = Boolean(utilizator);
    zonaProfil.hidden = !utilizator;
    if (!utilizator) return;

    scrieMesaj(document.querySelector("#profil-titlu"), { cheie: "js.cont.bunvenit", valori: { nume: utilizator.nume } });
    document.querySelector("#profil-nume").textContent = utilizator.nume;
    document.querySelector("#profil-email").textContent = utilizator.email;
    document.querySelector("#profil-data").textContent = new Date(utilizator.creat)
      .toLocaleDateString(FORMAT_DATA[limbaCurenta], { day: "numeric", month: "long", year: "numeric" });
  }

  laSchimbareaContului.push(afiseazaStarea);
  laSchimbareaLimbii.push(afiseazaStarea);   // data contului se scrie în limba aleasă
  afiseazaStarea();

  legaBifaParola(document.querySelector("#login-arata"), formLogin);
  legaBifaParola(document.querySelector("#inreg-arata"), formInregistrare);
  document.querySelector("#buton-iesire-profil").addEventListener("click", iesiDinCont);

  // ----- Autentificare -----
  formLogin.addEventListener("submit", async function (eveniment) {
    eveniment.preventDefault();
    scrieMesaj(eroareLogin, "");

    const email = formLogin.elements["login-email"];
    const parola = formLogin.elements["login-parola"];

    const emailCorect = marcheazaCamp(email, verificaEmail(email.value.trim()));
    const parolaCorecta = marcheazaCamp(parola, parola.value === "" ? "js.parola.gol" : "");
    if (!emailCorect) { email.focus(); return; }
    if (!parolaCorecta) { parola.focus(); return; }

    if (!criptareDisponibila()) { scrieMesaj(eroareLogin, "js.cont.fara-criptare"); return; }

    const adresa = email.value.trim().toLowerCase();
    const utilizator = citesteUtilizatorii().find(function (u) { return u.email === adresa; });

    // Calculăm amprenta parolei scrise și o comparăm cu cea salvată
    const amprenta = utilizator ? await amprentaParolei(parola.value, utilizator.sare) : "";
    if (!utilizator || amprenta !== utilizator.parola) {
      // Același mesaj în ambele cazuri: nu dezvăluim dacă e-mailul are cont
      scrieMesaj(eroareLogin, "js.cont.gresit");
      parola.value = "";
      parola.focus();
      return;
    }

    try {
      pornesteSesiunea(utilizator.email, formLogin.elements["login-tine-minte"].checked);
    } catch (eroare) {
      scrieMesaj(eroareLogin, "js.cont.fara-stocare");
      return;
    }

    formLogin.reset();
    anuntaSchimbareaContului();
    document.querySelector("#profil-titlu").focus();
  });

  // ----- Cont nou -----
  formInregistrare.addEventListener("submit", async function (eveniment) {
    eveniment.preventDefault();
    scrieMesaj(eroareInregistrare, "");

    const campuri = formInregistrare.elements;
    const nume = campuri["inreg-nume"];
    const email = campuri["inreg-email"];
    const parola = campuri["inreg-parola"];
    const confirmare = campuri["inreg-confirmare"];

    // Verificăm toate câmpurile și reținem primul greșit
    const rezultate = [
      [nume, verificaNume(nume.value.trim())],
      [email, verificaEmail(email.value.trim())],
      [parola, verificaParolaNoua(parola.value)],
      [confirmare, confirmare.value === "" ? "js.parola.gol" : (confirmare.value !== parola.value ? "js.parola.diferita" : "")]
    ];
    let primulGresit = null;
    rezultate.forEach(function ([camp, cheie]) {
      if (!marcheazaCamp(camp, cheie) && !primulGresit) primulGresit = camp;
    });
    if (primulGresit) { primulGresit.focus(); return; }

    if (!criptareDisponibila()) { scrieMesaj(eroareInregistrare, "js.cont.fara-criptare"); return; }

    const utilizatori = citesteUtilizatorii();
    const adresa = email.value.trim().toLowerCase();
    if (utilizatori.some(function (u) { return u.email === adresa; })) {
      marcheazaCamp(email, "js.cont.exista");
      email.focus();
      return;
    }

    // Contul nou: parola se salvează doar ca amprentă
    const sare = sareNoua();
    utilizatori.push({
      nume: nume.value.trim(),
      email: adresa,
      sare: sare,
      parola: await amprentaParolei(parola.value, sare),
      creat: new Date().toISOString()
    });

    try {
      salveazaUtilizatorii(utilizatori);
      pornesteSesiunea(adresa, true);   // după înregistrare, utilizatorul rămâne autentificat
    } catch (eroare) {
      scrieMesaj(eroareInregistrare, "js.cont.fara-stocare");
      return;
    }

    formInregistrare.reset();
    anuntaSchimbareaContului();
    document.querySelector("#profil-titlu").focus();
  });
}


/* ---------- Pornire ---------- */
laSchimbareaLimbii.push(deseneazaBaraCont);
deseneazaBaraCont();
pornestePaginaCont();
