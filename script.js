const dropdowns = document.querySelectorAll(".dropdown-container"),
  inputLanguageDropdown = document.querySelector("#input-language"),
  outputLanguageDropdown = document.querySelector("#output-language"),
  uiLanguageSelect = document.getElementById("ui-language-select"),
  swapBtn = document.getElementById("swap-btn");

function populateDropdown(dropdown, options) {
  const optionsList = document.createElement("ul");
  optionsList.classList.add("options-list");
  dropdown.querySelector(".dropdown-menu").appendChild(optionsList);

  options.forEach((option) => {
    const li = document.createElement("li");
    const title = option.name + " (" + option.native + ")";
    li.innerHTML = title;
    li.dataset.value = option.code;
    li.classList.add("option");
    optionsList.appendChild(li);
  });
}

populateDropdown(inputLanguageDropdown, languages);
populateDropdown(outputLanguageDropdown, languages);

function loadPreferences() {
  const lastInputLang = localStorage.getItem("inputLanguage");
  const lastOutputLang = localStorage.getItem("outputLanguage");
  const lastUiLang = localStorage.getItem("uiLanguage") || "en";

  if (lastInputLang) {
    setLanguage(inputLanguageDropdown, lastInputLang);
  }

  if (lastOutputLang) {
    setLanguage(outputLanguageDropdown, lastOutputLang);
  }

  const lastInputText = localStorage.getItem("inputText");
  const lastOutputText = localStorage.getItem("outputText");

  if (lastInputText) {
    inputTextElem.value = lastInputText;
    outputTextElem.value = lastOutputText || ""; // Use last output or empty string
    inputChars.innerHTML = lastInputText.length;
    outputChars.innerHTML = (lastOutputText || "").length;
  }

  const savedSort = localStorage.getItem("favoritesSort") || "newest";
  favoritesSort.value = savedSort;
  renderFavorites();

  const isMuted = localStorage.getItem("isMuted") === "true";
  if (isMuted) {
    muteBtn.classList.add("muted");
  } else {
    muteBtn.classList.remove("muted");
  }

  setTheme("high-contrast");

  uiLanguageSelect.value = lastUiLang;
  setUiLanguage(lastUiLang);
}

function setTheme(theme) {
  document.body.dataset.theme = theme;
}

function setLanguage(dropdown, langCode) {
  const selected = dropdown.querySelector(".selected");
  const menu = dropdown.querySelector(".dropdown-menu");
  const option = menu.querySelector(`li[data-value="${langCode}"]`);

  if (option) {
    // Update the selected display
    selected.textContent = option.textContent;
    selected.dataset.value = langCode;

    // Update the active class in the dropdown list
    const currentActive = menu.querySelector(".option.active");
    if (currentActive) {
      currentActive.classList.remove("active");
    }
    option.classList.add("active");
  }
}


dropdowns.forEach((dropdown) => {
  const toggle = dropdown.querySelector(".dropdown-toggle");
  const menu = dropdown.querySelector(".dropdown-menu");
  const searchInput = dropdown.querySelector(".search-bar input");

  toggle.addEventListener("click", () => {
    dropdown.classList.toggle("active");
    searchInput.focus();
  });

  menu.addEventListener("click", (e) => {
    const item = e.target.closest(".option");
    if (!item) return;

    // Remove active class from current dropdown's options
    const currentActive = menu.querySelector(".option.active");
    if (currentActive) {
      currentActive.classList.remove("active");
    }

    // Add active class to the clicked option
    item.classList.add("active");

    const selected = dropdown.querySelector(".selected");
    selected.textContent = item.textContent;
    selected.dataset.value = item.dataset.value;
    translate();
    savePreferences();
  });

  searchInput.addEventListener("input", () => {
    const filter = searchInput.value.toLowerCase();
    const options = menu.querySelectorAll(".options-list .option");
    const notFoundMessage = menu.querySelector(".not-found-message");
    let found = false;

    // Character counter logic
    const charCounter = dropdown.querySelector(".search-char-counter .current-chars");
    const maxLength = 30;
    let currentLength = searchInput.value.length;
    if (currentLength > maxLength) {
      searchInput.value = searchInput.value.slice(0, maxLength);
      currentLength = maxLength;
    }
    charCounter.textContent = currentLength;

    options.forEach((option) => {
      const text = option.textContent.toLowerCase();
      if (text.includes(filter)) {
        option.style.display = "";
        found = true;
      } else {
        option.style.display = "none";
      }
    });

    // Show or hide the "not found" message
    if (found) {
      notFoundMessage.style.display = "none";
    } else {
      notFoundMessage.style.display = "block";
    }
  });
});

