/* Flashcards Home JS */
const startFlashcardsButton = document.getElementById("startFlashcardsButton");
const deleteModal = document.getElementById("deleteModal");
const deleteModalMessage = document.getElementById("deleteModalMessage");
const deleteModalError = document.getElementById("deleteModalError");
const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const loadUserDecksContainer = document.getElementById("loadUserDecks");

if (startFlashcardsButton) {
  const typeButtons = document.querySelectorAll("[data-flashcards-type]");
  const limitPills = document.querySelectorAll(".limit-pill");
  const selectionMessage = document.getElementById("selectionMessage");

  let selectedType = null;
  let selectedLimit = "10";

  // change UI for domain cards based on whats selected
  typeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      typeButtons.forEach((btn) => {
        btn.setAttribute("aria-pressed", "false");
        btn.classList.remove("ring-4", "ring-gray-900", "ring-offset-2");
        btn.style.outline = "none";
      });

      button.setAttribute("aria-pressed", "true");
      button.classList.add("ring-4", "ring-gray-900", "ring-offset-2");
      button.style.outline = "3px solid #111827";
      button.style.outlineOffset = "3px";

      selectedType = button.dataset.flashcardsType;
      if (selectionMessage) selectionMessage.textContent = "";
    });
  });

  // change pill colors based on whats selected
  limitPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      limitPills.forEach((p) => {
        p.setAttribute("aria-pressed", "false");
        p.classList.remove(
          "bg-green-100",
          "text-green-800",
          "border-green-700",
        );
        p.classList.add("bg-white", "text-gray-800", "border-gray-300");
      });

      pill.setAttribute("aria-pressed", "true");
      pill.classList.remove("bg-white", "text-gray-800", "border-gray-300");
      pill.classList.add("bg-green-100", "text-green-800", "border-green-700");

      selectedLimit = pill.dataset.limit;
    });
  });

  // start flashcards button event listener
  startFlashcardsButton.addEventListener("click", () => {
    if (!selectedType) {
      if (selectionMessage) {
        selectionMessage.textContent = "Please select all options";
      }
      return;
    }
    // send user to flashcards.html with selected type and card limit
    window.location.href = `flashcards.html?type=${encodeURIComponent(selectedType)}&limit=${encodeURIComponent(selectedLimit)}`;
  });
}

/**
 * load user decks
 * @returns
 */
async function loadUserDecks() {
  if (!loadUserDecksContainer) return;

  try {
    const response = await fetch("/api/viewUserDecks"); // fetch user decks from server

    if (response.status === 401) {
      window.location.href = "/login.html";
      return;
    }

    if (!response.ok) {
      throw new Error("Failed to load decks");
    }

    const decks = await response.json();
    renderUserDecks(decks); // render user decks
  } catch (err) {
    console.error("Error loading user decks:", err);
    loadUserDecksContainer.innerHTML = `
      <p class="col-span-full text-sm text-red-600">
        Could not load your flashcard decks. Please refresh and try again.
      </p>
    `;
  }
}

/**
 * render user decks and create the UI for each deck
 * @param {*} decks
 * @returns
 */
