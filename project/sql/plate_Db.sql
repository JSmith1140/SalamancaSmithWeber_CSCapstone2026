DROP DATABASE IF EXISTS PLATE;

CREATE DATABASE PLATE;

USE PLATE;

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

-- Questions 
CREATE TABLE IF NOT EXISTS Questions(
questionId int auto_increment not null,
questionText varchar(500) not null,
questionAnswer varchar(500) not null,
domainId int not null,
PRIMARY KEY (questionId),
FOREIGN KEY (domainId) REFERENCES Domains(domainId) on update cascade on delete cascade
);