swapBtn.addEventListener("click", () => {
  // Get current language values
  const inputLangCode = inputLanguage.dataset.value;
  const outputLangCode = outputLanguage.dataset.value;

  // Get current text values
  const inputText = inputTextElem.value;
  const outputText = outputTextElem.value;

  // Prevent swapping if input is auto-detect
  if (inputLangCode === "auto") {
    showToast("Cannot swap from 'Auto Detect'");
    return;
  }

  // Swap languages in the UI
  setLanguage(inputLanguageDropdown, outputLangCode);
  setLanguage(outputLanguageDropdown, inputLangCode);

  // Swap text content
  inputTextElem.value = outputText;
  translate(); // Retranslate the swapped text
});

document.addEventListener("click", (e) => {
  dropdowns.forEach((dropdown) => {
    if (!dropdown.contains(e.target)) {
      dropdown.classList.remove("active");
    }
  });
});

function savePreferences() {
  localStorage.setItem("inputLanguage", inputLanguage.dataset.value);
  localStorage.setItem("outputLanguage", outputLanguage.dataset.value);
}

const inputLanguage = inputLanguageDropdown.querySelector(".selected"),
  outputLanguage = outputLanguageDropdown.querySelector(".selected"),
  inputTextElem = document.querySelector("#input-text"),
  outputTextElem = document.querySelector("#output-text");

const loadingSpinner = document.querySelector(".loading-spinner");

