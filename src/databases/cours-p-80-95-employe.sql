
DROP TABLE IF EXISTS Employé ;
CREATE TABLE Employé (
	Numéro int NOT NULL,		                -- Numéro de l'employé (clé primaire)
	Nom varchar(255) COLLATE NOCASE,			-- Nom de l'employé'
	Prénom varchar(255) COLLATE NOCASE,	        -- Prénom de l'employé
	Nationalité varchar(255) COLLATE NOCASE, 	-- Nationalité de l'employé
	Age float,					                -- Age de l'employé
	Sexe varchar(255) COLLATE NOCASE,			-- Sexe de l'employé (M/F)
	Service varchar(255) COLLATE NOCASE,		-- Service auquel l'employé est affecté
	EntréeService datetime,		                -- Date d'entrée en service
	PRIMARY KEY (Numéro)
);

INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (1, 'Wengler', 'Guy', 'LUX', 24, 'M', 'Comptabiltité', '2020-09-21');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (2, 'Jurcevic', 'Alain', 'LUX', 28, 'M', 'Comptabiltité', '2016-09-02');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (3, 'Ribeiro', 'Jean-Marie', 'PRT', 23, 'M', 'Facturation', '2020-06-26');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (4, 'Georges', 'Florent', 'LUX', 42, 'M', 'Facturation', '2001-02-14');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (5, 'Muller', 'Patricia', 'ALL', 35, 'F', 'Informatique', '2011-05-14');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (6, 'Cunha Teixeira', 'Cindy', 'PRT', 33, 'F', 'Secrétariat', '2016-06-09');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (7, 'Kirsch', 'Claudine', 'ALL', 49, 'F', 'Direction', '1997-12-28');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (8, 'Cunha', 'Carlos', 'PRT', 45, 'M', 'Facturation', '2015-09-07');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (9, 'Torres', 'John', 'FRA', 32, 'M', 'Informatique', '2014-11-29');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (10, 'Medina', 'Vincenzo', 'ESP', 28, 'M', 'Secrétariat', '2019-04-20');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (11, 'Cloos', 'Edmond', 'LUX', 23, 'M', 'Achat', '2020-08-29');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (12, 'Silva Machado', 'Eugène', 'PRT', 29, 'M', 'Direction', '2014-01-15');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (13, 'Ipavec', 'Elsa', 'ESP', 55, 'F', 'Vente', '1991-06-24');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (14, 'Reinert', 'Charles', 'ALL', 43, 'M', 'Marketing', '1997-03-21');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (15, 'Weber', 'Jos', 'LUX', 32, 'M', 'Vente', '2018-03-06');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (16, 'Tempels', 'Manuel', 'ALL', 26, 'M', null, '2016-10-19');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (17, 'Muller', 'Henri', 'LUX', 43, 'M', 'Informatique', '2012-09-14');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (18, 'Bruyn', 'Tessy', 'NED', 23, 'F', 'Marketing', '2020-05-05');
INSERT INTO Employé (Numéro, Nom, Prénom, Nationalité, Age, Sexe, Service, EntréeService) VALUES (19, 'Flammang', 'Camille', 'LUX', 22, 'F', 'Technique', '2019-06-04');
