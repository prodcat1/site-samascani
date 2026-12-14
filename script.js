/* =====================================================================
   SATUL SĂMĂȘCANI – funcțiile interactive ale site-ului (script.js)

   Cuprins:
    1. Meniul hamburger (telefon și tabletă)
    2. Butonul „Înapoi sus”
    3. Filtrarea pe categorii (locuri, galerie)
    4. Evidențierea evenimentului care urmează
    5. Fereastra cu detalii despre un loc (modal)
    6. Lightbox pentru galeria foto
    7. Mesaj de rezervă pentru clipul video lipsă
    8. Validarea formularului de contact

   Fișierul se încarcă pe toate paginile, după traduceri.js și cont.js,
   deci poate folosi funcțiile t(), scrieMesaj() și utilizatorulCurent().
   Fiecare funcție verifică mai întâi dacă elementele ei există pe pagina
   curentă; dacă nu există, se oprește (return) fără erori.
   ===================================================================== */
"use strict";

/* Adresa de e-mail a proprietarului site-ului (destinatarul formularului de contact) */
const EMAIL_PROPRIETAR = "catalinchirila280@gmail.com";


/* ---------- 1. Meniul hamburger ---------- */
function pornesteMeniul() {
  const buton = document.querySelector(".buton-meniu");
  const meniu = document.querySelector("#meniu-principal");
  if (!buton || !meniu) return;

  // Deschide sau închide meniul și anunță starea prin aria-expanded
  function seteazaMeniul(deschis) {
    meniu.classList.toggle("deschis", deschis);
    buton.setAttribute("aria-expanded", String(deschis));
    buton.setAttribute("aria-label", t(deschis ? "com.meniu.inchide" : "com.meniu.deschide"));
  }

  function esteDeschis() {
    return buton.getAttribute("aria-expanded") === "true";
  }

  buton.addEventListener("click", function () { seteazaMeniul(!esteDeschis()); });

  // Tasta Escape închide meniul
  document.addEventListener("keydown", function (eveniment) {
    if (eveniment.key === "Escape") seteazaMeniul(false);
  });

  // După schimbarea limbii, eticheta butonului se rescrie în limba nouă
  laSchimbareaLimbii.push(function () { seteazaMeniul(esteDeschis()); });
}


/* ---------- 2. Butonul „Înapoi sus” ---------- */
function pornesteInapoiSus() {
  const buton = document.querySelector(".inapoi-sus");
  if (!buton) return;

  // Butonul apare numai după ce pagina a fost derulată cu peste 400px
  function actualizeaza() {
    buton.classList.toggle("vizibil", window.scrollY > 400);
  }

  window.addEventListener("scroll", actualizeaza);
  actualizeaza();
}


/* ---------- 3. Filtrarea pe categorii ----------
   HTML: <div class="filtre" data-tinta="id-ul-listei" data-rezultat="id-ul-mesajului">
           <button class="filtru" data-filtru="natura">…</button>
         Fiecare element din listă are atributul data-categorie. */
function pornesteFiltrele() {
  document.querySelectorAll(".filtre").forEach(function (grup) {
    const lista = document.getElementById(grup.dataset.tinta);
    if (!lista) return;

    const butoane = grup.querySelectorAll(".filtru");
    const elemente = lista.querySelectorAll("[data-categorie]");
    const rezultat = document.getElementById(grup.dataset.rezultat);

    function aplicaFiltrul(categorie) {
      let afisate = 0;

      // Arată elementele din categoria aleasă și ascunde restul
      elemente.forEach(function (element) {
        const sePotriveste = categorie === "toate" || element.dataset.categorie === categorie;
        element.hidden = !sePotriveste;
        if (sePotriveste) afisate++;
      });

      // Marchează butonul apăsat
      butoane.forEach(function (buton) {
        buton.setAttribute("aria-pressed", String(buton.dataset.filtru === categorie));
      });

      // Anunță câte rezultate sunt afișate (mesajul se retraduce singur)
      if (rezultat) {
        scrieMesaj(rezultat, { cheie: "js.afisate", valori: { n: afisate, total: elemente.length } });
      }
    }

    butoane.forEach(function (buton) {
      buton.addEventListener("click", function () { aplicaFiltrul(buton.dataset.filtru); });
    });

    aplicaFiltrul("toate");
  });
}


/* ---------- 4. Evenimentul care urmează ----------
   Fiecare eveniment cu dată fixă are data-luna și data-zi.
   Funcția compară cu data de azi și evidențiază primul eveniment viitor. */
