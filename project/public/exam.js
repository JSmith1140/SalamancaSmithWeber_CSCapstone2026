console.log("exam.js loaded");

const quizArea = document.getElementById("quizArea");
const questionProgress = document.getElementById("questionProgress");
const questionContainer = document.getElementById("questionContainer");
const nextButton = document.getElementById("nextQuestion");
const quizMessage = document.getElementById("quizMessage");

let questions = [];
let currentQuestionIndex = 0;
let selectedAnswers = [];

// 3-hour countdown timer
let timeLeft = 3 * 60 * 60;

const timeRemaining = document.getElementById("timeRemaining");
const timerDisplay = document.getElementById("timer");

function updateTimer() {
  const hours = Math.floor(timeLeft / 3600);
  const minutes = Math.floor((timeLeft % 3600) / 60);
  const seconds = timeLeft % 60;

  timerDisplay.textContent =
    String(hours).padStart(2, "0") +
    ":" +
    String(minutes).padStart(2, "0") +
    ":" +
    String(seconds).padStart(2, "0");

  if (timeLeft <= 0) {
    clearInterval(timerInterval);
    showResults();
    return;
  }

  timeLeft--;
}

updateTimer();

const timerInterval = setInterval(updateTimer, 1000);

nextButton.addEventListener("click", () => {
  quizMessage.textContent = "";

  if (currentQuestionIndex < questions.length - 1) {
    currentQuestionIndex++;
    displayQuestion();
  } else {
    showResults();
  }
});

// Generate a random quiz by fetching 20 questions from the question base
async function startQuiz() {
  quizArea.hidden = true;
  quizMessage.textContent = "Loading exam questions...";

  try {
    const response = await fetch("/api/randomQuiz");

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
          ? question.possibleAnswers.split("|").map((a) => a.trim())
          : [];
    });

    selectedAnswers = new Array(questions.length).fill(null);
    currentQuestionIndex = 0;

    quizArea.hidden = false;
    quizMessage.textContent = "";

    displayQuestion();
  } catch (error) {
    console.error("Error loading exam:", error);
    quizMessage.textContent = "Unable to load exam questions.";
  }
}

// change next button from gray to green if answer is selected
function updateNextButton() {
  const hasAnswer = selectedAnswers[currentQuestionIndex] !== null;

  nextButton.disabled = !hasAnswer;

  nextButton.className = hasAnswer
    ? "mt-6 rounded-lg bg-green-700 hover:bg-green-800 px-6 py-3 font-semibold text-white cursor-pointer"
    : "mt-6 rounded-lg bg-gray-300 px-6 py-3 font-semibold text-gray-500 cursor-not-allowed";
}

// Display the current question and its possible answers
function displayQuestion() {
  const question = questions[currentQuestionIndex];
  questionProgress.textContent = `${currentQuestionIndex + 1}. ${question.questionText}`;
  questionProgress.className = "text-base text-xl font-semibold mb-5";
  questionContainer.replaceChildren();

  question.possibleAnswers.forEach((answer, index) => {
    const label = document.createElement("label");
    label.className =
      "flex w-full items-center justify-start gap-1 rounded-lg p-3 text-left text-lg hover:bg-gray-50 cursor-pointer";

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
    currentQuestionIndex === questions.length - 1 ? "Submit Exam" : "Next";

  updateNextButton();
}

function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

// Helper Method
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

//Show quiz results and review of missed questions
function showResults() {
  clearInterval(timerInterval);
  if (timeRemaining) timeRemaining.style.display = "none";
  if (timerDisplay) timerDisplay.style.display = "none";

  if (timerDisplay) {
    timerDisplay.classList.add("hidden");
  }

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

  questionProgress.textContent = "Exam complete";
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

  const exitExam = document.createElement("button");
  exitExam.type = "button";
  exitExam.className =
    "mt-4 rounded-lg bg-green-700 px-6 py-3 font-semibold text-white transition hover:bg-green-800";
  exitExam.textContent = "Exit Exam";
  exitExam.addEventListener("click", () => {
    window.location.href = "quiz.html";
  });
  questionContainer.appendChild(exitExam);
}

startQuiz();
