const startButton = document.getElementById("startQuiz");
const quizMessage = document.getElementById("quizMessage");
const quizTypeButtons = document.querySelectorAll("[data-quiz-type]");

// Display welcome message for the logged-in user
async function loadWelcomeMessage() {
  const welcomeUser = document.getElementById("welcomeUser");

  if (!welcomeUser) return;

  try {
    const response = await fetch("/api/me");

    if (!response.ok) {
      throw new Error("Failed to load user information");
    }

    const user = await response.json();

    welcomeUser.textContent = `Welcome back, ${user.firstName}!`;
  } catch (error) {
    console.error("Error loading welcome message:", error);
  }
}

loadWelcomeMessage();

let selectedQuizType = null;

// Quiz type selection
quizTypeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedQuizType = button.dataset.quizType;

    quizTypeButtons.forEach((quizButton) => {
      quizButton.setAttribute("aria-pressed", "false");
    });
    button.setAttribute("aria-pressed", "true");

    quizMessage.textContent = "";
  });
});

// Open the quiz in a new tab
startButton.addEventListener("click", () => {
  if (!selectedQuizType) {
    quizMessage.textContent = "Please select a quiz type first.";
    return;
  }

  const url = `quiz-session.html?type=${encodeURIComponent(selectedQuizType)}`;
  const newTab = window.open(url, "_blank");

  // Check if the new tab was blocked by the browser
  if (!newTab) {
    quizMessage.textContent =
      "Your browser blocked the new tab. Please allow pop-ups for this site and try again.";
    return;
  }

  quizMessage.textContent = "";
});
