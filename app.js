const loginForm = document.getElementById('loginForm');
const firstNameInput = document.getElementById('firstName');
const lastNameInput = document.getElementById('lastName');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');

loginForm.addEventListener('submit', function(event){
    event.preventDefault();  // Prevent default form submission
    const username = usernameInput.value;
    const password = passwordInput.value;
    const firstName = firstNameInput.value;
    const lastName = lastNameInput.value;

    if (!username || !password || !firstName || !lastName) {
        alert('Please fill in all fields');
        return;
    }
    loginUser(username, password, firstName, lastName);
});


function loginUser(username, password, firstName, lastName) {
    console.log('logging in user: ', username);}