-- PowerHouse Fitness – member & SMS reminder database
-- Import this once in cPanel > phpMyAdmin (select your database, then "Import").

CREATE TABLE IF NOT EXISTS members (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    phone         VARCHAR(20)  NOT NULL,          -- stored as +2519XXXXXXXX
    plan          VARCHAR(255) NOT NULL DEFAULT '',  -- sports summary, e.g. "Boxing + Aerobics"
    monthly_fee   DECIMAL(10,2) NOT NULL DEFAULT 0,
    start_date    DATE NOT NULL,
    expiry_date   DATE NOT NULL,                  -- next payment due date
    sms_enabled   TINYINT(1) NOT NULL DEFAULT 1,  -- member can opt out
    status        ENUM('active','frozen','cancelled') NOT NULL DEFAULT 'active',
    notes         VARCHAR(255) NULL,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_expiry (expiry_date),
    INDEX idx_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS payments (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    member_id   INT UNSIGNED NOT NULL,
    amount      DECIMAL(10,2) NOT NULL,
    months      TINYINT UNSIGNED NOT NULL,
    method      VARCHAR(40) NOT NULL DEFAULT 'Cash',
    reference   VARCHAR(80) NULL,                 -- Telebirr / bank transaction number
    paid_on     DATE NOT NULL,
    new_expiry  DATE NOT NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sms_log (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    member_id   INT UNSIGNED NULL,
    phone       VARCHAR(20) NOT NULL,
    type        VARCHAR(20) NOT NULL,             -- before / due / overdue / manual / receipt / test
    due_date    DATE NULL,
    message     TEXT NOT NULL,
    status      VARCHAR(20) NOT NULL,             -- sent / failed / dry-run
    response    TEXT NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_dupe (member_id, type, due_date),
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------
-- Sports categories, member sports, payment methods (v2)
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
