const express = require('express');
const app = express();
const port = 3000;

// Middleware to parse JSON bodies
app.use(express.json());

// Placeholder for storing users (in-memory)
let users = [ { firstName: 'first', lastName: 'last',username: 'user1', password: 'password' } ];

app.post('/login', (req, res) => {
    const { firstName, lastName, username, password } = req.body;

    // Simulate user authentication
    const user = users.find(u => u.username === username && u.password === password && u.firstName === firstName && u.lastName === lastName);
    if (user) {
        res.send('Login successful');
    } else {
        res.status(401).send('Login failed');
    }
});

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});