// flashcards.html javascript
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

  function getFlashcardsEndpoint() {
    const params = new URLSearchParams(window.location.search);
    const deckId = params.get("deckId");
    const type = params.get("type");
    const limit = params.get("limit") || "10";

    if (deckId) {
      return `/api/getUserDecks/${encodeURIComponent(deckId)}`;
    }

    if (type && type !== "random") {
      return `/api/domainFlashcards?domain=${encodeURIComponent(type)}&limit=${encodeURIComponent(limit)}`;
    }

    return `/api/randomFlashcards?limit=${encodeURIComponent(limit)}`;
  }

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

  // display the flashcards on the screen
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

  // flips flashcard from front to back
  function flipFlashcards() {
    if (flashcards.length === 0) return;

    isFlipped = !isFlipped;
    flashcardsInner.classList.toggle("is-flipped", isFlipped);
    flipFlashcard.textContent = isFlipped ? "Show Front" : "Show Back";
  }

  function animateCard(direction) {
    if (!flashcardsArea) return;
    flashcardsArea.classList.remove("fadeInRight", "fadeInLeft");
    void flashcardsArea.offsetWidth;
    flashcardsArea.classList.add(
      direction === "left" ? "fadeInLeft" : "fadeInRight",
    );
  }

  lastFlashcard.addEventListener("click", () => {
    flashcardsMessage.textContent = "";

    if (currentFlashcardIndex > 0) {
      currentFlashcardIndex--;
      displayFlashcards();
      animateCard("left");
    }
  });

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
    if (event.key === "ArrowLeft") {
      lastFlashcard.click();
    }

    if (event.key === "ArrowRight") {
      nextFlashcard.click();
    }

    if (event.code === "Space" && event.target.tagName !== "BUTTON") {
      event.preventDefault();
      flipFlashcards();
    }
  });

  flashcardsInner.addEventListener("click", flipFlashcards);
  flipFlashcard.addEventListener("click", flipFlashcards);
  startFlashcards();
}
