DROP DATABASE IF EXISTS PLATE;

CREATE DATABASE PLATE;

USE PLATE;

-- User Account Info
CREATE TABLE IF NOT EXISTS Users (
userId int auto_increment not null,
firstName varchar(200) not null,
lastName varchar(200) not null,
email varchar(200) not null,
passwordHash varchar(200) not null,
PRIMARY KEY (userId)
);
 
-- Topics/Categories of Questions
CREATE TABLE IF NOT EXISTS Domains(
domainId int auto_increment not null,
domainName varchar(200) not null,
PRIMARY KEY(domainId)
);

-- Add 4 Domains which all questions will be under
INSERT INTO Domains(domainName) VALUES 
('Fundamentals of Dietetics Practice'),
('Community and Public Health Nutrition'),
('Human Nutrition and Medical Nutrition Therapy'),
('Food Science and Food Systems'),
('All Domains');

-- Questions 
CREATE TABLE IF NOT EXISTS Questions(
questionId int auto_increment not null,
questionText varchar(500) not null,
questionAnswer varchar(500) not null,
explanation varchar(500) not null,
possibleAnswers varchar(1000) not null,
domainId int not null,
PRIMARY KEY (questionId),
FOREIGN KEY (domainId) REFERENCES Domains(domainId) on update cascade on delete cascade
);

-- Resource Library
CREATE TABLE IF NOT EXISTS ResourceLibrary (
    resourceId INT AUTO_INCREMENT NOT NULL,
    title VARCHAR(200) NOT NULL,
    resourceDescription VARCHAR(500) NOT NULL,
    mediaType ENUM('video', 'worksheet', 'animation', 'guide', 'podcast', 'other') NOT NULL,
    contentUrl VARCHAR(500) NOT NULL, -- Relative path (e.g. /assets/pdfs/doc.pdf) or video URL
    PRIMARY KEY (resourceId)
);

CREATE TABLE IF NOT EXISTS ResourceDomains (
    resourceId INT NOT NULL,
    domainId INT NOT NULL,
    PRIMARY KEY (resourceId, domainId),
    FOREIGN KEY (resourceId) REFERENCES ResourceLibrary(resourceId) 
        ON UPDATE CASCADE ON DELETE CASCADE,
    FOREIGN KEY (domainId) REFERENCES Domains(domainId) 
        ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS Flashcards (
	flashcardId INT AUTO_INCREMENT NOT NULL,
    flashcardFront VARCHAR (500) NOT NULL,
    flashcardBack VARCHAR (500) NOT NULL,
    domainId int not null,
    PRIMARY KEY (flashcardId),
    FOREIGN KEY (domainId) REFERENCES Domains(domainId) on update cascade on delete cascade
);

CREATE TABLE IF NOT EXISTS UserDecks (
    deckId INT AUTO_INCREMENT NOT NULL,
    userId INT NOT NULL,
    deckTitle VARCHAR(200) NOT NULL,
    PRIMARY KEY (deckId),
    FOREIGN KEY (userId) REFERENCES Users(userId)
        ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS UserFlashcards (
	userFlashcardId INT AUTO_INCREMENT NOT NULL,
    deckId INT NOT NULL,
    flashcardFront VARCHAR (500) NOT NULL,
    flashcardBack VARCHAR (500) NOT NULL,
    cardOrder INT NOT NULL,
    PRIMARY KEY (userFlashcardId),
    FOREIGN KEY (deckId) REFERENCES UserDecks(deckId)
        ON UPDATE CASCADE ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS Notes (
noteId INT AUTO_INCREMENT NOT NULL,
userId INT NOT NULL UNIQUE,
noteText varchar(1000),
PRIMARY KEY (noteId, userId),
FOREIGN KEY (userId) REFERENCES Users(userId) on update cascade on delete cascade
);

CREATE TABLE IF NOT EXISTS ExamDate (
	examDateId INT AUTO_INCREMENT NOT NULL,
    userId INT NOT NULL UNIQUE,
    dateOfExam DATE NOT NULL,
    PRIMARY KEY(examDateId, userId),
    FOREIGN KEY (userId) REFERENCES Users(userId)
    );

CREATE TABLE IF NOT EXISTS QuizHistory (
    quizId INT AUTO_INCREMENT NOT NULL,
    userId INT NOT NULL,
    quizType ENUM('domain', 'random', 'practiceExam') NOT NULL,
    domainId INT,
    totalQuestions INT NOT NULL,
    correctAnswers INT NOT NULL,
    completedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (quizId),
    FOREIGN KEY (userId) REFERENCES Users(userId)
        ON UPDATE CASCADE ON DELETE CASCADE,
    FOREIGN KEY (domainId) REFERENCES Domains(domainId)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CHECK (totalQuestions > 0),
    CHECK (correctAnswers >= 0 AND correctAnswers <= totalQuestions)
);

CREATE TABLE IF NOT EXISTS ConfidencePulse (
    pulseId INT AUTO_INCREMENT NOT NULL,
    userId INT NOT NULL,
    confidenceRating INT NOT NULL,
    submittedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (pulseId),
    FOREIGN KEY (userId) REFERENCES Users(userId)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CHECK (confidenceRating BETWEEN 1 AND 5)
);
