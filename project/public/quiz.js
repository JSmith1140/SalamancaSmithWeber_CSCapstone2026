console.log("quiz.js loaded");

const startButton = document.getElementById("startQuiz");
const quizArea = document.getElementById("quizArea");
const questionProgress = document.getElementById("questionProgress");
const questionContainer = document.getElementById("questionContainer");
const nextButton = document.getElementById("nextQuestion");
const quizMessage = document.getElementById("quizMessage");

let questions = [];
let currentQuestionIndex = 0;
let selectedAnswers = [];

startButton.addEventListener("click", generateRandomQuiz);

nextButton.addEventListener("click", () => {
  // Require an answer to move forward
  if (selectedAnswers[currentQuestionIndex] === null) {
    quizMessage.textContent = "Please select an answer before proceeding.";
    return;
  }

  if (currentQuestionIndex < questions.length - 1) {
    currentQuestionIndex++;
    displayQuestion();
  }
});

// Generate a random quiz by fetching 20 questions from the question base
async function generateRandomQuiz() {
  startButton.disabled = true;
  quizMessage.textContent = "Loading questions...";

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
          ? question.possibleAnswers.split(",").map((answer) => answer.trim())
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
    label.className = "w3-block w3-padding";

    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "questionAnswer";
    radio.value = answer;
    radio.checked = selectedAnswers[currentQuestionIndex] === answer;
    radio.className = "w3-radio";

    radio.addEventListener("change", () => {
      selectedAnswers[currentQuestionIndex] = answer;
    });

    label.appendChild(radio);
    label.appendChild(document.createTextNode(` ${answer}`));

    questionContainer.appendChild(label);
  });

  nextButton.disabled = currentQuestionIndex === questions.length - 1;

  nextButton.textContent =
    currentQuestionIndex === questions.length - 1 ? "Last Question" : "Next";
}
