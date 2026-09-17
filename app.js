const loginForm = document.getElementById('loginForm');
const firstNameInput = document.getElementById('firstName');
const lastNameInput = document.getElementById('lastName');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');

loginForm.addEventListener('submit', async function(event){
    event.preventDefault();  

    const email= emailInput.value;
    const password = passwordInput.value;
    const firstName = firstNameInput.value;
    const lastName = lastNameInput.value;

    if (!email || !password || !firstName || !lastName) {
        alert('Please fill in all fields');
        return;
    }
    loginUser(email, password, firstName, lastName);
});


async function loginUser(email, password, firstName, lastName) {
    try{ 
        const response = await fetch('/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password, firstName, lastName })
            
        });
        const data = await response.json();

        if (response.ok) {
            alert('Login successful');
        } else {
            alert(data.message);
        }

    } catch(error){
        console.error("error logging in:", error);
        alert('could not log in to server');
    }
}