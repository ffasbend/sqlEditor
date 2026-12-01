-- Demo database (not offered in the app; kept as an example).
-- To offer it: add an entry in src/utils/dbs.ts.
CREATE TABLE employees (
      id INTEGER PRIMARY KEY,
      name TEXT,
      department TEXT,
      salary INTEGER
    );

    INSERT INTO employees (name, department, salary) VALUES
      ('Alice', 'Engineeringx', 70000),
      ('Bob', 'Sales', 50000),
      ('Charlie', 'HR', 45000),
      ('Diana', 'Engineering', 80000),
      ('Evan', 'Sales', 55000);

CREATE TABLE employees2 (
      id INTEGER PRIMARY KEY,
      name TEXT,
      department TEXT,
      salary INTEGER
    );

    INSERT INTO employees2 (name, department, salary) VALUES
      ('Alice', 'Engineeringx', 70000),
      ('Bob', 'Sales', 50000),
      ('Charlie', 'HR', 45000),
      ('Diana', 'Engineering', 80000),
      ('Evan', 'Sales', 55000);
