const express = require('express');
const mysql = require('mysql2');
const path = require('path');

const app = express();
const port = 3000;


app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

//mysql connect

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'password', //idk yet
    database: 'PLATE'
});

//database connection error handling 

db.connect((err) => {
    if(err){
        console.error('connection to database failed', err);
 return;
    }
    console.log('connected to database');
})
//login 
let users = [ { firstName: 'first', lastName: 'last',email: 'user1', password: 'password' } ];

app.post('/login', (req, res) => {
    const { firstName, lastName, email, password } = req.body;

   
    const user = users.find(u => u.email === email && u.password === password && u.firstName === firstName && u.lastName === lastName);
    if (user) {
        res.send('Login successful');
    } else {
        res.status(401).send('Login failed');
    }
});

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});