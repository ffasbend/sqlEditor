
DROP TABLE IF EXISTS Client;
CREATE TABLE Client (
	Numéro int NOT NULL,				    -- Numéro du client
	Nom varchar(50) COLLATE NOCASE,         -- Nom du client
	Prénom varchar(50) COLLATE NOCASE,      -- Prénom du Client
	Sexe varchar(50) COLLATE NOCASE,        -- Sexe du client (F/M)
	Adresse varchar(50) COLLATE NOCASE,     -- Rue et numéro
	CP varchar(50) COLLATE NOCASE,          -- Code postal
	Localité varchar(50) COLLATE NOCASE,	-- Localité du client
	NoTel varchar(50) COLLATE NOCASE,       -- Numéro de téléphone du client
	NoFax varchar(50) COLLATE NOCASE,       -- Numéro du fax du client
	DateNaiss datetime,                     -- Date de naissance du client
	BonClient boolean,          			-- Valeurs possibles: YES/NO
	PRIMARY KEY (Numéro)
);

INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (1, 'Hoffmann', 'Paule', 'F', '17, rue Joseph Lentz', 'L-5342', 'Esch/Alzette', '26522020', null, '1986-04-13', 0);
INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (2, 'Mattelet', 'Caroline', 'F', '6, rue Arthur Herchen', 'L-1727', 'Luxembourg', '26481757', null, '1986-08-19', 1);
INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (3, 'Schreiner', 'Claude', 'F', '5, rue du Bois', 'L-3453', 'Diekirch', '58476215', '58476217', '1950-01-26', 0);
INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (4, 'Flor', 'Magaly', 'F', '1, rue Principale', 'L-1832', 'Mersch', '458936', '458932', '1985-12-23', 1);
INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (5, 'Schreiner', 'Jean', 'M', '5, rue du Lac', 'L-3472', 'Mersch', '546897', null, '1969-09-15', 1);
INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (6, 'Brad', 'Pit', 'M', '2, rue de la Gare', 'L-9090', 'Ettelbruck', '707171', '707172', '2015-05-15', 0);
INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (7, 'Jemming', 'Martine', 'F', '13, rue du Pré', 'L-3336', 'Esch/Alzette', '596314', null, '1990-09-01', 1);
INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (8, 'Shark', 'Metti', 'M', null, 'L-6664', 'Esch/Alzette', null, null, '1955-05-19', 1);
INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (9, 'Super', 'Jemp', 'M', '7, Cité Patton', 'L-8897', 'Ettelbruck', '485739', null, '1980-12-31', 0);
INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (10, 'Rheude', 'Johanna', 'F', '9, Cité Patton', 'L-8897', 'Ettelbruck', '485720', '485721', '1975-02-18', 1);
INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (11, 'Susanj', 'Jeanne', 'F', '1, Cité Patton', 'F-348912', 'Metz', '25894769', null, '1980-07-12', 1);
INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (12, 'Sebuilder', 'Bob', 'M', '74, um Knopp', 'L-6512', 'Luxembourg', '547801', null, '1975-01-24', 0);
INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (13, 'Fischer', 'Antoine', 'M', '56, rue Gabriel Lippmann', 'L-1945', 'Luxembourg', '264815', '224824', '1964-12-03', 1);
INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (14, 'Tube', 'Neon', 'M', '4, rue du Château', 'L-4845', 'Luxembourg', '989898', '121212', '1965-12-12', 0);
INSERT INTO Client (Numéro, Nom, Prénom, Sexe, Adresse, CP, Localité, NoTel, NoFax, DateNaiss, BonClient) VALUES (15, 'Messenger', 'Cameron', 'F', '5, rue Niel Armstrong', 'L-8228', 'Luxembourg', '666666', '666665', '1966-06-06', 1);
  