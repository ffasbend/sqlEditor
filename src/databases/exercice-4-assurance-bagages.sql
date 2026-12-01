
DROP TABLE IF EXISTS Agent ;
CREATE TABLE Agent (
	NumAgent int NOT NULL,
	Nom varchar(50) COLLATE NOCASE,
	Prénom varchar(50) COLLATE NOCASE,
	Adresse varchar(50) COLLATE NOCASE,
	CP varchar(50) COLLATE NOCASE,
	Localité varchar(50) COLLATE NOCASE,
	NoTel varchar(50) COLLATE NOCASE,
	AgentGénéral boolean,
	PRIMARY KEY (NumAgent)
);

INSERT INTO Agent (NumAgent, Nom, Prénom, Adresse, CP, Localité, NoTel, AgentGénéral) VALUES (1, 'Pezzotto', 'Alfredo', '23, rue de Mamer', '6555', 'Capellen', '238987', 0);
INSERT INTO Agent (NumAgent, Nom, Prénom, Adresse, CP, Localité, NoTel, AgentGénéral) VALUES (2, 'Kremer', 'Pierre', '2, bvd de la Liberté', '9980', 'Luxembourg', '228890', 1);

DROP TABLE IF EXISTS Client ;
CREATE TABLE Client (
	NumClient int NOT NULL,
	Nom varchar(50) COLLATE NOCASE,
	Prénom varchar(50) COLLATE NOCASE,
	Adresse varchar(50) COLLATE NOCASE,
	CP varchar(50) COLLATE NOCASE,
	Localité varchar(50) COLLATE NOCASE,
	NoTel varchar(50) COLLATE NOCASE,
	PRIMARY KEY (NumClient)
);

INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité, NoTel) VALUES (10, 'Weber', 'Jos', '23, rue Principale', '2289', 'Luxembourg', '102987');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité, NoTel) VALUES (11, 'Muller', 'Ketty', '2, av. G. Diederich', '8909', 'Luxembourg', '908077');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité, NoTel) VALUES (12, 'Kremer', 'Raymond', '108, bvd Hubert Clement', '6678', 'Esch-s-Alzette', '889977');

DROP TABLE IF EXISTS Contrat ;
CREATE TABLE Contrat (
	NumContrat int NOT NULL,
	Début datetime,
	Fin datetime,
	Prime int,
	Pays varchar(50) COLLATE NOCASE,
	NumAgent int,
	NumClient int,
	PRIMARY KEY (NumContrat),
  CONSTRAINT AgentContrat FOREIGN KEY (NumAgent) REFERENCES Agent (NumAgent),
  CONSTRAINT ClientContrat FOREIGN KEY (NumClient) REFERENCES Client (NumClient)
);

INSERT INTO Contrat (NumContrat, Début, Fin, Prime, Pays, NumAgent, NumClient) VALUES (1000, '2022-07-22', '2022-08-03', 2300, 'France', 2, 10);
INSERT INTO Contrat (NumContrat, Début, Fin, Prime, Pays, NumAgent, NumClient) VALUES (1001, '2022-07-12', '2022-07-22', 1750, 'Italie', 1, 11);
INSERT INTO Contrat (NumContrat, Début, Fin, Prime, Pays, NumAgent, NumClient) VALUES (1002, '2022-07-19', '2022-08-18', 4500, 'Belgique', 1, 11);
INSERT INTO Contrat (NumContrat, Début, Fin, Prime, Pays, NumAgent, NumClient) VALUES (1003, '2022-07-19', '2022-08-18', 3500, 'Italie', 2, 12);
INSERT INTO Contrat (NumContrat, Début, Fin, Prime, Pays, NumAgent, NumClient) VALUES (1004, '2022-07-30', '2022-09-30', 1950, 'Italie', 2, 11);

-- original mysql commands (not workling in sqlite)
-- ALTER TABLE Contrat ADD CONSTRAINT AgentContrat FOREIGN KEY (NumAgent) REFERENCES Agent (NumAgent) ON UPDATE SET NULL ON DELETE SET NULL;
--ALTER TABLE Contrat ADD CONSTRAINT ClientContrat FOREIGN KEY (NumClient) REFERENCES Client (NumClient) ON UPDATE SET NULL ON DELETE SET NULL;
  