function translate() {
  const inputText = inputTextElem.value;
  const inputLanguage =
    inputLanguageDropdown.querySelector(".selected").dataset.value;
  const outputLanguage =
    outputLanguageDropdown.querySelector(".selected").dataset.value;
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${inputLanguage}&tl=${outputLanguage}&dt=t&q=${encodeURI(
    inputText
  )}`;

  if (!inputText) {
    outputTextElem.value = "";
    outputTextElem.classList.remove("translating");
    outputChars.innerHTML = 0;
    return;
  }

  loadingSpinner.classList.add("show");
  outputTextElem.classList.add("translating");
  outputTextElem.value = ""; // Clear previous translation

  fetch(url)
    .then((response) => response.json())
    .then((json) => {
      outputTextElem.value = json[0].map((item) => item[0]).join("");
      localStorage.setItem("inputText", inputText);
      localStorage.setItem("outputText", outputTextElem.value);
      outputChars.innerHTML = outputTextElem.value.length;
      checkIfFavorited();

      // Update the input language dropdown if 'auto' was selected
      const detectedLangCode = json[2];
      if (inputLanguage === "auto" && detectedLangCode) {
        // Use the setLanguage function to update the dropdown UI and state
        if (detectedLangCode !== inputLanguageDropdown.querySelector(".selected").dataset.value) {
          setLanguage(inputLanguageDropdown, detectedLangCode);
        }
      }

      loadingSpinner.classList.remove("show");
      outputTextElem.classList.remove("translating");
    })
    .catch((error) => {
      console.error("Translation Error:", error);
      outputTextElem.value = "Error: Could not translate. Please try again.";
      loadingSpinner.classList.remove("show");
      outputTextElem.classList.remove("translating");
    });
}

// Debounce function
function debounce(func, delay) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      func.apply(this, args);
    }, delay);
  };
}

const debouncedTranslate = debounce(translate, 500);

const clearBtn = document.querySelector("#clear-btn");

inputTextElem.addEventListener("input", (e) => {
  // Limit input to 5000 characters
  if (inputTextElem.value.length > 5000) {
    inputTextElem.value = inputTextElem.value.slice(0, 5000);
  }
  inputChars.innerHTML = inputTextElem.value.length;

  // Show or hide the clear button
  if (inputTextElem.value.length > 0) {
    clearBtn.style.visibility = "visible";
    clearBtn.style.opacity = "1";
  } else {
    clearBtn.style.visibility = "hidden";
    clearBtn.style.opacity = "0";
  }

  debouncedTranslate();
});

clearBtn.addEventListener("click", () => {
  const modal = document.getElementById("confirmation-modal");
  modal.classList.add("show");
});

document.getElementById("cancel-clear-btn").addEventListener("click", () => {
  const modal = document.getElementById("confirmation-modal");
  modal.classList.remove("show");
});

document.getElementById("confirm-clear-btn").addEventListener("click", () => {
  // Perform the clear action
  inputTextElem.value = "";
  outputTextElem.value = "";
  inputChars.innerHTML = "0";
  outputChars.innerHTML = "0";

  // Also clear from localStorage
  localStorage.removeItem("inputText");
  localStorage.removeItem("outputText");

  // Hide the clear button
  clearBtn.style.visibility = "hidden";
  clearBtn.style.opacity = "0";

  // Hide the modal
  const modal = document.getElementById("confirmation-modal");
  modal.classList.remove("show");
  checkIfFavorited();
});
const uploadDocument = document.querySelector("#upload-document"),
  uploadTitle = document.querySelector("#upload-title");

const whatsNewBtn = document.getElementById("whats-new-btn");
const whatsNewModal = document.getElementById("whats-new-modal");
const closeWhatsNewBtn = document.getElementById("close-whats-new-btn");

whatsNewBtn.addEventListener("click", () => {
  whatsNewModal.classList.add("show");
});

closeWhatsNewBtn.addEventListener("click", () => {
    whatsNewModal.classList.remove("show");
    // Mark this version as seen
    const currentVersion = whatsNewModal.dataset.version;
    localStorage.setItem("lastSeenVersion", currentVersion);
});

uploadDocument.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  uploadTitle.textContent = file.name;

  const fileExtension = file.name.split('.').pop().toLowerCase();

  if (fileExtension === 'txt') {
    const reader = new FileReader();
    reader.readAsText(file);
    reader.onload = (e) => {
      inputTextElem.value = e.target.result;
      inputChars.innerHTML = inputTextElem.value.length;
      translate();
    };
  } else if (fileExtension === 'docx') {
    const reader = new FileReader();
    reader.readAsArrayBuffer(file);
    reader.onload = (e) => {
      window.docx.renderAsync(e.target.result, document.createElement("div"))
        .then(x => {
          // The library adds a newline character for each paragraph.
          // We can join them to get the full text.
          inputTextElem.value = x.innerText;
          inputChars.innerHTML = inputTextElem.value.length;
          translate();
        })
        .catch(error => {
          console.error("Error parsing .docx file:", error);
          showToast("Error: Could not read .docx file.");
        });
    };
  } else if (fileExtension === 'pdf') {
    const reader = new FileReader();
    reader.readAsArrayBuffer(file);
    reader.onload = async (e) => {
      try {
        const pdf = await pdfjsLib.getDocument(e.target.result).promise;
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items.map(item => item.str).join(' ');
          fullText += pageText + '\n'; // Add a newline between pages
        }
        inputTextElem.value = fullText.trim();
        inputChars.innerHTML = inputTextElem.value.length;
        translate();
      } catch (error) {
        console.error("Error parsing .pdf file:", error);
        const pdfError = uiTranslations[localStorage.getItem("uiLanguage") || "en"]["pdf-error"] || "Error: Could not read .pdf file.";
        showToast(pdfError);
      }
    };
  } else {
    const unsupportedFileTypeError =
      uiTranslations[localStorage.getItem("uiLanguage") || "en"][
        "unsupported-file-type"
      ] ||
      "Unsupported file type. Please upload a .txt, .docx, or .pdf file.";
    showToast(unsupportedFileTypeError);
  }
});

const downloadBtn = document.querySelector("#download-btn");

downloadBtn.addEventListener("click", (e) => {
  const outputText = outputTextElem.value;
  const outputLanguage =
    outputLanguageDropdown.querySelector(".selected").dataset.value;
  if (outputText) {
    const blob = new Blob([outputText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    // Add loading state
    downloadBtn.classList.add("loading");
    downloadBtn.disabled = true;
    downloadBtn.querySelector("span").textContent = "Downloading...";

    setTimeout(() => {
      a.download = `translated-to-${outputLanguage}.txt`;
      a.href = url;
      a.click();

      // Revert button state
      downloadBtn.classList.remove("loading");
      downloadBtn.disabled = false;
      downloadBtn.querySelector("span").textContent = "Download";
      URL.revokeObjectURL(url); // Clean up the object URL
    }, 500); // A small delay to make the animation visible
  }
});

const inputCopyBtn = document.querySelector("#input-copy-btn");

inputCopyBtn.addEventListener("click", () => {
  const inputText = inputTextElem.value;
  if (inputText) {
    navigator.clipboard.writeText(inputText).then(() => {
      showToast("Copied to clipboard!");
    });
  }
});

const copyBtn = document.querySelector("#copy-btn");

copyBtn.addEventListener("click", (e) => {
  const outputText = outputTextElem.value;
  if (outputText && !outputText.startsWith("Error:")) {
    navigator.clipboard.writeText(outputText).then(() => {
      showToast("Copied to clipboard!");
    });
  }
});

let toastTimer;
function showToast(message) {
  const toast = document.getElementById("toast-notification");
  const toastMessage = document.getElementById("toast-message");
  toastMessage.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 3000); // Hide after 3 seconds
}

function hideToast() {
  const toast = document.getElementById("toast-notification");
  toast.classList.remove("show");
  clearTimeout(toastTimer);
}

document.getElementById("toast-close-btn").addEventListener("click", () => {
  hideToast();
});


const ttsBtn = document.querySelector("#tts-btn");
const inputTtsBtn = document.querySelector("#input-tts-btn");
const muteBtn = document.querySelector("#mute-btn");

function handleTextToSpeech(text, langCode, buttonElem, dropdownElem) {
  if (!text || !("speechSynthesis" in window)) return;
  const isMuted = localStorage.getItem("isMuted") === "true";

  // If speaking, cancel it
  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
    return; // Exit after canceling
  }

  if (isMuted) return; // Don't speak if muted

  const utterance = new SpeechSynthesisUtterance(text);

  utterance.lang = langCode;

  // When speech starts, add 'speaking' class to the button
  utterance.onstart = () => {
    buttonElem.classList.add("speaking");
    dropdownElem.classList.add("speaking");
  };

  // When speech ends (naturally or by cancellation), remove 'speaking' class
  utterance.onend = () => {
    buttonElem.classList.remove("speaking");
    dropdownElem.classList.remove("speaking");
  };

  speechSynthesis.speak(utterance);
}

// Event listener for output TTS
ttsBtn.addEventListener("click", () => {
  handleTextToSpeech(outputTextElem.value, outputLanguage.dataset.value, ttsBtn, outputLanguageDropdown);
});

// Event listener for input TTS
inputTtsBtn.addEventListener("click", () => {
  const langCode = inputLanguage.dataset.value === "auto" ? "" : inputLanguage.dataset.value;
  handleTextToSpeech(inputTextElem.value, langCode, inputTtsBtn, inputLanguageDropdown);
});

// Ensure icons are reset if speech is cancelled elsewhere or finishes
speechSynthesis.onvoiceschanged = () => {
  if (!speechSynthesis.speaking) {
    inputTtsBtn.classList.remove("speaking");
    ttsBtn.classList.remove("speaking");
    inputLanguageDropdown.classList.remove("speaking");
    outputLanguageDropdown.classList.remove("speaking");
  }
};

const shareBtn = document.querySelector("#share-btn");

shareBtn.addEventListener("click", () => {
  const outputText = outputTextElem.value;

  if (outputText && !outputText.startsWith("Error:")) {
    if (navigator.share) {
      navigator.share({
        title: 'Translated Text',
        text: outputText,
      })
      .catch(error => console.error('Error sharing:', error));
    } else {
      // Fallback for browsers that don't support the Web Share API
      showToast("Share not supported. Use the copy button.");
    }
  }
});

const inputChars = document.querySelector("#input-chars");
const outputChars = document.querySelector("#output-chars");

const favoriteBtn = document.getElementById("favorite-btn");
const favoritesList = document.getElementById("favorites-list");
const favoritesSearch = document.getElementById("favorites-search");
const favoritesSort = document.getElementById("favorites-sort");

function getFavorites() {
  return JSON.parse(localStorage.getItem("favoriteTranslations")) || [];
}

function saveFavorites(favorites) {
  localStorage.setItem("favoriteTranslations", JSON.stringify(favorites));
}

function checkIfFavorited() {
  const favorites = getFavorites();
  const currentInput = inputTextElem.value;
  const currentOutput = outputTextElem.value;

  const isFavorited = favorites.some(
    (fav) => fav.input === currentInput && fav.output === currentOutput
  );

  if (isFavorited) {
    favoriteBtn.classList.add("favorited");
    favoriteBtn.name = "star";
  } else {
    favoriteBtn.classList.remove("favorited");
    favoriteBtn.name = "star-outline";
  }
}

function renderFavorites() {
  let favorites = getFavorites();
  favoritesList.innerHTML = "";

  // Sort the favorites based on the selected option
  const sortOrder = favoritesSort.value;
  if (sortOrder === "alpha") {
    favorites.sort((a, b) => a.input.localeCompare(b.input));
  } else {
    // "newest" is the default, and since we unshift new items, the array is already sorted by newest.
    // If we were to add a timestamp, we would sort by it here.
  }
  favorites.forEach((fav, index) => {
    const li = document.createElement("li");
    li.dataset.index = index; // Add index to the li for easy lookup
    li.innerHTML = `
      <div class="favorite-item-content">
        <div class="favorite-text">${fav.input} &rarr; ${fav.output}</div>
        <div class="favorite-details">${fav.from} to ${fav.to}</div>
      </div>
      <button class="remove-favorite-btn" data-index="${index}"><ion-icon name="trash-outline"></ion-icon></button>
    `;
    favoritesList.appendChild(li);
  });

  // Show or hide the "no favorites" message
  const noFavoritesMessage = document.getElementById("no-favorites-message");
  if (noFavoritesMessage) {
    if (favorites.length === 0) {
      noFavoritesMessage.style.display = "block";
    } else {
      noFavoritesMessage.style.display = "none";
    }
  }
}

favoriteBtn.addEventListener("click", () => {
  const favorites = getFavorites();
  const fromLang = languages.find(lang => lang.code === inputLanguage.dataset.value)?.name || "Auto";
  const toLang = languages.find(lang => lang.code === outputLanguage.dataset.value)?.name;
  const newFavorite = {
    input: inputTextElem.value,
    output: outputTextElem.value,
    from: fromLang,
    to: toLang,
  };

  const existingIndex = favorites.findIndex(
    (fav) => fav.input === newFavorite.input && fav.output === newFavorite.output
  );

  if (existingIndex > -1) {
    favorites.splice(existingIndex, 1); // Unfavorite
  } else {
    favorites.unshift(newFavorite); // Favorite
  }

  saveFavorites(favorites);
  renderFavorites();
  checkIfFavorited();
});

favoritesList.addEventListener("click", (e) => {
  const removeBtn = e.target.closest(".remove-favorite-btn");
  const favoriteItem = e.target.closest(".favorite-item-content");

  if (removeBtn) {
    const index = parseInt(removeBtn.dataset.index, 10);
    let favorites = getFavorites();
    favorites.splice(index, 1); // Remove the item at the specific index
    saveFavorites(favorites);
    renderFavorites();
    checkIfFavorited();
  } else if (favoriteItem) {
    const li = favoriteItem.closest("li");
    const index = parseInt(li.dataset.index, 10);
    const favorites = getFavorites();
    const clickedFav = favorites[index];

    if (clickedFav) {
      const fromLang = languages.find(lang => lang.name === clickedFav.from) || languages.find(lang => lang.code === 'auto');
      const toLang = languages.find(lang => lang.name === clickedFav.to);

      inputTextElem.value = clickedFav.input;
      outputTextElem.value = clickedFav.output;
      setLanguage(inputLanguageDropdown, fromLang.code);
      if (toLang) setLanguage(outputLanguageDropdown, toLang.code);
    }
    checkIfFavorited();
  }
});

favoritesSearch.addEventListener("input", () => {
  const filter = favoritesSearch.value.toLowerCase();
  const items = favoritesList.querySelectorAll("li");

  items.forEach(item => {
    const text = item.textContent.toLowerCase();
    if (text.includes(filter)) {
      item.style.display = "";
    } else {
      item.style.display = "none";
    }
  });
});

favoritesSort.addEventListener("change", () => {
  localStorage.setItem("favoritesSort", favoritesSort.value);
  renderFavorites();
});

favoritesSort.addEventListener("change", () => {
  localStorage.setItem("favoritesSort", favoritesSort.value);
  renderFavorites();
});

function setUiLanguage(lang) {
  const elements = document.querySelectorAll("[data-translate-key]");
  const translations = uiTranslations[lang] || uiTranslations.en;

  elements.forEach(el => {
    const key = el.dataset.translateKey;
    const translation = translations[key];

    if (translation) {
      const type = el.dataset.translateType;
      if (type === "innerHTML") {
        el.innerHTML = translation;
      } else if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        if (el.placeholder) {
          el.placeholder = translation;
        }
      } else {
        el.textContent = translation;
      }

      // Also update tooltip data attribute if it exists
      if (el.hasAttribute("data-tooltip-key")) {
        el.setAttribute("data-tooltip-text", translation);
      }
    }
  });

  localStorage.setItem("uiLanguage", lang);
}

uiLanguageSelect.addEventListener("change", (e) => {
  setUiLanguage(e.target.value);
});

loadPreferences();

function checkWhatsNew() {
    const currentVersion = whatsNewModal.dataset.version;
    const lastSeenVersion = localStorage.getItem("lastSeenVersion");

    if (currentVersion !== lastSeenVersion) {
        whatsNewModal.classList.add("show");
    }
}

// Check for updates after a short delay to let the page load
setTimeout(checkWhatsNew, 1000);

inputTextElem.focus();
