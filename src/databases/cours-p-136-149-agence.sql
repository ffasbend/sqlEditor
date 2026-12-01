
DROP TABLE IF EXISTS Agence ;
CREATE TABLE Agence (
	NumAgence int NOT NULL,
	Adresse varchar(255) COLLATE NOCASE,
	CP varchar(255) COLLATE NOCASE,
	Localité varchar(255) COLLATE NOCASE,
	PRIMARY KEY (NumAgence)
);

INSERT INTO Agence (NumAgence, Adresse, CP, Localité) VALUES (12, '15, bvd Royal', '5377', 'Luxembourg');
INSERT INTO Agence (NumAgence, Adresse, CP, Localité) VALUES (24, '67, rue de l''Alzette', '8765', 'Esch-s-Alzette');
INSERT INTO Agence (NumAgence, Adresse, CP, Localité) VALUES (30, '2, Grand Rue', '6678', 'Ettelbruck');

DROP TABLE IF EXISTS Client ;
CREATE TABLE Client (
	NumClient int NOT NULL,
	Nom varchar(255) COLLATE NOCASE,
	Prénom varchar(255) COLLATE NOCASE,
	Adresse varchar(255) COLLATE NOCASE,
	CP varchar(255) COLLATE NOCASE,
	Localité varchar(255) COLLATE NOCASE,
	PRIMARY KEY (NumClient)
);

INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (1, 'Pegaso', 'Emilio', '25, rue de la Gare', '2278', 'Diekirch');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (2, 'Weber', 'Jos', '66a, Cité Paerchen', '1234', 'Schifflange');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (3, 'Muller', 'Ketty', '102, av G. Diederich', '6690', 'Luxembourg');

DROP TABLE IF EXISTS Compte ;
CREATE TABLE Compte (
	NumCompte int NOT NULL,
	Valeur int,
	NumAgence int,
	NumClient int,
	PRIMARY KEY (NumCompte),
	CONSTRAINT AgenceCompte FOREIGN KEY (NumAgence) REFERENCES Agence (NumAgence),
	CONSTRAINT ClientCompte FOREIGN KEY (NumClient) REFERENCES Client (NumClient)
);

INSERT INTO Compte (NumCompte, Valeur, NumAgence, NumClient) VALUES (101, 20000, 12, 3);
INSERT INTO Compte (NumCompte, Valeur, NumAgence, NumClient) VALUES (106, 48000, 24, 2);
INSERT INTO Compte (NumCompte, Valeur, NumAgence, NumClient) VALUES (112, 9000, 12, 3);
INSERT INTO Compte (NumCompte, Valeur, NumAgence, NumClient) VALUES (125, 5000, 30, 1);

-- original mysql commands (not workling in sqlite)
-- ALTER TABLE Compte ADD CONSTRAINT AgenceCompte FOREIGN KEY (NumAgence) REFERENCES Agence (NumAgence) ON UPDATE SET NULL ON DELETE SET NULL;
-- ALTER TABLE Compte ADD CONSTRAINT ClientCompte FOREIGN KEY (NumClient) REFERENCES Client (NumClient) ON UPDATE SET NULL ON DELETE SET NULL;
