// src/utils/dbs.ts
// The sample databases offered in the database select box, in this order: a label and
// the SQL script that creates and fills its tables (run by initDatabase in database.ts).
// Each script is a .sql file in src/databases/; the `?raw` import makes Vite build its
// text into the app, so selecting a database needs no download.
// To add a database: put its .sql file in src/databases/ and add an entry below
// (src/databases/templates/ holds scripts that are not offered, e.g. demo.sql).
// The tests load every database with foreign keys enforced (CurrentDB.test.ts).
import exercice0 from '../databases/exercice-0-supermarche.sql?raw';
import exercice1 from '../databases/exercice-1-gestion-de-livres.sql?raw';
import exercice2 from '../databases/exercice-2-gestion-des-clients.sql?raw';
import exercice3 from '../databases/exercice-3-gestion-de-concerts.sql?raw';
import exercice4 from '../databases/exercice-4-assurance-bagages.sql?raw';
import exercice5 from '../databases/exercice-5-commandes.sql?raw';
import exercice6 from '../databases/exercice-6-bibliotheque.sql?raw';
import coursEmploye from '../databases/cours-p-80-95-employe.sql?raw';
import coursLivre from '../databases/cours-p-96-109-livre.sql?raw';
import coursCompteBanque from '../databases/cours-p-131-135-compte-banque.sql?raw';
import coursAgence from '../databases/cours-p-136-149-agence.sql?raw';

/**
 * A sample database: shown as `label`, created by running the SQL script `value`.
 * A type alias (not an interface), so it fits the select box's Option type, which
 * has an index signature.
 */
export type SampleDatabase = {
  label: string;
  value: string;
};

const dbs: SampleDatabase[] = [
  { label: 'Exercice 0 - Supermarché', value: exercice0 },
  { label: 'Exercice 1 - Gestion de livres', value: exercice1 },
  { label: 'Exercice 2 - Gestion des clients', value: exercice2 },
  { label: 'Exercice 3 - Gestion de concerts', value: exercice3 },
  { label: 'Exercice 4 - Assurance bagages', value: exercice4 },
  { label: 'Exercice 5 - Commandes', value: exercice5 },
  { label: 'Exercice 6 - Bibliothèque', value: exercice6 },
  { label: 'Cours p. 80 ... 95 - Employé', value: coursEmploye },
  { label: 'Cours p. 96 ... 109 - Livre', value: coursLivre },
  { label: 'Cours p. 131 ... 135 - Compte Banque', value: coursCompteBanque },
  { label: 'Cours p. 136 ... 149 - Agence', value: coursAgence },
];

export default dbs;
