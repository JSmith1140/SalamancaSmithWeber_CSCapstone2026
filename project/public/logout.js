const logoutButton = document.getElementById("logoutButton");

let selectedConfidence = null;
let pulseSaved = false;

// Create the pulse question modal
function createPulseModal() {
  const modal = document.createElement("dialog");

  modal.id = "pulseModal";
  modal.className = "pulse-modal";
  modal.setAttribute("aria-labelledby", "pulseTitle");

  modal.innerHTML = `
    <div class="pulse-card">

      <button type="button" id="closePulse"
        class="pulse-close" aria-label="Close">
        &times;
      </button>

      <h2 id="pulseTitle">Before you go...</h2>

      <p class="pulse-question">
        How confident are you feeling after today's study session?
      </p>

      <p class="pulse-description">
        Take a moment to reflect on your progress.
      </p>

      <div class="pulse-options">

        <button type="button" class="pulse-option"
          data-rating="1" aria-label="Not confident"
          aria-pressed="false">
          <span>😟</span>
          <span>1</span>
        </button>

        <button type="button" class="pulse-option"
          data-rating="2" aria-label="Slightly confident"
          aria-pressed="false">
          <span>🙁</span>
          <span>2</span>
        </button>

        <button type="button" class="pulse-option"
          data-rating="3" aria-label="Somewhat confident"
          aria-pressed="false">
          <span>😐</span>
          <span>3</span>
        </button>

        <button type="button" class="pulse-option"
          data-rating="4" aria-label="Confident"
          aria-pressed="false">
          <span>🙂</span>
          <span>4</span>
        </button>

        <button type="button" class="pulse-option"
          data-rating="5" aria-label="Very confident"
          aria-pressed="false">
          <span>😁</span>
          <span>5</span>
        </button>

      </div>

      <div class="pulse-scale">
        <span>Not confident</span>
        <span>Very confident</span>
      </div>

      <p id="pulseMessage" role="status"></p>

      <button type="button" id="submitPulse"
        class="pulse-submit" disabled>
        Submit & Sign Out
      </button>

      <button type="button" id="skipPulse"
        class="pulse-skip">
        Skip and sign out
      </button>

    </div>
  `;

  // Add modal to the HTML page
  document.body.appendChild(modal);

  const options = modal.querySelectorAll(".pulse-option");
  const submitButton = document.getElementById("submitPulse");
  const skipButton = document.getElementById("skipPulse");
  const closeButton = document.getElementById("closePulse");
  const pulseMessage = document.getElementById("pulseMessage");

  const confidenceLabels = {
    1: "Not confident",
    2: "Slightly confident",
    3: "Somewhat confident",
    4: "Confident",
    5: "Very confident",
  };

  // Handle rating selection
  options.forEach((option) => {
    option.addEventListener("click", () => {
      selectedConfidence = Number(option.dataset.rating);

      // Remove previous selection
      options.forEach((btn) => {
        btn.classList.remove("selected");
        btn.setAttribute("aria-pressed", "false");
      });

      // Highlight selected rating
      option.classList.add("selected");
      option.setAttribute("aria-pressed", "true");

      pulseMessage.textContent = confidenceLabels[selectedConfidence];

      submitButton.disabled = false;
    });
  });

  // Submit rating and sign out
  submitButton.addEventListener("click", submitPulse);

  // Skip question and sign out
  skipButton.addEventListener("click", async () => {
    setPulseBusy(true);

    try {
      await logoutUser();
    } catch (error) {
      pulseMessage.textContent = "Unable to sign out. Please try again.";

      setPulseBusy(false);
    }
  });

  // Close modal without signing out
  closeButton.addEventListener("click", () => {
    modal.close();
  });

  // Prevent closing while saving
  modal.addEventListener("cancel", (event) => {
    if (skipButton.disabled) {
      event.preventDefault();
    }
  });
}

// Display pulse modal
function openPulseModal() {
  const modal = document.getElementById("pulseModal");

  selectedConfidence = null;

  modal.querySelectorAll(".pulse-option").forEach((option) => {
    option.classList.remove("selected");
    option.setAttribute("aria-pressed", "false");
  });

  document.getElementById("pulseMessage").textContent = pulseSaved
    ? "Your response has already been saved."
    : "";

  setPulseBusy(false);

  modal.showModal();
}

// Disable buttons while saving or signing out
function setPulseBusy(busy) {
  document.querySelectorAll(".pulse-option").forEach((option) => {
    option.disabled = busy || pulseSaved;
  });

  document.getElementById("submitPulse").disabled =
    busy || (!selectedConfidence && !pulseSaved);

  document.getElementById("skipPulse").disabled = busy;
  document.getElementById("closePulse").disabled = busy;
}

// Save confidence rating to database
async function submitPulse() {
  if (!selectedConfidence && !pulseSaved) return;

  const pulseMessage = document.getElementById("pulseMessage");

  setPulseBusy(true);

  try {
    if (!pulseSaved) {
      pulseMessage.textContent = "Saving your response...";

      const response = await fetch("/api/confidencePulse", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          confidenceRating: selectedConfidence,
        }),
      });

      if (!response.ok) {
        throw new Error("Unable to save confidence rating.");
      }

      pulseSaved = true;
    }

    pulseMessage.textContent = "Signing out...";

    // Log out after successfully saving rating
    await logoutUser();
  } catch (error) {
    console.error("Error submitting pulse:", error);

    pulseMessage.textContent = pulseSaved
      ? "Response saved. Please try signing out again."
      : "Unable to save your response. Please try again.";

    setPulseBusy(false);
  }
}

// Destroy session and redirect to login page
async function logoutUser() {
  const response = await fetch("/api/logout", {
    method: "POST",
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  localStorage.removeItem("firstName");

  window.location.replace("login.html");
}

// Initialize pulse modal and logout button
if (logoutButton) {
  createPulseModal();

  logoutButton.addEventListener("click", openPulseModal);
}
