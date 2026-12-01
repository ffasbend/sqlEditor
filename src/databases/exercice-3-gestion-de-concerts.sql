
DROP TABLE IF EXISTS Concert ;
CREATE TABLE Concert (
	Numéro int NOT NULL,                    -- Numéro d'identification (clé primaire)
	Artiste varchar(50) COLLATE NOCASE,     -- Artiste ou Groupe qui donne le concert
	Date datetime,                          -- Date du concert
	Début datetime,                         -- Début du concert (Heure)
	Localité varchar(50) COLLATE NOCASE,    -- Localité du concert
	Lieu varchar(50) COLLATE NOCASE,        -- Lieu du concert
	TypeLieu varchar(50) COLLATE NOCASE,    -- (Centre Culturel, Hall Sportif, Club etc.)
	PrixTicket float,                       -- Prix d'un ticket
	Places int,                             -- Total des places disponibles pour le concert
	TicketsVendus int,                      -- Nombre de tickets déjà vendus pour le concert
	PRIMARY KEY (Numéro)
);

INSERT INTO Concert (Numéro, Artiste, Date, Début, Localité, Lieu, TypeLieu, PrixTicket, Places, TicketsVendus) VALUES (103, 'Kelly Family', '2022-07-13', '19:00:00', 'Hupperdange', 'D''Scheier', 'Club', 15, 450, 449);
INSERT INTO Concert (Numéro, Artiste, Date, Début, Localité, Lieu, TypeLieu, PrixTicket, Places, TicketsVendus) VALUES (104, 'Simply Red', '2022-07-15', '21:00:00', 'Mondorf', 'Casino 500', 'Autre', 30, 700, 700);
INSERT INTO Concert (Numéro, Artiste, Date, Début, Localité, Lieu, TypeLieu, PrixTicket, Places, TicketsVendus) VALUES (106, 'Marylin Manson', '2022-07-20', '20:00:00', 'Dudelange', 'Centre Sportif', 'Hall Sportif', 25, 1900, 1900);
INSERT INTO Concert (Numéro, Artiste, Date, Début, Localité, Lieu, TypeLieu, PrixTicket, Places, TicketsVendus) VALUES (108, 'Deep Purple', '2022-08-02', '20:00:00', 'Bascharage', 'Hall 75', 'Centre Culturel', 25, 1400, 1097);
INSERT INTO Concert (Numéro, Artiste, Date, Début, Localité, Lieu, TypeLieu, PrixTicket, Places, TicketsVendus) VALUES (109, 'Life of Agony / Tiamat', '2022-08-05', '20:30:00', 'Luxembourg', 'Den Atelier', 'Club', 15, 1100, 360);
INSERT INTO Concert (Numéro, Artiste, Date, Début, Localité, Lieu, TypeLieu, PrixTicket, Places, TicketsVendus) VALUES (110, 'Joe Cocker', '2022-08-12', '20:00:00', 'Pétange', 'Centre Sportif', 'Hall Sportif', 45, 2200, 2200);
INSERT INTO Concert (Numéro, Artiste, Date, Début, Localité, Lieu, TypeLieu, PrixTicket, Places, TicketsVendus) VALUES (111, 'Pulp', '2022-08-20', '21:00:00', 'Luxembourg', 'Den Atelier', 'Club', 20, 1100, 470);
INSERT INTO Concert (Numéro, Artiste, Date, Début, Localité, Lieu, TypeLieu, PrixTicket, Places, TicketsVendus) VALUES (101, 'Genesis', '2022-04-20', '20:00:00', 'Luxembourg', 'Stade Josy Weber', 'Terrain de Football', 35, 9500, 6765);
INSERT INTO Concert (Numéro, Artiste, Date, Début, Localité, Lieu, TypeLieu, PrixTicket, Places, TicketsVendus) VALUES (102, 'Bon Jovi', '2022-06-02', '21:00:00', 'Luxembourg', 'Den Atelier', 'Club', 20, 1100, 1100);
INSERT INTO Concert (Numéro, Artiste, Date, Début, Localité, Lieu, TypeLieu, PrixTicket, Places, TicketsVendus) VALUES (105, 'Indochine', '2022-07-16', '21:30:00', 'Pétange', 'Centre Sportif', 'Hall Sportif', 20, 2200, 1290);
INSERT INTO Concert (Numéro, Artiste, Date, Début, Localité, Lieu, TypeLieu, PrixTicket, Places, TicketsVendus) VALUES (107, 'U2', '2022-07-22', '21:30:00', 'Diekirch', 'Fête sous tente', 'Autre', 8, 1800, 280);
  