function evidentiazaUrmatorulEveniment() {
  const evenimente = document.querySelectorAll(".eveniment[data-luna]");
  if (evenimente.length === 0) return;

  const azi = new Date();
  azi.setHours(0, 0, 0, 0);

  let urmatorul = null;
  let ceaMaiMicaDistanta = Infinity;

  evenimente.forEach(function (eveniment) {
    const luna = Number(eveniment.dataset.luna) - 1;   // în JavaScript lunile încep de la 0
    const zi = Number(eveniment.dataset.zi);

    // Data evenimentului în anul curent; dacă a trecut deja, se ia anul viitor
    let data = new Date(azi.getFullYear(), luna, zi);
    if (data < azi) data = new Date(azi.getFullYear() + 1, luna, zi);

    const distanta = data - azi;
    if (distanta < ceaMaiMicaDistanta) {
      ceaMaiMicaDistanta = distanta;
      urmatorul = eveniment;
    }
  });

  urmatorul.classList.add("urmeaza");

  const zile = Math.round(ceaMaiMicaDistanta / (1000 * 60 * 60 * 24));   // milisecunde -> zile
  const eticheta = document.createElement("span");
  eticheta.className = "eticheta";
  if (zile === 0) scrieMesaj(eticheta, "js.azi");
  else if (zile === 1) scrieMesaj(eticheta, "js.maine");
  else scrieMesaj(eticheta, { cheie: "js.peste", valori: { n: zile } });

  urmatorul.querySelector(".eveniment-data").append(document.createElement("br"), eticheta);
}


/* ---------- 5. Fereastra cu detalii despre un loc ----------
   Fiecare card (.loc) are un bloc ascuns .loc-detalii.
   La apăsarea butonului, o copie a lui este pusă în <dialog>. */
function pornesteDetaliiLocuri() {
  const fereastra = document.querySelector("#fereastra-loc");
  if (!fereastra) return;

  const titlu = fereastra.querySelector("#fereastra-loc-titlu");
  const continut = fereastra.querySelector("#fereastra-loc-continut");

  document.querySelectorAll(".loc").forEach(function (card) {
    const buton = card.querySelector(".buton-detalii");
    const detalii = card.querySelector(".loc-detalii");
    if (!buton || !detalii) return;

    buton.addEventListener("click", function () {
      titlu.textContent = card.querySelector("h3").textContent;
      continut.replaceChildren(detalii.cloneNode(true));   // copie a blocului ascuns
      continut.firstElementChild.hidden = false;
      fereastra.showModal();   // deschide ca fereastră modală (Esc o închide singur)
    });
  });

  fereastra.querySelector(".buton-inchide").addEventListener("click", function () {
    fereastra.close();
  });

  inchideLaClicInAfara(fereastra);
}

/* Închide un <dialog> când se dă clic pe fundalul întunecat din jurul lui */
function inchideLaClicInAfara(fereastra) {
  fereastra.addEventListener("click", function (eveniment) {
    if (eveniment.target === fereastra) fereastra.close();
  });
}


/* ---------- 6. Lightbox pentru galerie ---------- */
function pornesteLightbox() {
  const fereastra = document.querySelector("#lightbox");
  if (!fereastra) return;

  const imagine = fereastra.querySelector("#lightbox-imagine");
  const text = fereastra.querySelector("#lightbox-text");
  let pozitie = 0;   // indexul fotografiei afișate

  // Doar fotografiile care nu sunt ascunse de filtru
  function pozeVizibile() {
    return Array.from(document.querySelectorAll(".poza:not([hidden])"));
  }

  function arata(index) {
    const poze = pozeVizibile();
    if (poze.length === 0) return;

    // Operatorul % face trecerea de la ultima poză înapoi la prima
    pozitie = (index + poze.length) % poze.length;

    const miniatura = poze[pozitie].querySelector("img");
    imagine.src = miniatura.src;
    imagine.alt = miniatura.alt;
    text.textContent = poze[pozitie].querySelector("figcaption").textContent +
      " (" + t("js.pozitie", { i: pozitie + 1, n: poze.length }) + ")";
  }

  // Clic pe o fotografie din galerie -> deschide fereastra
  document.querySelectorAll(".poza-buton").forEach(function (buton) {
    buton.addEventListener("click", function () {
      arata(pozeVizibile().indexOf(buton.closest(".poza")));
      fereastra.showModal();
    });
  });

  fereastra.querySelector(".buton-inapoi").addEventListener("click", function () { arata(pozitie - 1); });
  fereastra.querySelector(".buton-inainte").addEventListener("click", function () { arata(pozitie + 1); });
  fereastra.querySelector(".buton-inchide").addEventListener("click", function () { fereastra.close(); });

  // Săgețile de la tastatură schimbă fotografia
  fereastra.addEventListener("keydown", function (eveniment) {
    if (eveniment.key === "ArrowLeft") arata(pozitie - 1);
    if (eveniment.key === "ArrowRight") arata(pozitie + 1);
  });

  inchideLaClicInAfara(fereastra);
}


/* ---------- 7. Mesaj de rezervă pentru clipul video ----------
   Playerul este ascuns și apare mesajul de rezervă în două situații:
   a) clipul nu are încă nicio sursă (<source> este comentat în HTML);
   b) sursa există, dar fișierul nu poate fi încărcat (evenimentul „error”). */
function pornesteVideo() {
  const video = document.querySelector("#clip-sat");
  const rezerva = document.querySelector("#clip-lipsa");
  if (!video || !rezerva) return;

  function arataRezerva() {
    video.hidden = true;
    rezerva.hidden = false;
  }

  const sursa = video.querySelector("source");
  if (!sursa) {
    arataRezerva();   // situația a)
    return;
  }

  sursa.addEventListener("error", arataRezerva);   // situația b)
  if (video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) arataRezerva();
}


