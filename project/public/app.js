const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const firstNameInput = document.getElementById("firstName");
const lastNameInput = document.getElementById("lastName");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const togglePasswordBtn = document.getElementById("togglePasswordBtn");
const eyeIcon = document.getElementById("eyeIcon");
const errorMessage = document.getElementById("errorMessage");

// Eye Icon toggle ON/OFF
if (togglePasswordBtn && passwordInput && eyeIcon) {
  togglePasswordBtn.addEventListener("click", function () {
    const isPassword = passwordInput.getAttribute("type") === "password";

    passwordInput.setAttribute("type", isPassword ? "text" : "password");

    eyeIcon.textContent = isPassword ? "visibility" : "visibility_off";
  });
}

// Event listener for the registration form submission
if (registerForm) {
  registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = emailInput.value;
    const password = passwordInput.value;
    const firstName = firstNameInput.value;
    const lastName = lastNameInput.value;

    if (!email || !password || !firstName || !lastName) {
      alert("Please fill in all fields");
      return;
    }

    registerUser(email, password, firstName, lastName);
  });
}

// Function to register a new user with the server
async function registerUser(email, password, firstName, lastName) {
  try {
    const response = await fetch("/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password, firstName, lastName }),
    });
    const data = await response.json();

    if (response.ok) {
      alert("Registration successful!");
    } else {
      const errorMessage = document.getElementById("errorMessage");
      errorMessage.textContent = data.message;
      errorMessage.hidden = false;
    }
  } catch (error) {
    console.error("error logging in:", error);
    alert("could not log in to server");
  }
}

// Event listener for the login form submission
if (loginForm) {
  loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = emailInput.value;
    const password = passwordInput.value;

    if (!email || !password) {
      alert("Please fill in all fields");
      return;
    }
    loginUser(email, password);
  });
}

// Function to login a user
async function loginUser(email, password) {
  try {
    const response = await fetch("/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json();

    if (response.ok) {
      window.location.replace("home.html"); // if login is successful move the user to the home page
    } else {
      const errorMessage = document.getElementById("errorMessage");
      errorMessage.textContent = data.message;
      errorMessage.hidden = false;
    }
  } catch (error) {
    console.error("error logging in:", error);
    alert("could not log in to server");
  }
}
