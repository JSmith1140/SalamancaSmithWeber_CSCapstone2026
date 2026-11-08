console.log("quiz.js loaded");

const startButton = document.getElementById("startQuiz");
const quizArea = document.getElementById("quizArea");
const questionProgress = document.getElementById("questionProgress");
const questionContainer = document.getElementById("questionContainer");
const nextButton = document.getElementById("nextQuestion");
const quizMessage = document.getElementById("quizMessage");
const quizTypeButtons = document.querySelectorAll("[data-quiz-type]");

let questions = [];
let currentQuestionIndex = 0;
let selectedAnswers = [];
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

startButton.addEventListener("click", startQuiz);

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

// Generate a random quiz by fetching 20 questions from the question base
async function startQuiz() {
  const quizType = selectedQuizType;

  if (!quizType) {
    quizMessage.textContent = "Please select a quiz type first.";
    return;
  }

  quizArea.hidden = true;

  startButton.disabled = true;
  quizMessage.textContent = "Loading questions...";

  try {
    const url =
      quizType === "random"
        ? "/api/randomQuiz"
        : `/api/domainQuiz?domain=${encodeURIComponent(quizType)}`;

    console.log("Selected quiz type:", quizType);
    console.log("Fetching URL:", url);
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }

    questions = await response.json();

    //log test
    console.log(questions[0]);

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

    quizArea.hidden = false;
    quizMessage.textContent = "";
    displayQuestion();
  } catch (error) {
    console.error("Error loading quiz:", error);
    quizMessage.textContent =
      "Unable to load questions. Check the browser console.";
  } finally {
    startButton.disabled = false;
  }
}

// Display the current question and its possible answers
function displayQuestion() {
  const question = questions[currentQuestionIndex];

  questionProgress.textContent = `Question ${currentQuestionIndex + 1} of ${questions.length}`;

  questionContainer.replaceChildren();

  const questionHeading = document.createElement("h3");
  questionHeading.textContent = question.questionText;
  questionContainer.appendChild(questionHeading);

  question.possibleAnswers.forEach((answer, index) => {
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
}

function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function showResults() {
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
    missedHeading.textContent = "Questions you missed";
    questionContainer.appendChild(missedHeading);

    missed.forEach(({ question, chosen }) => {
      const card = document.createElement("div");
      card.className = "rounded-lg border border-gray-200 p-4 space-y-1";

      const text = document.createElement("p");
      text.className = "font-medium text-gray-900";
      text.textContent = question.questionText;

      const yours = document.createElement("p");
      yours.className = "text-sm text-rose-700";
      yours.textContent = `Your answer: ${chosen}`;

      const correct = document.createElement("p");
      correct.className = "text-sm text-green-700";
      correct.textContent = `Correct answer: ${question.questionAnswer}`;

      const explanation = document.createElement("p");
      explanation.className = "text-sm text-green-700";
      explanation.textContent = `Explanation: ${question.explanation}`;

      card.append(text, yours, correct, explanation);
      questionContainer.appendChild(card);
    });
  }

  const retake = document.createElement("button");
  retake.type = "button";
  retake.className =
    "mt-4 rounded-lg bg-green-700 px-6 py-3 font-semibold text-white transition hover:bg-green-800";
  retake.textContent = "Take another quiz";
  retake.addEventListener("click", () => {
    quizArea.hidden = true;
    questionContainer.replaceChildren();
    quizMessage.textContent = "";
  });
  questionContainer.appendChild(retake);
}
