
DROP TABLE IF EXISTS Article ;
CREATE TABLE Article (
	NumArticle int NOT NULL,  -- Numéro de l'article (clé primaire)
	Libellé varchar(50) COLLATE NOCASE,
	PrixUnitaire int,
	PRIMARY KEY (NumArticle)
);

INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (1, 'Freezer 2002', 2230);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (2, 'Grille Pain FIFO', 120);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (3, 'Micro Wave 12', 369);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (4, 'Fridge L-2345', 650);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (5, 'Fridge Cool Maker', 750);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (6, 'Oven G-23', 500);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (7, 'Coffee Take-Alive', 25);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (8, 'Aspirtout', 170);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (9, 'Repasse-Facile', 69);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (10, 'Oven D-2', 800);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (11, 'Mixer Power 7', 99);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (12, 'Juice Easy-Press', 51);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (13, 'Machine à Laver', 300);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (14, 'Lave Vaisselle', 610);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (15, 'Télévision Pony L-234', 1100);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (16, 'Télévision Toshiho', 875);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (17, 'DVD-Player 45', 110);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (18, 'DVD-Player 67', 125);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (19, 'Video-Recorder', 60);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (20, 'Freez-457395', 2100);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (21, 'Freez SuperCold', 2400);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (22, 'Dryer-912', 568);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (23, 'Espresso-Power', 945);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (24, 'Aspire LIFO', 250);
INSERT INTO Article (NumArticle, Libellé, PrixUnitaire) VALUES (25, 'Coffee-Senseo LILO', 650);


DROP TABLE IF EXISTS Client ;
CREATE TABLE Client (
	NumClient int NOT NULL,   -- Numéro du client (clé primaire)
	Nom varchar(50) COLLATE NOCASE,
	Prénom varchar(50) COLLATE NOCASE,
	Adresse varchar(50) COLLATE NOCASE,
	CP varchar(50) COLLATE NOCASE,
	Localité varchar(50) COLLATE NOCASE,
	PRIMARY KEY (NumClient)
);

INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (1, 'Van Röll Döch de Böd', 'Slödne', '6, rue de Röde', '2584', 'Klötemötte');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (2, 'Neon', 'Tube', '8, rue de la Lumière', '4895', 'Luxembourg');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (3, 'Sebuilder', 'Bob', '56, rue Constructor', '5841', 'Luxembourg');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (4, 'Sponge', 'Bob', '65, rue de l''Océan', '1547', 'Bettembourg');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (5, 'Alli', 'Gator', '25, rue du Crocodile', '1265', 'Wilwerwolz');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (6, 'Salabim', 'Sim', '14, rue des Prés', '4856', 'Bertrange');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (7, 'Steak', 'Beef', '6, ave. Foch', '8531', 'Luxembourg');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (8, 'Philips', 'Sony', '15, ave. Kennedy', '4268', 'Bettembourg');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (9, 'Zweistein', 'Albert', '45, rue de l''Orbite', '4175', 'Esch');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (10, 'Schmitt', 'Jeannot', '3, rue du Bois', '9348', 'Esch-s-Alzette');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (11, 'Guddebuer', 'Jacques', '8, rue du SGBD', '5842', 'Luxembourg');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (12, 'Zweemille', 'Emile', '17, rue Bankomaat', '4920', 'Livange');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (13, 'Bo', 'Harry', '9, um Bockel', '1002', 'Wecker');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (14, 'Tirol', 'Anton', '9, um Bierg', '4025', 'Bettembourg');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (15, 'Newton', 'Isaac', '4, rue du Pommier', '7426', 'Wilwerwolz');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (16, 'Yland', 'Jupp', '1, rue Feider', '3201', 'Hesperange');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (17, 'Bley', 'Jean-Jacques', '17, rue Joseph Lentz', '1152', 'Livange');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (18, 'DeKoub', 'Jacques', '9, am Nascht', '9032', 'Pétange');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (19, 'Schong', 'Jérôme', '2, rue Klopp', '3025', 'Rodange');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (20, 'Flor', 'Magaly', '2, rue de Bonnevoie', '2548', 'Luxembourg');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (21, 'Rheude', 'Johanna', '17, rue du Cimetière', '1958', 'Luxembourg');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (22, 'Hoffmann', 'Caroline', '17, rue Joseph Lentz', '1152', 'Livange');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (23, 'Fonseca', 'Patricia', '8, rue de la Liberté', '9027', 'Bettembourg');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (24, 'Mattelet', 'Jennifer', '56, rue Arthur Herchen', '1727', 'Luxembourg');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (25, 'Mattelet', 'Audrey', '2, rue Klopp', '3025', 'Rodange');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (26, 'Schreiner', 'Cynthia', '8, rue Saint Sébastien', '3254', 'Esch');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (27, 'Tomas', 'Vanessa', '9, rue Ford', '2002', 'Remich');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (28, 'Jemming', 'Martine', '5, rue des Prés', '3336', 'Hellenge');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (29, 'Moto', 'Otto', '4, rue de Vélo', '4026', 'Remich');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (30, 'Matechovic', 'Jacob', '8, rue du Chateau', '9134', 'Wilwerwolz');
INSERT INTO Client (NumClient, Nom, Prénom, Adresse, CP, Localité) VALUES (31, 'Messer', 'Mecky', '66, an der Keck', '9898', 'Luxembourg');


