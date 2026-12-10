/* Exam JS */
const examArea = document.getElementById("examArea");
const questionProgress = document.getElementById("questionProgress");
const questionContainer = document.getElementById("questionContainer");
const nextButton = document.getElementById("nextQuestion");
const examMessage = document.getElementById("examMessage");

let questions = [];
let currentQuestionIndex = 0;
let selectedAnswers = [];

// 3-hour countdown timer
let timeLeft = 3 * 60 * 60;

const timeRemaining = document.getElementById("timeRemaining");
const timerDisplay = document.getElementById("timer");

/**
 * Updated the 3 hour timer and showResults when the timer hits 0
 * @returns
 */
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

// Next button to move onto the next question
nextButton.addEventListener("click", () => {
  examMessage.textContent = "";

  // checks if current question is not last question
  if (currentQuestionIndex < questions.length - 1) {
    currentQuestionIndex++; // move onto the next question and display
    displayQuestion();
  } else {
    showResults(); // show results if theres no more questions
  }
});

// Generate a random exam by fetching 150 questions from the question base
async function startExam() {
  examArea.hidden = true;
  examMessage.textContent = "Loading exam questions...";

  try {
    const response = await fetch("/api/exam"); // recieve questions from server

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }

    questions = await response.json();

    if (questions.length === 0) {
      examMessage.textContent = "No questions are available.";
      return;
    }

    // place every question into an array
    questions.forEach((question) => {
      question.possibleAnswers =
        typeof question.possibleAnswers === "string"
          ? question.possibleAnswers.split("|").map((a) => a.trim())
          : [];
    });

    selectedAnswers = new Array(questions.length).fill(null);
    currentQuestionIndex = 0;

    examArea.hidden = false;
    examMessage.textContent = "";

    displayQuestion();
  } catch (error) {
    console.error("Error loading exam:", error);
    examMessage.textContent = "Unable to load exam questions.";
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

  // Create UI for every quetion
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

    // listen and save the users answer
    radio.addEventListener("change", () => {
      selectedAnswers[currentQuestionIndex] = answer; // place all answers into an array
      examMessage.textContent = "";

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

/**
 * Function that shows the results of the exam once submitted
 * Shows total score
 * Shows score by domain
 * Shows missed questions with explanations under each of them
 * Exit Exam button and Save as PDF button
 */
function showResults() {
  clearInterval(timerInterval);
  if (timeRemaining) timeRemaining.style.display = "none";
  if (timerDisplay) timerDisplay.style.display = "none";

  if (timerDisplay) {
    timerDisplay.classList.add("hidden"); // hide timer
  }

  let score = 0;
  const missed = [];
  let domain1Score = 0;
  let domain1Total = 0;
  let domain2Score = 0;
  let domain2Total = 0;
  let domain3Score = 0;
  let domain3Total = 0;
  let domain4Score = 0;
  let domain4Total = 0;

  // check each question and tally up the score for each domain
  questions.forEach((question, i) => {
    const chosen = selectedAnswers[i];
    const isCorrect = normalize(chosen) === normalize(question.questionAnswer);
    const domainId = Number(question.domainId);

    if (domainId === 1) domain1Total++;
    else if (domainId === 2) domain2Total++;
    else if (domainId === 3) domain3Total++;
    else if (domainId === 4) domain4Total++;

    if (isCorrect) {
      score++;
      if (domainId === 1) domain1Score++;
      else if (domainId === 2) domain2Score++;
      else if (domainId === 3) domain3Score++;
      else if (domainId === 4) domain4Score++;
    } else {
      missed.push({ question, chosen });
    }
  });

  questionProgress.textContent = "Exam Complete";
  questionProgress.className = "font-semibold text-3xl mb-5";
  nextButton.hidden = true;
  questionContainer.replaceChildren();

  // calculate all score percentages
  const percent = Math.round((score / questions.length) * 100);
  const domain1Percent =
    domain1Total > 0 ? Math.round((domain1Score / domain1Total) * 100) : 0;
  const domain2Percent =
    domain2Total > 0 ? Math.round((domain2Score / domain2Total) * 100) : 0;
  const domain3Percent =
    domain3Total > 0 ? Math.round((domain3Score / domain3Total) * 100) : 0;
  const domain4Percent =
    domain4Total > 0 ? Math.round((domain4Score / domain4Total) * 100) : 0;

  const scoreHeading = document.createElement("h3");
  scoreHeading.className = "text-2xl font-bold text-gray-900";
  scoreHeading.textContent = `You scored ${score} out of ${questions.length} (${percent}%)`;
  questionContainer.appendChild(scoreHeading);

  const domainCard = document.createElement("div");
  domainCard.className =
    "mt-6 space-y-4 rounded-xl border-2 border-gray-300 bg-white p-6 shadow-sm";

  const questionCard = document.createElement("div");
  questionCard.className =
    "mt-6 space-y-4 rounded-xl border-2 border-gray-300 bg-white p-6 shadow-sm";

  const domainScoreHeading = document.createElement("h4");
  domainScoreHeading.className =
    "mb-4 border-b border-gray-200 pb-3 text-xl font-bold text-gray-900";
  domainScoreHeading.textContent = "Score by Domain:";

  domainCard.appendChild(domainScoreHeading);

  // array containing all needed values for each domain
  const domains = [
    {
      label: "Domain 1",
      score: domain1Score,
      total: domain1Total,
      pct: domain1Percent,
    },
    {
      label: "Domain 2",
      score: domain2Score,
      total: domain2Total,
      pct: domain2Percent,
    },
    {
      label: "Domain 3",
      score: domain3Score,
      total: domain3Total,
      pct: domain3Percent,
    },
    {
      label: "Domain 4",
      score: domain4Score,
      total: domain4Total,
      pct: domain4Percent,
    },
  ];

  // for each domain create the UI and display the scores
  domains.forEach(({ label, score, total, pct }) => {
    const wrapper = document.createElement("div");
    wrapper.style.marginTop = "12px";

    // Header row matching the bar's maxWidth
    const headerRow = document.createElement("div");
    headerRow.style.display = "flex";
    headerRow.style.justifyContent = "space-between";
    headerRow.style.alignItems = "baseline";
    headerRow.style.width = "100%";
    headerRow.style.maxWidth = "2000px";
    headerRow.style.marginBottom = "6px";

    const titleSpan = document.createElement("span");
    titleSpan.className = "text-lg font-semibold text-gray-800";
    titleSpan.textContent = `${label}: ${score} out of ${total}`;

    const pctSpan = document.createElement("span");
    pctSpan.className = "text-lg font-semibold text-gray-800";
    pctSpan.textContent = `${pct}%`;

    headerRow.append(titleSpan, pctSpan);

    // Gray background track
    const barTrack = document.createElement("div");
    barTrack.style.width = "100%";
    barTrack.style.maxWidth = "2000px";
    barTrack.style.height = "12px";
    barTrack.style.backgroundColor = "#e5e7eb";
    barTrack.style.borderRadius = "9999px";
    barTrack.style.overflow = "hidden";

    // Colored fill bar
    const barFill = document.createElement("div");
    barFill.style.height = "100%";
    barFill.style.width = `${pct}%`;
    // change color based on grade
    if (pct < 50) {
      barFill.style.backgroundColor = "#e11d48";
    } else if (pct < 80) {
      barFill.style.backgroundColor = "#eab308";
    } else {
      barFill.style.backgroundColor = "#15803d";
    }
    barFill.style.borderRadius = "9999px";
    barFill.style.transition = "width 0.5s ease";

    barTrack.appendChild(barFill);
    wrapper.append(headerRow, barTrack);
    domainCard.appendChild(wrapper);
  });
  questionContainer.appendChild(domainCard);

  if (missed.length === 0) {
    // UI for if user gets a perfect score
    const perfect = document.createElement("p");
    perfect.className = "text-green-700 font-medium";
    perfect.textContent = "Perfect score! No incorrect answers.";
    questionCard.appendChild(perfect);
    questionContainer.appendChild(questionCard);
  } else {
    const missedHeading = document.createElement("h4");
    missedHeading.className = "mt-4 text-xl font-semibold text-gray-900";
    missedHeading.textContent = "Questions You Missed";
    questionCard.appendChild(missedHeading);

    // display each missed question
    missed.forEach(({ question, chosen }) => {
      const number = questions.indexOf(question) + 1;
      questionCard.appendChild(buildReviewCard(question, chosen, number));
      questionContainer.appendChild(questionCard);
    });
  }
  const buttonRow = document.createElement("div");
  buttonRow.className = "mt-6 flex flex-wrap gap-3 print:hidden";

  buttonRow.style.display = "flex";
  buttonRow.style.flexWrap = "wrap";
  buttonRow.style.gap = "12px";
  buttonRow.style.marginTop = "24px";

  // Exit exam button
  const exitExam = document.createElement("button");
  exitExam.type = "button";
  exitExam.className =
    "mt-4 rounded-lg bg-green-700 px-6 py-3 font-semibold text-white transition hover:bg-green-800";
  exitExam.textContent = "Exit Exam";
  exitExam.addEventListener("click", () => {
    window.location.href = "quiz.html"; // when clicked bring user back to quiz.html
  });

  // PDF button
  const pdfBtn = document.createElement("button");
  pdfBtn.type = "button";
  pdfBtn.className =
    "mt-4 rounded-lg bg-green-700 px-6 py-3 font-semibold text-white transition hover:bg-green-800";
  pdfBtn.textContent = "Save as PDF";
  pdfBtn.addEventListener("click", saveResultsAsPdf); // when clicked display call saveResultsAsPdf function

  buttonRow.append(exitExam, pdfBtn);
  questionContainer.appendChild(buttonRow);
}

// Save the exam results as a PDF using the browser's print functionality
function saveResultsAsPdf() {
  const originalTitle = document.title;
  const date = new Date().toISOString().slice(0, 10);

  // The browser uses the page title as the default PDF filename
  document.title = `PLATE Exam Results ${date}`;

  window.print();

  document.title = originalTitle;
}

// start exam when user enters the page
startExam();
