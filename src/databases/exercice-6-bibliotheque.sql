
DROP TABLE IF EXISTS Auteur ;
CREATE TABLE Auteur (
	NumAuteur int NOT NULL,   -- Numéro de l'auteur (clé primaire)
	Nom varchar(50) COLLATE NOCASE,
	Prénom varchar(50) COLLATE NOCASE,
	Nationalité varchar(50) COLLATE NOCASE,
	PRIMARY KEY (NumAuteur)
);

INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (1, 'Guddebuer', 'Jacques', 'LUX');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (2, 'Zweistein', 'Albert', 'ALL');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (3, 'Dumas', 'Alexandre', 'FRA');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (4, 'Van Kerckhoven', 'Nico', 'BEL');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (5, 'Moto', 'Yama', 'JAP');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (6, 'Brown', 'Dan', 'AME');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (7, 'Gibson', 'Margaret', 'ANG');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (8, 'Susanj', 'Jeanne', 'FRA');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (9, 'Kohl', 'Helmut', 'ALL');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (10, 'Klinsmann', 'Jürgen', 'ALL');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (11, 'Köpke', 'Andreas', 'ALL');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (12, 'Armstrong', 'Lance', 'AME');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (13, 'Masson', 'Luc', 'BEL');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (14, 'Bley', 'Jean-Jacques', 'LUX');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (15, 'Poe', 'Edgar Allan', 'ANG');
INSERT INTO Auteur (NumAuteur, Nom, Prénom, Nationalité) VALUES (16, 'Firgau', 'Amadeus', 'ALL');


DROP TABLE IF EXISTS Livre ;
CREATE TABLE Livre (
	NumLivre int NOT NULL,                 -- Numéro du livre (clé primaire)
	Titre varchar(50) COLLATE NOCASE,      -- Titre du livre
	Genre varchar(50) COLLATE NOCASE,      -- Roman, Policier, Action, ...
	Langue varchar(50) COLLATE NOCASE,     -- ALL, ANG, FRA, AUT, ...
	PRIMARY KEY (NumLivre)
);

INSERT INTO Livre (NumLivre, Titre, Genre, Langue) VALUES (1, 'Da Vinci Code', 'Policier', 'ANG');
INSERT INTO Livre (NumLivre, Titre, Genre, Langue) VALUES (2, 'Mein Leben', 'Biographie', 'ALL');
INSERT INTO Livre (NumLivre, Titre, Genre, Langue) VALUES (3, 'The Day after tomorrow', 'Action', 'ANG');
INSERT INTO Livre (NumLivre, Titre, Genre, Langue) VALUES (4, 'Le Restaurant de la Peur', 'Horreur', 'FRA');
INSERT INTO Livre (NumLivre, Titre, Genre, Langue) VALUES (5, 'Windows 2099', 'Informatique', 'ANG');
INSERT INTO Livre (NumLivre, Titre, Genre, Langue) VALUES (6, 'Camille where is Jeanny', 'Roman', 'ANG');
INSERT INTO Livre (NumLivre, Titre, Genre, Langue) VALUES (7, 'Fussball', 'Biographie', 'ALL');
INSERT INTO Livre (NumLivre, Titre, Genre, Langue) VALUES (8, 'Bayern München', 'Technique', 'ALL');
INSERT INTO Livre (NumLivre, Titre, Genre, Langue) VALUES (9, 'Le passage de la Lune', 'Technique', 'FRA');
INSERT INTO Livre (NumLivre, Titre, Genre, Langue) VALUES (10, 'Wonderland Avenue', 'Policier', 'FRA');
INSERT INTO Livre (NumLivre, Titre, Genre, Langue) VALUES (11, 'Das Schlangenei', 'Roman', 'ALL');


DROP TABLE IF EXISTS Exemplaire ;
CREATE TABLE Exemplaire (
	NumExemplaire int NOT NULL,   -- Numéro de l'exemplaire (clé primaire)
	NumLivre int,                 -- Numéro du livre (clé étrangère)
	DateAchat datetime,           -- Date d'achat de l'exemplaire'
	PRIMARY KEY (NumExemplaire),
  CONSTRAINT LivreExemplaire FOREIGN KEY (NumLivre) REFERENCES Livre (NumLivre)
);

INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (1, 1, '1998-02-13');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (2, 6, '1998-06-06');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (3, 3, '1998-03-19');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (4, 8, '1998-03-19');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (5, 9, '1998-02-02');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (6, 4, '1998-01-01');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (7, 2, '1998-06-06');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (8, 5, '1998-09-02');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (9, 3, '1998-08-19');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (10, 7, '1998-01-01');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (11, 9, '1998-10-19');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (12, 1, '1998-02-13');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (13, 2, '1998-09-02');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (14, 4, '1998-08-19');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (15, 5, '1998-10-11');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (16, 6, '1998-03-24');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (17, 7, '1998-02-13');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (18, 6, '1998-06-06');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (19, 5, '1998-12-24');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (20, 4, '1998-08-19');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (21, 6, '1998-02-10');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (22, 11, '1998-01-26');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (23, 11, '1998-02-28');
INSERT INTO Exemplaire (NumExemplaire, NumLivre, DateAchat) VALUES (24, 9, '1998-12-19');


DROP TABLE IF EXISTS AuteurLivre ;
CREATE TABLE AuteurLivre (
	NumAuteur int NOT NULL,   -- Numéro de l'auteur (clé étrangère)
	NumLivre int NOT NULL,    -- Numéro du livre (clé étrangère)
	PRIMARY KEY (NumAuteur, NumLivre),
  CONSTRAINT AuteurAuteurLivre FOREIGN KEY (NumAuteur) REFERENCES Auteur (NumAuteur),
  CONSTRAINT LivreAuteurLivre FOREIGN KEY (NumLivre) REFERENCES Livre (NumLivre)
);

INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (1, 2);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (2, 9);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (3, 4);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (8, 4);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (4, 7);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (4, 8);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (5, 5);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (6, 1);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (7, 10);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (10, 7);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (10, 8);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (11, 8);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (12, 3);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (9, 6);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (15, 4);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (13, 10);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (14, 6);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (3, 6);
INSERT INTO AuteurLivre (NumAuteur, NumLivre) VALUES (16, 11);


DROP TABLE IF EXISTS Membre ;
CREATE TABLE Membre (
	NumMembre int NOT NULL,   -- Numéro du membre (clé primaire)
	Nom varchar(50) COLLATE NOCASE,
	Prénom varchar(50) COLLATE NOCASE,
	Adresse varchar(50) COLLATE NOCASE,
	CP varchar(50) COLLATE NOCASE,
	Localité varchar(50) COLLATE NOCASE,
	PRIMARY KEY (NumMembre)
);

INSERT INTO Membre (NumMembre, Nom, Prénom, Adresse, CP, Localité) VALUES (1, 'Hoffmann', 'Caroline', '17, rue Joseph Lentz', '1528', 'Livange');
INSERT INTO Membre (NumMembre, Nom, Prénom, Adresse, CP, Localité) VALUES (2, 'Mattelet', 'Audrey', '5, rue Klopp', '6954', 'Rodange');
INSERT INTO Membre (NumMembre, Nom, Prénom, Adresse, CP, Localité) VALUES (3, 'Ries', 'Jeannot', '12, bvd. Royale', '8941', 'Luxembourg');
INSERT INTO Membre (NumMembre, Nom, Prénom, Adresse, CP, Localité) VALUES (4, 'Tube', 'Neon', '7, ave. Foch', '2057', 'Luxembourg');
INSERT INTO Membre (NumMembre, Nom, Prénom, Adresse, CP, Localité) VALUES (5, 'Fonseca', 'Patricia', '8, rue Morais', '5214', 'Bettembourg');
INSERT INTO Membre (NumMembre, Nom, Prénom, Adresse, CP, Localité) VALUES (6, 'Jemming', 'Martine', '1, rue des Prés', '3336', 'Hellange');
INSERT INTO Membre (NumMembre, Nom, Prénom, Adresse, CP, Localité) VALUES (7, 'Flor', 'Magaly', '2, rue de Bonnevoie', '1945', 'Luxembourg');
INSERT INTO Membre (NumMembre, Nom, Prénom, Adresse, CP, Localité) VALUES (8, 'Schong', 'Jérôme', '5, bvd. Saint Michel', '6954', 'Rodange');
INSERT INTO Membre (NumMembre, Nom, Prénom, Adresse, CP, Localité) VALUES (9, 'Mattelet', 'Jennifer', '6, rue Arthur Herchen', '1727', 'Luxembourg');
INSERT INTO Membre (NumMembre, Nom, Prénom, Adresse, CP, Localité) VALUES (10, 'Dengler', 'Alex', '1, am Waasser', '5484', 'Wasserbillig');
INSERT INTO Membre (NumMembre, Nom, Prénom, Adresse, CP, Localité) VALUES (11, 'Thill', 'Nicole', '22, rue Lila', '5474', 'Luxembourg');
INSERT INTO Membre (NumMembre, Nom, Prénom, Adresse, CP, Localité) VALUES (12, 'Claude', 'Pauly', '43, montée du Temps', '1212', 'Esch-s-Alzette');
INSERT INTO Membre (NumMembre, Nom, Prénom, Adresse, CP, Localité) VALUES (13, 'Lang', 'Lee', '32, chemin sans fin', '5445', 'Luxembourg');