/* ---------- 8. Validarea formularului de contact ---------- */

/* Regulile de validare: fiecare funcție primește valoarea câmpului și întoarce
   "" (șir gol) dacă valoarea este corectă, altfel cheia mesajului de eroare
   din traduceri.js. Numele și e-mailul folosesc funcțiile din cont.js. */
const REGULI = {
  nume: verificaNume,
  email: verificaEmail,
  telefon: function (valoare) {
    if (valoare === "") return "js.telefon.gol";
    const cifre = valoare.replace(/[\s()+-]/g, "");   // scoate spațiile, +, - și parantezele
    if (!/^\d{8,12}$/.test(cifre)) return "js.telefon.invalid";
    return "";
  },
  subiect: function (valoare) {
    return valoare === "" ? "js.subiect.gol" : "";
  },
  mesaj: function (valoare) {
    if (valoare === "") return "js.mesaj.gol";
    if (valoare.length < 20) return { cheie: "js.mesaj.scurt", valori: { n: valoare.length } };
    return "";
  }
};

function pornesteFormularul() {
  const formular = document.querySelector("#formular-contact");
  if (!formular) return;

  const confirmare = document.querySelector("#confirmare");
  const contor = document.querySelector("#contor-mesaj");
  const notaCont = document.querySelector("#nota-autocompletare");

  // Verifică un singur câmp și afișează (sau șterge) mesajul de eroare de sub el
  function valideazaCamp(camp) {
    const eroare = REGULI[camp.name](camp.value.trim());
    scrieMesaj(document.getElementById("eroare-" + camp.name), eroare);
    camp.setAttribute("aria-invalid", String(eroare !== ""));
    return eroare === "";
  }

  const campuri = Array.from(formular.elements).filter(function (camp) {
    return camp.name in REGULI;
  });

  campuri.forEach(function (camp) {
    // Verificare la părăsirea câmpului
    camp.addEventListener("blur", function () { valideazaCamp(camp); });
    // După ce un câmp a fost marcat greșit, se reverifică în timp ce utilizatorul corectează
    camp.addEventListener("input", function () {
      if (camp.getAttribute("aria-invalid") === "true") valideazaCamp(camp);
    });
  });

  // Contorul de caractere al mesajului
  formular.elements.mesaj.addEventListener("input", function () {
    contor.textContent = formular.elements.mesaj.value.length + " / 500";
  });

  // Dacă vizitatorul este autentificat, numele și e-mailul se completează din cont
  function completeazaDinCont() {
    const utilizator = utilizatorulCurent();
    notaCont.hidden = !utilizator;
    if (!utilizator) return;
    if (formular.elements.nume.value === "") formular.elements.nume.value = utilizator.nume;
    if (formular.elements.email.value === "") formular.elements.email.value = utilizator.email;
  }
  laSchimbareaContului.push(completeazaDinCont);
  completeazaDinCont();

  // Trimiterea formularului
  formular.addEventListener("submit", function (eveniment) {
    eveniment.preventDefault();   // oprim reîncărcarea paginii

    // Verificăm toate câmpurile și reținem primul câmp greșit
    let primulGresit = null;
    campuri.forEach(function (camp) {
      if (!valideazaCamp(camp) && !primulGresit) primulGresit = camp;
    });

    if (primulGresit) {
      confirmare.hidden = true;
      primulGresit.focus();   // ducem cursorul la prima greșeală
      return;
    }

    // Totul este corect: pregătim e-mailul către proprietarul site-ului
    const date = formular.elements;
    const subiect = "[Site Sămășcani] " + date.subiect.value;
    const corp =
      t("js.mail.nume") + ": " + date.nume.value.trim() + "\n" +
      "E-mail: " + date.email.value.trim() + "\n" +
      t("js.mail.telefon") + ": " + date.telefon.value.trim() + "\n\n" +
      date.mesaj.value.trim();

    // Un link mailto: deschide aplicația de e-mail cu mesajul deja completat.
    // encodeURIComponent transformă spațiile și diacriticele ca să poată sta într-un link.
    document.querySelector("#confirmare-link").href = "mailto:" + EMAIL_PROPRIETAR +
      "?subject=" + encodeURIComponent(subiect) +
      "&body=" + encodeURIComponent(corp);

    scrieMesaj(document.querySelector("#confirmare-titlu"), { cheie: "js.multumim", valori: { nume: date.nume.value.trim() } });
    confirmare.hidden = false;
    confirmare.focus();

    // Golim formularul pentru un mesaj nou
    formular.reset();
    contor.textContent = "0 / 500";
    campuri.forEach(function (camp) { camp.removeAttribute("aria-invalid"); });
    completeazaDinCont();
  });
}


/* ---------- Pornirea tuturor funcțiilor ---------- */
pornesteMeniul();
pornesteInapoiSus();
pornesteFiltrele();
evidentiazaUrmatorulEveniment();
pornesteDetaliiLocuri();
pornesteLightbox();
pornesteVideo();
pornesteFormularul();
