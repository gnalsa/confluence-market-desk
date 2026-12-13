CREATE TABLE usage_daily (
 day TEXT NOT NULL,
 kind TEXT NOT NULL,
 subject TEXT NOT NULL,
 total INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY (day,kind,subject)
);
