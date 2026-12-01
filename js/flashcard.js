const STORAGE_KEY_KNOWN = "ar-organ-flashcards-known";

const fcMasteredBadge = document.getElementById("fc-mastered-badge");
const fcTabAll = document.getElementById("fc-tab-all");
const fcTabHotspot = document.getElementById("fc-tab-hotspot");
const fcTabGlossary = document.getElementById("fc-tab-glossary");
const fcOrganSelect = document.getElementById("fc-organ-select");
const fcShuffleBtn = document.getElementById("fc-shuffle");
const fcResetBtn = document.getElementById("fc-reset-progress");

const fcPlayArea = document.getElementById("fc-play-area");
const fcComplete = document.getElementById("fc-complete");
const fcCompleteSummary = document.getElementById("fc-complete-summary");
const fcReviewAgainBtn = document.getElementById("fc-review-again");
const fcRestartDeckBtn = document.getElementById("fc-restart-deck");

const fcProgressText = document.getElementById("fc-progress-text");
const fcSessionStats = document.getElementById("fc-session-stats");
const fcBarFill = document.getElementById("fc-bar-fill");

const fcCard = document.getElementById("fc-card");
const fcFrontOrgan = document.getElementById("fc-front-organ");
const fcFrontType = document.getElementById("fc-front-type");
const fcKnownPill = document.getElementById("fc-known-pill");
const fcFrontTerm = document.getElementById("fc-front-term");

const fcBackOrgan = document.getElementById("fc-back-organ");
const fcBackType = document.getElementById("fc-back-type");
const fcSpeakBtn = document.getElementById("fc-speak");
const fcBackTerm = document.getElementById("fc-back-term");
const fcBackDesc = document.getElementById("fc-back-desc");
const fcOrganLink = document.getElementById("fc-organ-link");

const fcBtnRepeat = document.getElementById("fc-btn-repeat");
const fcBtnFlip = document.getElementById("fc-btn-flip");
const fcBtnKnown = document.getElementById("fc-btn-known");

const canPlayNarration =
  typeof window !== "undefined" &&
  typeof createNarrationPlayer === "function" &&
  (typeof Audio !== "undefined" || "speechSynthesis" in window);
const fcNarrationPlayer = canPlayNarration ? createNarrationPlayer() : null;

const allFlashcards = buildAllFlashcards();
const masteredSet = loadMasteredSet();

const params = new URLSearchParams(location.search);
const initialOrganParam = params.get("organ");
const validInitialOrgan = ORGANS.find(o => o.id === initialOrganParam);

let selectedDeck = "all";
let selectedOrganId = validInitialOrgan ? validInitialOrgan.id : "all";
let sessionCards = [];
let currentIndex = 0;
let isFlipped = false;
let sessionKnownCount = 0;
let sessionRepeatCards = [];
let sessionFinished = false;

function buildAllFlashcards() {
  const list = [];
  ORGANS.forEach(organ => {
    if (Array.isArray(organ.hotspots)) {
      organ.hotspots.forEach((hs, idx) => {
        list.push({
          cardKey: `hs:${organ.id}:${hs.id}`,
          type: "hotspot",
          organId: organ.id,
          hotspotIndex: idx
        });
      });
    }
  });

  GLOSSARY.forEach(item => {
    list.push({
      cardKey: `gl:${item.id}`,
      type: "glossary",
      organId: item.organId,
      glossaryId: item.id
    });
  });

  return list;
}

function loadMasteredSet() {
  const validKeys = new Set(allFlashcards.map(c => c.cardKey));
  const result = new Set();
  try {
    const raw = localStorage.getItem(STORAGE_KEY_KNOWN);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        parsed.forEach(key => {
          if (typeof key === "string" && validKeys.has(key)) {
            result.add(key);
          }
        });
      }
    }
  } catch (err) {
    // Gunakan state in-memory jika localStorage tidak tersedia
  }
  return result;
}

function saveMasteredSet() {
  try {
    localStorage.setItem(
      STORAGE_KEY_KNOWN,
      JSON.stringify(Array.from(masteredSet))
    );
  } catch (err) {
    // Abaikan jika penyimpanan localStorage diblokir
  }
}

