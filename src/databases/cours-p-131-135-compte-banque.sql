
DROP TABLE IF EXISTS Client ;
CREATE TABLE Client (
	NumClient int NOT NULL,
	Nom varchar(255) COLLATE NOCASE,
	Prénom varchar(255) COLLATE NOCASE,
	PRIMARY KEY (NumClient)
);

INSERT INTO Client (NumClient, Nom, Prénom) VALUES (1, 'Pegaso', 'Emilio');
INSERT INTO Client (NumClient, Nom, Prénom) VALUES (2, 'Weber', 'Jos');
INSERT INTO Client (NumClient, Nom, Prénom) VALUES (3, 'Muller', 'Ketty');

DROP TABLE IF EXISTS Compte ;
CREATE TABLE Compte (
	NumCompte int NOT NULL,
	Valeur int,
	NumClient int,
	PRIMARY KEY (NumCompte),
	CONSTRAINT ClientCompte FOREIGN KEY (NumClient) REFERENCES Client
);

INSERT INTO Compte (NumCompte, Valeur, NumClient) VALUES (101, 20000, 3);
INSERT INTO Compte (NumCompte, Valeur, NumClient) VALUES (106, 48000, 2);
INSERT INTO Compte (NumCompte, Valeur, NumClient) VALUES (112, 9000, 3);
INSERT INTO Compte (NumCompte, Valeur, NumClient) VALUES (125, 5000, 1);


-- original mysql commands (not workling in sqlite)
-- ALTER TABLE Compte ADD CONSTRAINT ClientCompte FOREIGN KEY (NumClient) REFERENCES Client (NumClient) ON UPDATE SET NULL ON DELETE SET NULL;	
