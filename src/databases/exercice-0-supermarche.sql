
DROP TABLE IF EXISTS Produit;
CREATE TABLE Produit (
	Numéro int NOT NULL,
	Libellé varchar(255) COLLATE NOCASE,
	Catégorie varchar(255) COLLATE NOCASE,
	Prix float,
	QuantitéDisponible int,
	PRIMARY KEY (Numéro)
);

INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (1, 'Kaffi Haaki', 'Café', 3.7500, 45);
INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (2, 'La vache triste', 'Fromage', 16.0000, 120);
INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (3, 'Plash', 'Détergent', 18.4400, 35);
INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (4, 'Fanti', 'Boisson sans alcool', 11.7000, 208);
INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (5, 'Toblemit', 'Chocolat', 19.0000, 300);
INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (6, 'Juxlait', 'Lait', 1.2000, 180);
INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (7, '2-KB', 'Lait', 0.9500, 220);
INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (8, 'Schmiri', 'Fromage', 1.4800, 116);
INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (9, 'Jack OB''s Café', '44', 44.0000, 200);
INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (10, 'Coli Light', 'Boisson sans alcool', 10.2000, 122);
INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (11, 'Lagnase', 'Miel', 27.5000, 19);
INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (12, 'Källochs Dröhnis', 'Müsli', 25.2500, 2);
INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (13, 'Danke', 'Chocolat', 32.0000, 6);
INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (14, 'Coli', 'Boisson sans alcool', 11.6500, 176);
INSERT INTO Produit (Numéro, Libellé, Catégorie, Prix, QuantitéDisponible) VALUES (15, 'Knichers', 'Chocolat', 13.0000, 290);