function renderUserDecks(decks) {
  loadUserDecksContainer.innerHTML = "";

  if (decks.length === 0) {
    loadUserDecksContainer.innerHTML = `
      <div class="text-center text-gray-500">
        <p class="text-sm">You haven't created any flashcard decks yet.</p>
      </div>
    `;
    return;
  }

  // create the UI for each user deck
  decks.forEach((deck) => {
    const card = document.createElement("div");
    card.className =
      "flex flex-col justify-between rounded-xl border border-gray-200 bg-gray-50 p-5 transition hover:border-green-600 hover:bg-white hover:shadow-sm";

    const topRow = document.createElement("div");
    topRow.className = "flex items-start justify-between gap-2 p-4";

    const title = document.createElement("h3");
    title.className = "text-lg font-semibold text-gray-900";
    title.textContent = deck.deckTitle;

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.title = "Delete Deck";
    deleteBtn.className =
      "material-symbols-outlined rounded-full p-1 text-gray-400 transition hover:bg-rose-100 hover:text-rose-600 cursor-pointer";
    deleteBtn.style.fontSize = "20px";
    deleteBtn.textContent = "delete";

    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openDeleteModal(deck, card);
    });

    topRow.appendChild(title);
    topRow.appendChild(deleteBtn);

    const bottomRow = document.createElement("div");
    bottomRow.className = "mt-6 flex items-center p-4 justify-between";

    const countBadge = document.createElement("span");
    countBadge.className = "text-sm font-medium text-gray-600";
    countBadge.textContent = `${deck.cardCount} ${deck.cardCount === 1 ? "Card" : "Cards"}`;

    const buttonGroup = document.createElement("div");
    buttonGroup.className = "flex items-center gap-2";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className =
      "rounded-lg border border-gray-300 bg-white px-6 py-2 text-sm font-semibold text-gray-800 transition hover:bg-gray-100 cursor-pointer";
    editBtn.textContent = "Edit";

    // edit button moves user to create flashcards page
    editBtn.addEventListener("click", () => {
      window.location.href = `flashcards-create.html?deckId=${encodeURIComponent(deck.deckId)}`;
    });

    const studyBtn = document.createElement("button");
    studyBtn.type = "button";
    studyBtn.className =
      "rounded-lg bg-green-700 px-6 py-2 text-sm font-semibold text-white transition hover:bg-green-800 cursor-pointer";
    studyBtn.textContent = "Study";

    // study button moves user to flashcards page
    studyBtn.addEventListener("click", () => {
      window.location.href = `flashcards.html?deckId=${encodeURIComponent(deck.deckId)}`;
    });

    buttonGroup.appendChild(editBtn);
    buttonGroup.appendChild(studyBtn);

    bottomRow.appendChild(countBadge);
    bottomRow.appendChild(buttonGroup);

    card.appendChild(topRow);
    card.appendChild(bottomRow);
    loadUserDecksContainer.appendChild(card);
  });
}

// user can close delete modal by clicking outside the box
if (deleteModal) {
  deleteModal.addEventListener("click", (e) => {
    if (e.target === deleteModal && !confirmDeleteBtn.disabled) {
      cancelDeleteBtn.click();
    }
  });
}

/**
 * Opens delete modal to confirm deleting a deck
 * @param {*} deck
 * @param {*} cardElement
 */
function openDeleteModal(deck, cardElement) {
  deleteModalMessage.textContent = `Are you sure you want to delete ${deck.deckTitle}? All flashcards inside it will be permanently removed.`;
  deleteModalError.textContent = "";
  deleteModalError.classList.add("hidden");
  confirmDeleteBtn.disabled = false;
  confirmDeleteBtn.textContent = "Delete Deck";
  deleteModal.showModal();

  const cleanup = () => {
    confirmDeleteBtn.removeEventListener("click", onConfirm);
    cancelDeleteBtn.removeEventListener("click", onCancel);
    deleteModal.removeEventListener("cancel", onCancel);
  };

  const onCancel = (e) => {
    if (confirmDeleteBtn.disabled) {
      e?.preventDefault();
      return;
    }
    cleanup();
    deleteModal.close();
  };

  const onConfirm = async () => {
    confirmDeleteBtn.disabled = true;
    confirmDeleteBtn.textContent = "Deleting...";
    deleteModalError.classList.add("hidden");

    try {
      const res = await fetch(
        `/api/deleteUserDeck/${encodeURIComponent(deck.deckId)}`, // fetch deleteUserDeck api from server
        {
          method: "DELETE",
        },
      );

      if (!res.ok) {
        throw new Error("Failed to delete deck.");
      }

      cleanup();
      deleteModal.close();

      cardElement.style.transition = "opacity 200ms ease, transform 200ms ease";
      cardElement.style.opacity = "0";
      cardElement.style.transform = "scale(0.97)";

      setTimeout(() => {
        cardElement.remove();
        if (loadUserDecksContainer.children.length === 0) {
          renderUserDecks([]);
        }
      }, 200);
    } catch (err) {
      console.error("Delete failed:", err);
      deleteModalError.textContent =
        "Could not delete this deck. Please try again.";
      deleteModalError.classList.remove("hidden");
      confirmDeleteBtn.disabled = false;
      confirmDeleteBtn.textContent = "Delete Deck";
    }
  };

  confirmDeleteBtn.addEventListener("click", onConfirm);
  cancelDeleteBtn.addEventListener("click", onCancel);
  deleteModal.addEventListener("cancel", onCancel);
}

loadUserDecks(); // load user decks upon user entering page
