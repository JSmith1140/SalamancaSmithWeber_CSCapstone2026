const logoutButton = document.getElementById("logoutButton");

async function logoutUser() {
  try {
    const response = await fetch("/api/logout", {
      method: "POST",
    });

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }

    localStorage.removeItem("firstName");

    window.location.replace("login.html");
  } catch (error) {
    console.error("Error logging out:", error);
    alert("Unable to log out. Please try again.");
  }
}

if (logoutButton) {
  logoutButton.addEventListener("click", logoutUser);
}
