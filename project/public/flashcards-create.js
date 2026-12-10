/* Create Flashcards JS */
const flashcardSection = document.getElementById("flashcardSection");
const flashcardTextId = document.getElementById("flashcardTextId");
const addFlashcard = document.getElementById("addFlashcard");
const createFlashcardDeck = document.getElementById("createFlashcardDeck");
const deckTitleInput = document.getElementById("deckTitle");
const flashcardsErrorMsg = document.getElementById("flashcardsErrorMsg");

let flashcardCount = 0;

/**
 * Create flashcard function
 * @param {*} frontText
 * @param {*} backText
 */
function createFlashcard(frontText = "", backText = "") {
  flashcardCount++;

  const flashcardContainer = document.createElement("section");
  flashcardContainer.className =
    "rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10 mb-6";

  const flashcardHeader = document.createElement("div");
  flashcardHeader.className = "flex items-center justify-between mb-6";

  const flashcardActions = document.createElement("div");
  flashcardActions.className = "flex items-center gap-5";

  const flashcardNum = document.createElement("span");
  const reorderFlashcard = document.createElement("button");
  const removeFlashcard = document.createElement("button");
  const flashcardFrontText = document.createElement("p");
  const flashcardBackText = document.createElement("p");
  const flashcardFront = document.createElement("input");
  const flashcardBack = document.createElement("input");

  flashcardNum.textContent = `Flashcard ${flashcardCount}`;
  flashcardNum.className =
    "flashcard-number text-xl font-semibold text-gray-900";

  reorderFlashcard.type = "button";
  reorderFlashcard.textContent = "drag_handle";
  reorderFlashcard.className =
    "material-symbols-outlined cursor-grab flex items-center justify-center select-none";
  reorderFlashcard.style.fontSize = "28px";
  reorderFlashcard.style.touchAction = "none";

  removeFlashcard.type = "button";
  removeFlashcard.textContent = "delete";
  removeFlashcard.className =
    "material-symbols-outlined cursor-pointer flex items-center justify-center h-12 w-12 rounded-full bg-rose-600 hover:bg-rose-400 text-white";
  removeFlashcard.style.fontSize = "28px";

  flashcardFrontText.textContent = "Flashcard Front Text";
  flashcardBackText.textContent = "Flashcard Back Text";
  flashcardBackText.className = "mt-6";

  flashcardFront.type = "text";
  flashcardFront.maxLength = 100;
  flashcardFront.value = frontText;
  flashcardFront.className =
    "flashcard-front rounded-lg border border-gray-300 p-2 w-full";

  flashcardBack.type = "text";
  flashcardBack.maxLength = 100;
  flashcardBack.value = backText;
  flashcardBack.className =
    "flashcard-back rounded-lg border border-gray-300 p-2 w-full";

  flashcardHeader.appendChild(flashcardNum);
  flashcardActions.appendChild(reorderFlashcard);
  flashcardActions.appendChild(removeFlashcard);
  flashcardHeader.appendChild(flashcardActions);
  flashcardContainer.appendChild(flashcardHeader);
  flashcardContainer.appendChild(flashcardFrontText);
  flashcardContainer.appendChild(flashcardFront);
  flashcardContainer.appendChild(flashcardBackText);
  flashcardContainer.appendChild(flashcardBack);

  flashcardSection.appendChild(flashcardContainer);

  // remove flashcard btn
  removeFlashcard.addEventListener("click", () => {
    flashcardContainer.remove();
    updateFlashcardNumbers();
  });

  // user starts dragging
  reorderFlashcard.addEventListener("pointerdown", (e) => {
    e.preventDefault();

    document.body.style.cursor = "grabbing";
    reorderFlashcard.style.cursor = "grabbing";

    // get the flashcards position
    const rect = flashcardContainer.getBoundingClientRect();
    const offsetY = e.clientY - rect.top;
    let currentClientY = e.clientY;
    let scrollFrameId = null;

    // placeholder flashcard UI
    const placeholder = document.createElement("div");
    placeholder.style.height = `${rect.height}px`;
    placeholder.style.marginBottom = "1.5rem";
    placeholder.style.borderRadius = "0.75rem";
    placeholder.style.border = "2px dashed #d1d5db";
    placeholder.style.backgroundColor = "#f9fafb";
    flashcardSection.insertBefore(placeholder, flashcardContainer);

    flashcardContainer.classList.add("dragging");
    Object.assign(flashcardContainer.style, {
      position: "fixed",
      top: `${rect.top}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      zIndex: "50",
      pointerEvents: "none",
      boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.15)",
      transform: "scale(1.01)",
    });

    // update placeholder position when user moves flashcard around
    const updatePlaceholderPosition = (y) => {
      const afterElement = getDragAfterElement(flashcardSection, y);
      if (afterElement == null) {
        flashcardSection.appendChild(placeholder);
      } else {
        flashcardSection.insertBefore(placeholder, afterElement);
      }
    };

    const edgeThreshold = 100;
    const maxScrollSpeed = 10;

    // auto scroll so user can go up and down the page easily
    const autoScroll = () => {
      const viewportHeight = window.innerHeight;
      let scrollDelta = 0;

      if (currentClientY < edgeThreshold) {
        const intensity = 1 - Math.max(0, currentClientY) / edgeThreshold;
        scrollDelta = -Math.ceil(maxScrollSpeed * intensity);
      } else if (currentClientY > viewportHeight - edgeThreshold) {
        const intensity =
          1 - Math.max(0, viewportHeight - currentClientY) / edgeThreshold;
        scrollDelta = Math.ceil(maxScrollSpeed * intensity);
      }

      if (scrollDelta !== 0) {
        window.scrollBy(0, scrollDelta);
        updatePlaceholderPosition(currentClientY);
      }

      scrollFrameId = requestAnimationFrame(autoScroll);
    };

    scrollFrameId = requestAnimationFrame(autoScroll);

    const onPointerMove = (moveEvent) => {
      currentClientY = moveEvent.clientY;
      flashcardContainer.style.top = `${currentClientY - offsetY}px`;
      updatePlaceholderPosition(currentClientY);
    };

    // Detects when the user lets go of the mouse
    const onPointerUp = () => {
      cancelAnimationFrame(scrollFrameId);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerup", onPointerUp);

      flashcardSection.insertBefore(flashcardContainer, placeholder);
      placeholder.remove();

      flashcardContainer.classList.remove("dragging");

      document.body.style.cursor = "";
      reorderFlashcard.style.cursor = "";
      Object.assign(flashcardContainer.style, {
        position: "",
        top: "",
        left: "",
        width: "",
        zIndex: "",
        pointerEvents: "",
        boxShadow: "",
        transform: "",
      });

      updateFlashcardNumbers();
    };

    document.addEventListener("pointermove", onPointerMove);
    document.addEventListener("pointerup", onPointerUp);
  });
}

/**
 *
 * @param {*} container
 * @param {*} y
 * @returns
 */
function getDragAfterElement(container, y) {
  // collect all the cards not being dragged
  const cards = [...container.querySelectorAll("section:not(.dragging)")];

  return cards.reduce(
    (closest, child) => {
      const box = child.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;

      if (offset < 0 && offset > closest.offset) {
        return { offset, element: child };
      }

      return closest;
    },
    { offset: Number.NEGATIVE_INFINITY },
  ).element;
}

/**
 * Function that updates flashcard numbers on screen
 * Updates for things like deleting and reordering
 */
function updateFlashcardNumbers() {
  const flashcardNumbers = document.querySelectorAll(".flashcard-number");
  flashcardNumbers.forEach((flashcard, index) => {
    flashcard.textContent = `Flashcard ${index + 1}`;
  });
  flashcardCount = flashcardNumbers.length;
}

addFlashcard.type = "button";
addFlashcard.textContent = "Add Flashcard";
addFlashcard.className =
  "mt-6 flex block mx-auto rounded-lg text-green-700 bg-green-100 hover:bg-green-300 px-6 py-3 font-semibold cursor-pointer";
addFlashcard.addEventListener("click", () => createFlashcard()); // add a new flashcard when clicked

const params = new URLSearchParams(window.location.search);
const editDeckId = params.get("deckId");

/**
 * Checks whether user is updating a deck or creating a new deck
 * @returns
 */
async function initCreateOrEditPage() {
  if (!editDeckId) {
    createFlashcard(); // user is creating a new deck
    return;
  }

  // update text content if user is editing a deck
  flashcardTextId.textContent = "Update your Flashcard Deck";
  createFlashcardDeck.textContent = "Save Changes";

  try {
    const response = await fetch(
      `/api/getUserDecks/${encodeURIComponent(editDeckId)}`, // fetch the users deck from the server to edit
    );

    if (response.status === 401) {
      window.location.href = "/login.html";
      return;
    }

    if (!response.ok) {
      showDeckError("Unable to load deck for editing.");
      window.location.href = "/flashcards-home.html";
      return;
    }

    const data = await response.json();

    if (deckTitleInput && data.deck?.deckTitle) {
      deckTitleInput.value = data.deck.deckTitle;
    }

    if (data.flashcards && data.flashcards.length > 0) {
      // place users flashcards on the screen so they can edit them
      data.flashcards.forEach((card) => {
        createFlashcard(card.flashcardFront, card.flashcardBack);
      });
    } else {
      createFlashcard(); // if no flashcards are present create one empty one
    }
  } catch (err) {
    console.error("Error loading deck to edit:", err);
    showDeckError("Network error loading deck.");
  }
}

// create flashcard deck logic
createFlashcardDeck.addEventListener("click", async (e) => {
  e.preventDefault();

  const deckTitle = deckTitleInput ? deckTitleInput.value.trim() : "";

  if (!deckTitle) {
    showDeckError("Please enter a deck title.");
    return;
  }

  const cardSections = flashcardSection.querySelectorAll("section");
  const flashcards = [...cardSections].map((section) => ({
    front: section.querySelector(".flashcard-front").value.trim(),
    back: section.querySelector(".flashcard-back").value.trim(),
  }));

  if (flashcards.length === 0) {
    showDeckError("Please add at least one flashcard.");
    return;
  }

  if (flashcards.some((card) => !card.front || !card.back)) {
    showDeckError("All flashcards mush have both front and back text.");
    return;
  }

  createFlashcardDeck.disabled = true;
  const originalText = createFlashcardDeck.textContent;
  createFlashcardDeck.textContent = editDeckId ? "Saving..." : "Creating...";

  // edit or create api endpoint based on what user is doing
  const endpoint = editDeckId
    ? `/api/updateUserDeck/${encodeURIComponent(editDeckId)}`
    : "/api/createFlashcards";
  const method = editDeckId ? "PUT" : "POST";

  try {
    // send the information to the server
    const response = await fetch(endpoint, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        deckTitle,
        flashcards,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      showDeckError(data.message || "Failed to save flashcard deck.");
      return;
    }

    window.location.href = "/flashcards-home.html";
  } catch (err) {
    console.error("Error saving flashcard deck:", err);
    showDeckError("Network error. Please try again.");
  } finally {
    createFlashcardDeck.disabled = false;
    createFlashcardDeck.textContent = originalText;
  }
});

/**
 * Function to show error message
 * Errors can be no deck title, unfinished flashcards, etc.
 * @param {*} message
 * @returns
 */
function showDeckError(message) {
  if (!flashcardsErrorMsg) return;
  flashcardsErrorMsg.textContent = message;
  flashcardsErrorMsg.scrollIntoView({ behavior: "smooth", block: "center" });
}

initCreateOrEditPage();