function shuffleArray(items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

function updateUrlParam() {
  const nextUrl =
    selectedOrganId === "all"
      ? location.pathname
      : `${location.pathname}?organ=${encodeURIComponent(selectedOrganId)}`;
  try {
    history.replaceState(null, "", nextUrl);
  } catch (err) {
    // Abaikan jika history.replaceState dibatasi
  }
}

function stopCardSpeech() {
  if (fcNarrationPlayer) {
    fcNarrationPlayer.stop();
  }
  if (fcSpeakBtn) {
    fcSpeakBtn.textContent = t("fcSpeak");
    fcSpeakBtn.classList.remove("is-speaking");
    fcSpeakBtn.setAttribute("aria-pressed", "false");
  }
}

function getCardContent(card) {
  const organ = ORGANS.find(o => o.id === card.organId);
  const organText = organ ? getOrganText(organ) : { nama: card.organId };

  if (card.type === "hotspot") {
    const hs =
      organText &&
      Array.isArray(organText.hotspots) &&
      organText.hotspots[card.hotspotIndex]
        ? organText.hotspots[card.hotspotIndex]
        : { label: "", info: "" };
    return {
      organName: organText.nama,
      typeLabel: t("fcTypeHotspot"),
      term: hs.label,
      desc: hs.info,
      audioSrc: ""
    };
  }

  const gRaw = GLOSSARY.find(g => g.id === card.glossaryId);
  const gText = gRaw ? getGlossaryText(gRaw) : { istilah: "", definisi: "" };
  const activeLang = getCurrentLang() === "en" ? "en" : "id";
  return {
    organName: organText.nama,
    typeLabel: t("fcTypeGlossary"),
    term: gText.istilah,
    desc: gText.definisi,
    audioSrc: `audio/glossary/${card.glossaryId}-${activeLang}.mp3`
  };
}

function getFilteredBaseDeck() {
  return allFlashcards.filter(card => {
    if (selectedOrganId !== "all" && card.organId !== selectedOrganId) {
      return false;
    }
    if (selectedDeck === "hotspot" && card.type !== "hotspot") {
      return false;
    }
    if (selectedDeck === "glossary" && card.type !== "glossary") {
      return false;
    }
    return true;
  });
}

function updateMasteredBadge() {
  if (!fcMasteredBadge) {
    return;
  }
  fcMasteredBadge.textContent = t("fcMasteredTotal", {
    known: masteredSet.size,
    total: allFlashcards.length
  });
}

function updateDeckTabLabels() {
  const organFiltered = allFlashcards.filter(
    c => selectedOrganId === "all" || c.organId === selectedOrganId
  );
  const hsCount = organFiltered.filter(c => c.type === "hotspot").length;
  const glCount = organFiltered.filter(c => c.type === "glossary").length;

  if (fcTabAll) {
    fcTabAll.textContent = t("fcDeckAll", { count: organFiltered.length });
    const active = selectedDeck === "all";
    fcTabAll.classList.toggle("is-active", active);
    fcTabAll.setAttribute("aria-pressed", String(active));
  }
  if (fcTabHotspot) {
    fcTabHotspot.textContent = t("fcDeckHotspot", { count: hsCount });
    const active = selectedDeck === "hotspot";
    fcTabHotspot.classList.toggle("is-active", active);
    fcTabHotspot.setAttribute("aria-pressed", String(active));
  }
  if (fcTabGlossary) {
    fcTabGlossary.textContent = t("fcDeckGlossary", { count: glCount });
    const active = selectedDeck === "glossary";
    fcTabGlossary.classList.toggle("is-active", active);
    fcTabGlossary.setAttribute("aria-pressed", String(active));
  }
}

function renderOrganSelectOptions() {
  if (!fcOrganSelect) {
    return;
  }
  fcOrganSelect.innerHTML = "";

  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = t("fcOrganAll");
  fcOrganSelect.appendChild(allOpt);

  ORGANS.forEach(organ => {
    const organText = getOrganText(organ);
    const opt = document.createElement("option");
    opt.value = organ.id;
    opt.textContent = organText.nama;
    fcOrganSelect.appendChild(opt);
  });

  fcOrganSelect.value = selectedOrganId;
}

function syncBackControlsTabIndex() {
  const backTabIndex = isFlipped ? 0 : -1;
  if (fcSpeakBtn) {
    fcSpeakBtn.tabIndex = backTabIndex;
  }
  if (fcOrganLink) {
    fcOrganLink.tabIndex = backTabIndex;
  }
}

function setFlippedState(flipped) {
  isFlipped = Boolean(flipped);
  if (fcCard) {
    fcCard.classList.toggle("is-flipped", isFlipped);
  }
  if (!isFlipped) {
    stopCardSpeech();
  }
  syncBackControlsTabIndex();
}

function renderCurrentCard() {
  stopCardSpeech();
  updateMasteredBadge();
  updateDeckTabLabels();

  if (sessionFinished || sessionCards.length === 0) {
    showSessionComplete();
    return;
  }

  if (fcPlayArea) {
    fcPlayArea.hidden = false;
  }
  if (fcComplete) {
    fcComplete.hidden = true;
  }

  const card = sessionCards[currentIndex];
  const content = getCardContent(card);

  if (fcProgressText) {
    fcProgressText.textContent = t("fcProgress", {
      current: currentIndex + 1,
      total: sessionCards.length
    });
  }
  if (fcSessionStats) {
    fcSessionStats.textContent = t("fcSessionStats", {
      known: sessionKnownCount,
      repeat: sessionRepeatCards.length
    });
  }
  if (fcBarFill && sessionCards.length > 0) {
    const pct = Math.round(((currentIndex + 1) / sessionCards.length) * 100);
    fcBarFill.style.width = `${pct}%`;
  }

  if (fcCard) {
    fcCard.dataset.organ = card.organId;
    fcCard.setAttribute("aria-label", t("fcCardAria", { term: content.term }));
  }

  if (fcFrontOrgan) {
    fcFrontOrgan.textContent = content.organName;
  }
  if (fcFrontType) {
    fcFrontType.textContent = content.typeLabel;
  }
  if (fcKnownPill) {
    fcKnownPill.hidden = !masteredSet.has(card.cardKey);
  }
  if (fcFrontTerm) {
    fcFrontTerm.textContent = content.term;
  }

  if (fcBackOrgan) {
    fcBackOrgan.textContent = content.organName;
  }
  if (fcBackType) {
    fcBackType.textContent = content.typeLabel;
  }
  if (fcBackTerm) {
    fcBackTerm.textContent = content.term;
  }
  if (fcBackDesc) {
    fcBackDesc.textContent = content.desc;
  }
  if (fcOrganLink) {
    fcOrganLink.href = `organ.html?id=${card.organId}`;
  }
  if (fcSpeakBtn) {
    fcSpeakBtn.hidden = !canPlayNarration;
    fcSpeakBtn.textContent = t("fcSpeak");
    fcSpeakBtn.setAttribute(
      "aria-label",
      t("fcSpeakAria", { term: content.term })
    );
  }

  syncBackControlsTabIndex();
}

function showSessionComplete() {
  stopCardSpeech();
  sessionFinished = true;

  if (fcPlayArea) {
    fcPlayArea.hidden = true;
  }
  if (fcComplete) {
    fcComplete.hidden = false;
  }
  if (fcBarFill) {
    fcBarFill.style.width = "100%";
  }

  if (fcCompleteSummary) {
    if (sessionRepeatCards.length === 0) {
      fcCompleteSummary.textContent = t("fcCompletePerfect", {
        total: sessionCards.length
      });
    } else {
      fcCompleteSummary.textContent = t("fcCompleteSummary", {
        known: sessionKnownCount,
        repeat: sessionRepeatCards.length
      });
    }
  }

  if (fcReviewAgainBtn) {
    if (sessionRepeatCards.length > 0) {
      fcReviewAgainBtn.hidden = false;
      fcReviewAgainBtn.textContent = t("fcReviewAgain", {
        count: sessionRepeatCards.length
      });
    } else {
      fcReviewAgainBtn.hidden = true;
    }
  }
}

function startSession(customList, shouldShuffle) {
  const baseList = Array.isArray(customList)
    ? customList.slice()
    : getFilteredBaseDeck();
  sessionCards = shouldShuffle ? shuffleArray(baseList) : baseList;
  currentIndex = 0;
  sessionKnownCount = 0;
  sessionRepeatCards = [];
  sessionFinished = false;
  setFlippedState(false);
  renderCurrentCard();
}

function toggleFlip() {
  if (sessionFinished || sessionCards.length === 0) {
    return;
  }
  setFlippedState(!isFlipped);
}

function markCurrentCard(isKnown) {
  if (sessionFinished || sessionCards.length === 0) {
    return;
  }

  const currentCard = sessionCards[currentIndex];
  if (isKnown) {
    masteredSet.add(currentCard.cardKey);
    sessionKnownCount += 1;
  } else {
    masteredSet.delete(currentCard.cardKey);
    sessionRepeatCards.push(currentCard);
  }
  saveMasteredSet();

  setFlippedState(false);

  if (currentIndex + 1 < sessionCards.length) {
    currentIndex += 1;
    renderCurrentCard();
  } else {
    updateMasteredBadge();
    showSessionComplete();
  }
}

function handleSpeakCurrentCard(event) {
  if (event) {
    event.stopPropagation();
  }
  if (!canPlayNarration || !fcNarrationPlayer || sessionFinished) {
    return;
  }
  if (fcNarrationPlayer.isPlaying()) {
    stopCardSpeech();
    return;
  }

  const card = sessionCards[currentIndex];
  if (!card) {
    return;
  }
  const content = getCardContent(card);
  const activeLang = getCurrentLang() === "en" ? "en" : "id";

  if (fcSpeakBtn) {
    fcSpeakBtn.textContent = t("fcStop");
    fcSpeakBtn.classList.add("is-speaking");
    fcSpeakBtn.setAttribute("aria-pressed", "true");
  }

  fcNarrationPlayer.play({
    audioSrc: content.audioSrc,
    fallbackText: `${content.term}. ${content.desc}`,
    lang: activeLang,
    onEnd: () => {
      if (fcSpeakBtn) {
        fcSpeakBtn.textContent = t("fcSpeak");
        fcSpeakBtn.classList.remove("is-speaking");
        fcSpeakBtn.setAttribute("aria-pressed", "false");
      }
    }
  });
}

if (fcCard) {
  fcCard.addEventListener("click", event => {
    if (event.target.closest("button, a")) {
      return;
    }
    toggleFlip();
  });
}

if (fcSpeakBtn) {
  fcSpeakBtn.addEventListener("click", handleSpeakCurrentCard);
}

if (fcOrganLink) {
  fcOrganLink.addEventListener("click", event => {
    event.stopPropagation();
  });
}

if (fcBtnFlip) {
  fcBtnFlip.addEventListener("click", toggleFlip);
}

if (fcBtnRepeat) {
  fcBtnRepeat.addEventListener("click", () => markCurrentCard(false));
}

if (fcBtnKnown) {
  fcBtnKnown.addEventListener("click", () => markCurrentCard(true));
}

[fcTabAll, fcTabHotspot, fcTabGlossary].forEach(tabBtn => {
  if (!tabBtn) {
    return;
  }
  tabBtn.addEventListener("click", () => {
    const nextDeck = tabBtn.getAttribute("data-deck") || "all";
    if (nextDeck === selectedDeck) {
      return;
    }
    selectedDeck = nextDeck;
    startSession(null, false);
  });
});

if (fcOrganSelect) {
  fcOrganSelect.addEventListener("change", () => {
    selectedOrganId = fcOrganSelect.value || "all";
    updateUrlParam();
    startSession(null, false);
  });
}

if (fcShuffleBtn) {
  fcShuffleBtn.addEventListener("click", () => {
    startSession(null, true);
  });
}

if (fcResetBtn) {
  fcResetBtn.addEventListener("click", () => {
    masteredSet.clear();
    saveMasteredSet();
    updateMasteredBadge();
    if (!sessionFinished) {
      renderCurrentCard();
    }
  });
}

if (fcReviewAgainBtn) {
  fcReviewAgainBtn.addEventListener("click", () => {
    if (sessionRepeatCards.length > 0) {
      startSession(sessionRepeatCards, false);
    }
  });
}

if (fcRestartDeckBtn) {
  fcRestartDeckBtn.addEventListener("click", () => {
    startSession(null, false);
  });
}

document.addEventListener("keydown", event => {
  if (sessionFinished) {
    return;
  }
  const target = event.target;
  const tagName = target && target.tagName ? target.tagName.toUpperCase() : "";
  if (tagName === "INPUT" || tagName === "SELECT" || tagName === "TEXTAREA") {
    return;
  }

  if (event.key === " " || event.key === "Enter") {
    if (tagName === "BUTTON" || tagName === "A") {
      return;
    }
    event.preventDefault();
    toggleFlip();
    return;
  }

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    markCurrentCard(false);
    return;
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    markCurrentCard(true);
  }
});

document.addEventListener("ar-lang-change", () => {
  stopCardSpeech();
  document.title = t("fcTitle");
  renderOrganSelectOptions();
  updateMasteredBadge();
  updateDeckTabLabels();
  if (sessionFinished) {
    showSessionComplete();
  } else {
    renderCurrentCard();
  }
});

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", stopCardSpeech);
  window.addEventListener("beforeunload", stopCardSpeech);
}

renderOrganSelectOptions();
startSession(null, false);