DROP TABLE IF EXISTS Prêt ;
CREATE TABLE Prêt (
	NumPrêt int NOT NULL,   -- Numéro du prêt (clé primaire)
	NumExemplaire int,      -- Numéro de l'exemplaire (clé étrangère)
	NumMembre int,          -- Numéro du membre (clé étrangère)
	DatePrêt datetime,      -- Date du prêt
	DateRetour datetime,    -- Date du retour (livre non retourné: NULL)
	PRIMARY KEY (NumPrêt),
  CONSTRAINT ExemplairePrêt FOREIGN KEY (NumExemplaire) REFERENCES Exemplaire (NumExemplaire),
  CONSTRAINT MembrePrêt FOREIGN KEY (NumMembre) REFERENCES Membre (NumMembre)
);

INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (1, 1, 9, '1998-02-19', '1998-02-26');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (2, 6, 8, '1998-01-10', '1998-01-12');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (3, 8, 7, '1998-09-02', '1998-09-09');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (4, 4, 1, '1998-03-03', '1998-03-10');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (5, 20, 2, '1998-10-16', '1998-10-17');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (6, 13, 3, '1998-09-20', '1998-10-01');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (7, 5, 6, '2005-03-06', '2005-03-08');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (8, 10, 5, '1998-01-10', '1998-01-15');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (9, 1, 4, '1998-02-01', '1998-02-10');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (10, 14, 9, '1998-08-19', '1998-08-28');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (11, 3, 8, '1998-03-24', '1998-03-31');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (12, 7, 7, '1998-06-07', '1998-07-14');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (13, 11, 1, '1998-10-20', '1998-10-22');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (14, 16, 2, '1998-06-06', '1998-06-13');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (15, 12, 3, '2005-03-04', '2005-03-09');
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (16, 22, 12, '1998-11-11', null);
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (17, 5, 3, '1998-05-03', null);
INSERT INTO Prêt (NumPrêt, NumExemplaire, NumMembre, DatePrêt, DateRetour) VALUES (18, 19, 13, '1998-06-01', '1998-07-15');


-- original mysql commands (not workling in sqlite)
-- ALTER TABLE AuteurLivre ADD CONSTRAINT AuteurAuteurLivre FOREIGN KEY (NumAuteur) REFERENCES Auteur (NumAuteur) ON UPDATE SET NULL ON DELETE SET NULL;
-- ALTER TABLE AuteurLivre ADD CONSTRAINT LivreAuteurLivre FOREIGN KEY (NumLivre) REFERENCES Livre (NumLivre) ON UPDATE SET NULL ON DELETE SET NULL;
-- ALTER TABLE Exemplaire ADD CONSTRAINT LivreExemplaire FOREIGN KEY (NumLivre) REFERENCES Livre (NumLivre) ON UPDATE SET NULL ON DELETE SET NULL;
-- ALTER TABLE Prêt ADD CONSTRAINT MembrePrêt FOREIGN KEY (NumMembre) REFERENCES Membre (NumMembre) ON UPDATE SET NULL ON DELETE SET NULL;
-- ALTER TABLE Prêt ADD CONSTRAINT ExemplairePrêt FOREIGN KEY (NumExemplaire) REFERENCES Exemplaire (NumExemplaire) ON UPDATE SET NULL ON DELETE SET NULL;
