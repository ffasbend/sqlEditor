
DROP TABLE IF EXISTS Livre ;
CREATE TABLE Livre (
	Numéro int NOT NULL,                 -- Numéro du livre (clé primaire)
	Titre varchar(50) COLLATE NOCASE,    -- Titre du livre
	Auteur varchar(50) COLLATE NOCASE,   -- Auteur du livre
	Langue varchar(50) COLLATE NOCASE,   -- Langue du livre  (FRA, ANG, ALL)
	Genre varchar(50) COLLATE NOCASE,    -- Genre du livre (Technique, Roman, Histoire, ...)
	Prix float,                          -- Prix de vente du livre
	EnStock int,                         -- Quantité d'exemplaires en stock
	PRIMARY KEY (Numéro)
);

INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (1, 'Teach yourself Java in 21 days', 'Albert Schmitt', 'ANG', 'Technique', 16, 55);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (2, 'MS-Access 2.0', 'Bob Sebuilder', 'ANG', 'Technique', 33, 200);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (3, 'MS-Access 2019', 'Bob Sebuilder', 'ANG', 'Technique', 33, 56);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (4, 'New Windows 11', 'Camille Kamel', 'FRA', 'Technique', 16, 97);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (5, 'Die Prüfung', 'Bill Kill', 'ALL', 'Roman', 21, 51);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (6, 'Le micro … comment ça marche ?', 'Simon Scotch', 'FRA', 'Technique', 60, 12);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (7, 'L''homme juste', 'Justa Klein', 'FRA', 'Roman', 20, 33);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (8, 'Der letzte Zar', 'Vladimir Lenin', 'ALL', 'Histoire', 15, 3);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (9, 'Novell Netware', 'Neon Tube', 'ANG', 'Technique', 28, 100);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (10, 'Roter Drache', 'Sponge Bob', 'ALL', 'Roman', 17, 0);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (11, 'Der Zerfall', 'Vladimir Lenin', 'ALL', 'Histoire', 37, 23);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (12, 'Dracula', 'Vlad Tepes', 'FRA', 'Roman', 20, 50);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (13, 'Schieb den …', 'Caroline Hoffmann', 'ALL', 'Roman', 15, 34);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (14, '… zurück ins Meer', 'Jennifer Mattelet', 'ALL', 'Roman', 15, 34);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (15, 'Windows 95', 'Pierre Godefroid', 'FRA', 'Technique', 50, 0);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (16, 'Merry Christmas', 'Santa Claus', 'ANG', 'Roman', 75, 5);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (17, 'Enter the Matrix', 'Trinity Nebu', 'ANG', 'Roman', 0, 0);
INSERT INTO Livre (Numéro, Titre, Auteur, Langue, Genre, Prix, EnStock) VALUES (18, 'Windows 98 For Dummies', 'Andy Rathbone', 'ANG', 'Technique', 25, 15);
