async function loadNavbarWelcome() {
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

loadNavbarWelcome();
