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
('Food Science and Food Systems');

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
CREATE TABLE IF NOT EXISTS ResourceLibrary(
resourceId int auto_increment not null,
title varchar(200) not null,
resourceDescription varchar(500) not null,
mediaType varchar(200) not null,
domainId int not null,
PRIMARY KEY(resourceId),
FOREIGN KEY (domainId) REFERENCES Domains(domainId) on update cascade on delete cascade
);