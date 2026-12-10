/* Flashcards JS */
const flashcardsInner = document.getElementById("flashcardsInner");

if (flashcardsInner) {
  const flashcardsMessage = document.getElementById("flashcardsMessage");
  const flashcardsProgress = document.getElementById("flashcardsProgress");
  const flashcardsFront = document.getElementById("flashcardsFront");
  const flashcardsBack = document.getElementById("flashcardsBack");
  const flipFlashcard = document.getElementById("flipFlashcard");
  const nextFlashcard = document.getElementById("nextFlashcard");
  const lastFlashcard = document.getElementById("lastFlashcard");
  const flashcardsArea = document.getElementById("flashcardsArea");

  let flashcards = [];
  let currentFlashcardIndex = 0;
  let isFlipped = false;

  /**
   * Get either user decks, random, or domain specific flashcards
   * @returns
   */
  function getFlashcardsEndpoint() {
    const params = new URLSearchParams(window.location.search);
    const deckId = params.get("deckId");
    const type = params.get("type");
    const limit = params.get("limit") || "10";

    if (deckId) {
      return `/api/getUserDecks/${encodeURIComponent(deckId)}`; // fetch user decks from server
    }

    if (type && type !== "random") {
      return `/api/domainFlashcards?domain=${encodeURIComponent(type)}&limit=${encodeURIComponent(limit)}`; // fetch domain flashcards from server
    }

    return `/api/randomFlashcards?limit=${encodeURIComponent(limit)}`; // fetch random flashcards from server
  }

  /**
   * start flashcards function that gets flashcards and displays them
   * @returns
   */
  async function startFlashcards() {
    try {
      const endpoint = getFlashcardsEndpoint();
      const response = await fetch(endpoint);

      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }

      const data = await response.json();
      flashcards = Array.isArray(data) ? data : data.flashcards;

      if (flashcards.length === 0) {
        flashcardsMessage.textContent = "No flashcards are available.";
        return;
      }

      currentFlashcardIndex = 0;
      flashcardsMessage.textContent = "";
      displayFlashcards();
    } catch (error) {
      console.error("Error loading flashcards:", error);
      flashcardsMessage.textContent = "Unable to load flashcards.";
    }
  }

  /**
   * UI function that displays flashcards on the screen
   */
  function displayFlashcards() {
    const flashcard = flashcards[currentFlashcardIndex];

    flashcardsProgress.className =
      "text-2xl text-center font-bold text-gray-900";
    flashcardsProgress.textContent = `${currentFlashcardIndex + 1} / ${flashcards.length}`;

    flashcardsInner.style.transition = "none";

    isFlipped = false;
    flashcardsInner.classList.remove("is-flipped");
    flashcardsFront.textContent = flashcard.flashcardFront;
    flashcardsBack.textContent = flashcard.flashcardBack;
    flipFlashcard.textContent = "Show Back";

    void flashcardsInner.offsetWidth;
    flashcardsInner.style.transition = "";
  }

  /**
   * flips flashcards and changes text content
   * @returns
   */
  function flipFlashcards() {
    if (flashcards.length === 0) return;

    isFlipped = !isFlipped;
    flashcardsInner.classList.toggle("is-flipped", isFlipped);
    flipFlashcard.textContent = isFlipped ? "Show Front" : "Show Back";
  }

  /**
   * animates card with a fade in animation when user goes between cards
   * @param {*} direction
   * @returns
   */
  function animateCard(direction) {
    if (!flashcardsArea) return;
    flashcardsArea.classList.remove("fadeInRight", "fadeInLeft");
    void flashcardsArea.offsetWidth;
    flashcardsArea.classList.add(
      direction === "left" ? "fadeInLeft" : "fadeInRight",
    );
  }

  // last flashcard listener
  lastFlashcard.addEventListener("click", () => {
    flashcardsMessage.textContent = "";

    if (currentFlashcardIndex > 0) {
      currentFlashcardIndex--;
      displayFlashcards();
      animateCard("left");
    }
  });

  // next flashcard listener
  nextFlashcard.addEventListener("click", () => {
    flashcardsMessage.textContent = "";

    if (currentFlashcardIndex < flashcards.length - 1) {
      currentFlashcardIndex++;
      displayFlashcards();
      animateCard("right");
    }
  });

  // keydown listener
  document.addEventListener("keydown", (event) => {
    // arrow left key for last flashcard
    if (event.key === "ArrowLeft") {
      lastFlashcard.click();
    }

    // arrow right key for next flashcard
    if (event.key === "ArrowRight") {
      nextFlashcard.click();
    }

    // space bar to flip flashcard
    if (event.code === "Space" && event.target.tagName !== "BUTTON") {
      event.preventDefault();
      flipFlashcards();
    }
  });

  flashcardsInner.addEventListener("click", flipFlashcards);
  flipFlashcard.addEventListener("click", flipFlashcards);
  startFlashcards(); // start flashcards when user enters page
}
