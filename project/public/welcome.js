/* Welcome JS */

/**
 * function to load welcome user text on the navbar
 * @returns
 */
async function loadNavbarWelcome() {
  const welcomeUser = document.getElementById("welcomeUser");

  if (!welcomeUser) return;

  try {
    const response = await fetch("/api/me"); // fetch the users name from the server

    if (!response.ok) {
      throw new Error("Failed to load user information");
    }

    const user = await response.json();

    // add welcome text
    welcomeUser.textContent = `Welcome back, ${user.firstName}!`;
  } catch (error) {
    console.error("Error loading welcome message:", error);
  }
}

// load welcome when user enters the page
loadNavbarWelcome();