DROP TABLE IF EXISTS Commande ;
CREATE TABLE Commande (
	NumCommande int NOT NULL,   -- Numéro de la commande (clé primaire)
	NumClient int,              -- Numéro du client (clé étrangère)
	DateCommande datetime,
	PRIMARY KEY (NumCommande),
  CONSTRAINT ClientCommande FOREIGN KEY (NumClient) REFERENCES Client (NumClient)
);

INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (1, 25, '2022-01-12');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (2, 15, '2022-01-15');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (3, 15, '2022-01-16');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (4, 17, '2022-01-16');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (5, 16, '2022-02-01');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (6, 15, '2022-02-01');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (7, 30, '2022-02-08');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (8, 24, '2022-02-20');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (9, 9, '2022-02-22');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (10, 6, '2022-02-28');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (11, 20, '2022-03-01');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (12, 2, '2022-03-03');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (13, 29, '2022-03-15');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (14, 6, '2022-03-23');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (15, 13, '2022-03-25');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (16, 3, '2022-03-30');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (17, 3, '2022-04-02');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (18, 5, '2022-04-05');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (19, 8, '2022-04-13');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (20, 21, '2022-04-20');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (21, 14, '2022-04-25');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (22, 27, '2022-04-26');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (23, 23, '2022-05-03');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (24, 25, '2022-05-17');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (25, 12, '2022-05-20');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (26, 15, '2022-05-25');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (27, 6, '2022-05-30');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (28, 29, '2022-06-01');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (29, 10, '2022-06-05');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (30, 30, '2022-06-10');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (31, 3, '2022-06-15');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (32, 9, '2022-06-20');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (33, 7, '2022-06-30');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (34, 16, '2022-07-15');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (35, 3, '2022-07-15');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (36, 28, '2022-07-20');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (37, 27, '2022-07-22');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (38, 5, '2022-08-01');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (39, 24, '2022-08-03');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (40, 19, '2022-08-03');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (41, 22, '2022-08-08');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (42, 18, '2022-08-10');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (43, 15, '2022-08-19');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (44, 12, '2022-08-23');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (45, 6, '2022-08-27');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (46, 18, '2022-09-30');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (47, 5, '2022-09-30');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (48, 9, '2022-09-30');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (49, 16, '2022-10-15');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (50, 23, '2022-10-18');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (51, 15, '2022-10-20');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (52, 3, '2022-10-30');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (53, 2, '2022-11-05');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (54, 13, '2022-11-10');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (55, 24, '2022-11-20');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (56, 9, '2022-11-25');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (57, 22, '2022-11-30');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (58, 30, '2022-12-15');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (59, 6, '2022-12-24');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (60, 29, '2022-12-24');
INSERT INTO Commande (NumCommande, NumClient, DateCommande) VALUES (61, 31, '2022-08-08');


DROP TABLE IF EXISTS Concerner ;
CREATE TABLE Concerner (
	NumCommande int NOT NULL,   -- Numéro de la commande (clé primaire)
	NumArticle int NOT NULL,    -- Numéro de l'article (clé étrangère)
	Quantité int COMMENT,       -- Quantité commandée
	PRIMARY KEY (NumCommande, NumArticle),
  CONSTRAINT ArticleConcerner FOREIGN KEY (NumArticle) REFERENCES Article (NumArticle),
  CONSTRAINT CommandeConcerner FOREIGN KEY (NumCommande) REFERENCES Commande (NumCommande)
);

INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (1, 25, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (2, 16, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (3, 3, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (4, 7, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (5, 20, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (6, 25, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (7, 15, 3);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (8, 2, 5);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (9, 1, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (10, 6, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (11, 14, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (12, 23, 4);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (13, 9, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (14, 4, 3);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (15, 2, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (16, 16, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (17, 17, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (18, 19, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (19, 20, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (20, 1, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (21, 1, 3);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (22, 1, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (23, 6, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (24, 5, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (25, 18, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (26, 25, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (27, 5, 3);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (28, 9, 3);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (29, 2, 3);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (30, 7, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (31, 8, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (32, 3, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (33, 6, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (34, 4, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (35, 11, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (36, 10, 3);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (37, 12, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (38, 20, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (39, 22, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (40, 24, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (41, 23, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (42, 13, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (43, 22, 3);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (44, 24, 3);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (45, 12, 3);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (46, 16, 4);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (47, 19, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (48, 18, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (49, 12, 3);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (50, 11, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (51, 10, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (52, 23, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (53, 5, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (54, 6, 3);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (55, 7, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (56, 8, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (57, 9, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (58, 1, 3);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (59, 10, 2);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (60, 18, 1);
INSERT INTO Concerner (NumCommande, NumArticle, Quantité) VALUES (61, 11, 10);

-- original mysql commands (not workling in sqlite)
-- ALTER TABLE Concerner ADD CONSTRAINT ArticleConcerner FOREIGN KEY (NumArticle) REFERENCES Article (NumArticle) ON UPDATE SET NULL ON DELETE SET NULL;
-- ALTER TABLE Commande ADD CONSTRAINT ClientCommande FOREIGN KEY (NumClient) REFERENCES Client (NumClient) ON UPDATE SET NULL ON DELETE SET NULL;
-- ALTER TABLE Concerner ADD CONSTRAINT CommandeConcerner FOREIGN KEY (NumCommande) REFERENCES Commande (NumCommande) ON UPDATE SET NULL ON DELETE SET NULL;
  