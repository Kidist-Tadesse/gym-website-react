-- Run this ONLY if you already imported the old schema.sql before (v1).
-- New installs: just import schema.sql.
ALTER TABLE payments MODIFY method VARCHAR(40) NOT NULL DEFAULT 'Cash';
ALTER TABLE payments ADD COLUMN reference VARCHAR(80) NULL AFTER method;
ALTER TABLE members MODIFY plan VARCHAR(255) NOT NULL DEFAULT '';
-- -- Sports categories, member sports, payment methods (v2)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS sports (
    id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name         VARCHAR(60) NOT NULL UNIQUE,
    monthly_fee  DECIMAL(10,2) NOT NULL DEFAULT 0,
    rent_item    VARCHAR(60) NULL,                -- e.g. "Boxing gloves" (empty = nothing to rent)
    rent_fee     DECIMAL(10,2) NOT NULL DEFAULT 0, -- monthly rent price
    is_active    TINYINT(1) NOT NULL DEFAULT 1,
    sort_order   INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS member_sports (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    member_id   INT UNSIGNED NOT NULL,
    sport_id    INT UNSIGNED NOT NULL,
    needs_rent  TINYINT(1) NOT NULL DEFAULT 0,
    fee         DECIMAL(10,2) NOT NULL DEFAULT 0, -- price at registration time
    rent_fee    DECIMAL(10,2) NOT NULL DEFAULT 0,
    UNIQUE KEY uq_member_sport (member_id, sport_id),
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    FOREIGN KEY (sport_id)  REFERENCES sports(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS payment_methods (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(40) NOT NULL UNIQUE,
    needs_ref     TINYINT(1) NOT NULL DEFAULT 0,  -- ask for a transaction / receipt number
    is_active     TINYINT(1) NOT NULL DEFAULT 1,
    sort_order    INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Starting data (change prices in Admin > Settings)
INSERT IGNORE INTO sports (name, monthly_fee, rent_item, rent_fee, sort_order) VALUES
('Gym / Fitness', 2500, NULL, 0, 1),
('Aerobics',      1500, NULL, 0, 2),
('Zumba',         1500, NULL, 0, 3),
('Taekwondo',     1800, 'Uniform (dobok)', 300, 4),
('Karate',        1800, 'Uniform (gi)', 300, 5),
('Boxing',        2000, 'Boxing gloves', 300, 6),
('Kickboxing',    2000, 'Boxing gloves', 300, 7),
('Yoga',          1500, 'Yoga mat', 150, 8);

INSERT IGNORE INTO payment_methods (name, needs_ref, sort_order) VALUES
('Cash', 0, 1),
('Telebirr', 1, 2),
('CBE Birr', 1, 3),
('M-Pesa', 1, 4),
('Bank transfer – CBE', 1, 5),
('Bank transfer – Awash', 1, 6),
('Bank transfer – Dashen', 1, 7),
('Bank transfer – Abyssinia', 1, 8),
('Cheque', 1, 9);
