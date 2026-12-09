const quizArea = document.getElementById("quizArea");
const questionProgress = document.getElementById("questionProgress");
const questionContainer = document.getElementById("questionContainer");
const nextButton = document.getElementById("nextQuestion");
const quizMessage = document.getElementById("quizMessage");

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

let questions = [];
let currentQuestionIndex = 0;
let selectedAnswers = [];
quizSubmitted = false;

nextButton.addEventListener("click", () => {
  // Require an answer to move forward
  if (selectedAnswers[currentQuestionIndex] === null) {
    quizMessage.textContent = "Please select an answer before proceeding.";
    return;
  }

  quizMessage.textContent = "";

  if (currentQuestionIndex < questions.length - 1) {
    currentQuestionIndex++;
    displayQuestion();
  } else {
    showResults();
  }
});

// Fetch 20 questions for the quiz type given in the URL (?type=...)
async function startQuiz() {
  const quizType = new URLSearchParams(window.location.search).get("type");

  if (!quizType) {
    quizMessage.textContent =
      "No quiz type selected. Close this tab and choose a quiz first.";
    return;
  }

  quizMessage.textContent = "Loading questions...";

  try {
    const url =
      quizType === "random"
        ? "/api/randomQuiz"
        : `/api/domainQuiz?domain=${encodeURIComponent(quizType)}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }

    questions = await response.json();

    if (questions.length === 0) {
      quizMessage.textContent = "No questions are available.";
      return;
    }

    questions.forEach((question) => {
      question.possibleAnswers =
        typeof question.possibleAnswers === "string"
          ? question.possibleAnswers.split("|").map((answer) => answer.trim())
          : [];
    });

    selectedAnswers = new Array(questions.length).fill(null);
    currentQuestionIndex = 0;

    quizMessage.textContent = "";
    displayQuestion();
  } catch (error) {
    console.error("Error loading quiz:", error);
    quizMessage.textContent =
      "Unable to load questions. Check the browser console.";
  }
}

// Change next button from gray to green if answer is selected
function updateNextButton() {
  const hasAnswer =
    selectedAnswers[currentQuestionIndex] !== null && !quizSubmitted;

  nextButton.disabled = !hasAnswer;

  nextButton.className = hasAnswer
    ? "mt-6 rounded-lg bg-green-700 hover:bg-green-800 px-6 py-3 font-semibold text-white cursor-pointer"
    : "mt-6 rounded-lg bg-gray-300 px-6 py-3 font-semibold text-gray-500 cursor-not-allowed";
}

// Display the current question and its possible answers
function displayQuestion() {
  const question = questions[currentQuestionIndex];

  questionProgress.textContent = `Question ${currentQuestionIndex + 1} of ${questions.length}`;

  questionContainer.replaceChildren();

  const questionHeading = document.createElement("h3");
  questionHeading.textContent = question.questionText;
  questionContainer.appendChild(questionHeading);

  question.possibleAnswers.forEach((answer) => {
    const label = document.createElement("label");
    label.className =
      "flex w-full items-center justify-start gap-1 rounded-lg p-3 text-left hover:bg-gray-50 cursor-pointer";

    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "questionAnswer";
    radio.value = answer;
    radio.checked = selectedAnswers[currentQuestionIndex] === answer;
    radio.className = "h-4! w-4! p-0! m-0! shrink-0 accent-green-700";

    radio.addEventListener("change", () => {
      selectedAnswers[currentQuestionIndex] = answer;
      quizMessage.textContent = "";

      updateNextButton();
    });

    const answerText = document.createElement("span");
    answerText.textContent = answer;

    label.appendChild(radio);
    label.appendChild(answerText);

    questionContainer.appendChild(label);
  });

  nextButton.hidden = false;
  nextButton.textContent =
    currentQuestionIndex === questions.length - 1 ? "Submit Quiz" : "Next";

  updateNextButton();
}

function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

// Build a review card for a missed question
function buildReviewCard(question, chosen, number) {
  const card = document.createElement("div");
  card.className = "space-y-2 rounded-lg border border-gray-200 p-4";

  const heading = document.createElement("p");
  heading.className = "mb-2 font-medium text-gray-900";
  heading.textContent = `${number}. ${question.questionText}`;
  card.appendChild(heading);

  question.possibleAnswers.forEach((answer) => {
    const isCorrect = normalize(answer) === normalize(question.questionAnswer);
    const isChosen = normalize(answer) === normalize(chosen);

    let style = "border-gray-200 text-gray-700";
    let badgeText = "";

    if (isCorrect) {
      style = "border-green-600 bg-green-100 font-medium text-green-900";
      badgeText = "Correct answer";
    } else if (isChosen) {
      style = "border-rose-600 bg-rose-100 font-medium text-rose-900";
      badgeText = "Your answer";
    }

    const row = document.createElement("div");
    row.className = `flex w-full items-center gap-2 rounded-lg border p-3 text-left ${style}`;

    const radio = document.createElement("input");
    radio.type = "radio";
    radio.disabled = true;
    radio.checked = isChosen;
    radio.className = "h-4! w-4! p-0! m-0! shrink-0 accent-green-700";

    const text = document.createElement("span");
    text.textContent = answer;

    row.append(radio, text);

    if (badgeText) {
      const badge = document.createElement("span");
      badge.className = "ml-auto shrink-0 text-xs font-semibold uppercase";
      badge.textContent = badgeText;
      row.appendChild(badge);
    }

    card.appendChild(row);
  });

  if (question.explanation) {
    const explanation = document.createElement("p");
    explanation.className = "pt-2 text-md text-gray-600";
    explanation.textContent = `Explanation: ${question.explanation}`;
    card.appendChild(explanation);
  }

  return card;
}

// Show quiz results and review of missed questions
async function showResults() {
  // Prevent duplicate submissions
  if (quizSubmitted) return;

  quizSubmitted = true;
  nextButton.disabled = true;

  let score = 0;
  const missed = [];

  questions.forEach((question, i) => {
    const chosen = selectedAnswers[i];
    if (normalize(chosen) === normalize(question.questionAnswer)) {
      score++;
    } else {
      missed.push({ question, chosen });
    }
  });

  // Determine the type of quiz completed
  const selectedType = new URLSearchParams(window.location.search).get("type");

  const quizType = selectedType === "random" ? "random" : "domain";

  const domainId = quizType === "domain" ? Number(selectedType) : null;

  // Save quiz results to the database
  quizMessage.textContent = "Saving quiz results...";

  const saved = await saveQuizHistory(
    quizType,
    domainId,
    questions.length,
    score,
  );

  if (saved) {
    quizMessage.textContent = "Quiz results saved to your history!";
  } else {
    quizMessage.textContent = "Unable to save quiz history.";
  }

  questionProgress.textContent = "Quiz complete";
  nextButton.hidden = true;
  questionContainer.replaceChildren();

  const percent = Math.round((score / questions.length) * 100);

  const scoreHeading = document.createElement("h3");
  scoreHeading.className = "text-2xl font-bold text-gray-900";
  scoreHeading.textContent = `You scored ${score} out of ${questions.length} (${percent}%)`;
  questionContainer.appendChild(scoreHeading);

  if (missed.length === 0) {
    const perfect = document.createElement("p");
    perfect.className = "text-green-700 font-medium";
    perfect.textContent = "Perfect score! No incorrect answers.";
    questionContainer.appendChild(perfect);
  } else {
    const missedHeading = document.createElement("h4");
    missedHeading.className = "mt-4 text-lg font-semibold text-gray-900";
    missedHeading.textContent = "Questions You Missed";
    questionContainer.appendChild(missedHeading);

    missed.forEach(({ question, chosen }) => {
      const number = questions.indexOf(question) + 1;
      questionContainer.appendChild(buildReviewCard(question, chosen, number));
    });
  }

  const buttonRow = document.createElement("div");
  buttonRow.className = "mt-6 flex flex-wrap gap-3 print:hidden";

  buttonRow.style.display = "flex";
  buttonRow.style.flexWrap = "wrap";
  buttonRow.style.gap = "12px";
  buttonRow.style.marginTop = "24px";

  // Closes this tab (falls back to the quiz page if the browser won't close it)
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className =
    "rounded-lg bg-green-700 px-6 py-3 font-semibold text-white transition hover:bg-green-800";
  closeBtn.textContent = "Take Another Quiz";
  closeBtn.addEventListener("click", () => {
    window.close();
    setTimeout(() => {
      window.location.href = "quiz-selection.html";
    }, 200);
  });

  const pdfBtn = document.createElement("button");
  pdfBtn.type = "button";
  pdfBtn.className =
    "rounded-lg bg-green-700 px-6 py-3 font-semibold text-white transition hover:bg-green-800";
  pdfBtn.textContent = "Save as PDF";
  pdfBtn.addEventListener("click", saveResultsAsPdf);

  buttonRow.append(closeBtn, pdfBtn);
  questionContainer.appendChild(buttonRow);
}

// Save the quiz results as a PDF using the browser's print functionality
function saveResultsAsPdf() {
  const originalTitle = document.title;
  const date = new Date().toISOString().slice(0, 10);

  // The browser uses the page title as the default PDF filename
  document.title = `PLATE Quiz Results ${date}`;

  window.print();

  document.title = originalTitle;
}

// Save completed quiz to the user's history
async function saveQuizHistory(
  quizType,
  domainId,
  totalQuestions,
  correctAnswers,
) {
  try {
    const response = await fetch("/api/quizAttempts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        quizType,
        domainId,
        totalQuestions,
        correctAnswers,
      }),
    });

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }

    console.log("Quiz history saved successfully.");
    return true;
  } catch (error) {
    console.error("Error saving quiz history:", error);
    return false;
  }
}

startQuiz();
