# SalamancaSmithWeber_CSCapstone2026

# PLATE

**A centralized study platform for future Registered Dietitians**

Developed by **PLATECH** as a Computer Science Senior Capstone Project at Merrimack College (2026).

## Project Overview

PLATE is a web-based educational application designed to help dietetics students prepare for the Registered Dietitian (RD) registration examination. The application brings practice questions, flashcards, educational resources, and personalized study tools together in one accessible platform.

The project was developed in collaboration with a faculty project sponsor to address the challenges students face when preparing for the exam, including the extensive amount of material and the difficulty of organizing study resources and tracking progress.

## Features

- **Practice Quizzes:** Generate randomized 20-question quizzes across all four exam domains or within a selected domain.
- **Practice Exams:** Complete randomized 150-question practice exams.
- **Answer Explanations:** Review explanations for questions where explanations are available.
- **Flashcards:** Study existing flashcards or create, edit, and delete personalized flashcard decks.
- **Resource Library:** Browse, search, and filter educational resources by domain and media type.
- **Personal Notes:** Save and update study notes.
- **Quiz History:** Review recent quiz attempts and scores.
- **Exam Countdown:** Set a personal exam date and track the time remaining.
- **Confidence Pulse:** Record confidence ratings throughout the study process.
- **User Accounts:** Register and log in to access personalized study information.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | HTML, CSS, Tailwind CSS, JavaScript |
| Backend | Node.js, Express.js |
| Database | MySQL / MariaDB, mysql2 |
| Authentication | bcrypt, express-session |
| Configuration | dotenv |
| Version Control | Git, GitHub |

## System Architecture

PLATE follows a three-layer architecture:

1. **Presentation Layer:** Provides the user interface and handles user interactions.
2. **Application Layer:** Processes HTTP requests, manages authentication and sessions, and implements application logic through Express endpoints.
3. **Data Layer:** Stores educational content and personalized user information in a relational database.

The frontend communicates with the backend using HTTP requests and JSON responses. The backend executes SQL queries to retrieve and update database records.

## Getting Started

### Prerequisites

- Node.js and npm
- MySQL or MariaDB
- Git

### Installation

1. Clone the repository using its GitHub URL:

   ```bash
   git clone https://github.com/JSmith1140/SalamancaSmithWeber_CSCapstone2026.git
   ```

2. Navigate to the application directory containing `server.js` and `package.json`.

3. Install the project dependencies:

   ```bash
   npm install
   ```

4. Initialize the database using the appropriate SQL initialization script in the project's `sql` directory. Import the provided CSV datasets as described in the technical specification.

   **Warning:** Review initialization scripts before running them against an existing database. Scripts containing `DROP DATABASE` will delete existing data.

5. Create a `.env` file in the same directory as `server.js`:

   ```env
   DB_HOST=localhost
   DB_USER=your_database_username
   DB_PASSWORD=your_database_password
   DB_NAME=PLATE
   PORT=3000
   SESSION_SECRET=replace_with_a_long_random_secret
   ```

   Match the database name and credentials to your local configuration. Never commit the `.env` file or real credentials to GitHub.

6. Start the application:

   ```bash
   node server.js
   ```

7. Open the application in your browser:

   ```text
   http://localhost:3000
   ```

## Database

The relational database organizes shared educational content and user-specific data into the following tables:

| Table | Purpose |
| --- | --- |
| Users | User accounts and password hashes |
| Domains | Exam subject categories |
| Questions | Quiz and practice exam questions |
| Flashcards | Shared study flashcards |
| ResourceLibrary | Educational resources |
| ResourceDomains | Associations between resources and domains |
| Notes | Personal study notes |
| QuizHistory | Completed quiz attempts |
| ExamDate | Personal exam dates |
| ConfidencePulse | User confidence ratings |
| UserDecks | Custom flashcard decks |
| UserFlashcards | Flashcards within custom decks |

Table names are case-sensitive on some database servers, including typical Linux installations. Ensure the SQL queries match the deployed schema.

## Security

- Passwords are hashed using bcrypt rather than stored as plaintext.
- Express sessions identify authenticated users across requests.
- Parameterized SQL queries are used for user-supplied database values.
- Environment variables are used to configure database credentials and session secrets.

## Deployment and Maintenance

PLATE has been deployed on a Merrimack College Linux server. Production configuration, database recovery, dataset imports, API documentation, and maintenance procedures are described in the project's technical specification.

## Live Application

PLATE is deployed on Merrimack College's server and can be accessed
using the following link:

[Launch PLATE](http://cs.merrimack.edu:49171)

**Note:** The application is only accessible while the server is running.
Availability may vary due to server maintenance or hosting limitations.

## Future Improvements

- Expand the question bank and answer explanations.
- Add more educational resources and flashcards.
- Introduce more detailed study progress analytics.
- Continue improving the application based on student feedback.

## Development Team

**PLATECH — Merrimack College, Computer Science Senior Capstone, 2026**

- Laura Salamanca
- Jacob Smith
- Abbigail Weber

## Acknowledgments

Thank you to our faculty project sponsor and the Merrimack College dietetics students for their collaboration, feedback, and enthusiasm throughout the development of PLATE.

## Support

For technical assistance or academic inquiries, refer to the Contact page within the application.
