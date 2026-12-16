<?php
/**
 * Copy this file to config.php and fill in your values.
 * NEVER share config.php – it contains passwords.
 */
return [
    // --- Gym info (used in SMS text) ---
    'gym_name'  => 'PowerHouse Fitness',
    'gym_phone' => '0911223344',
    'timezone'  => 'Africa/Addis_Ababa',

    // --- Database (cPanel > MySQL Databases) ---
    'db_host' => 'localhost',
    'db_name' => 'cpuser_gym',
    'db_user' => 'cpuser_gymuser',
    'db_pass' => 'CHANGE_ME',

    // --- Admin login ---
    // Create a hash by opening admin/make-password.php?p=YourPassword ONCE on the server
    // (then delete make-password.php), and paste the result here.
    'admin_user'          => 'admin',
    'admin_password_hash' => '',

    // --- SMS gateway ---
    // 'dry_run' => true  : messages are only written to the SMS log (nothing is sent, no cost).
    // Set to false after you have an SMS account and tested with "Send test SMS".
    'sms' => [
        'dry_run'     => true,
        'provider'    => 'afromessage',
        'api_url'     => 'https://api.afromessage.com/api/send',
        'token'       => '',            // API token from your AfroMessage dashboard
        'identifier'  => '',            // "from" identifier ID from the dashboard
        'sender_name' => '',            // approved sender name (optional)
    ],

    // --- Reminder rules ---
    'remind_days_before'  => 3,   // SMS this many days before the due date
    'remind_on_due_date'  => true,
    'remind_days_after'   => 3,   // SMS this many days after, if still unpaid (0 = off)
    'send_receipt_sms'    => true, // thank-you SMS when a payment is recorded

    // --- SMS templates ---
    // Placeholders: {name} {plan} {amount} {date} {days} {gym} {phone}
    'templates' => [
        'before'  => "ሰላም {name}፣ የ{gym} አባልነትዎ በ{date} ያበቃል። እባክዎ {amount} ብር ይክፈሉ።\nHi {name}, your {gym} membership expires on {date}. Please pay {amount} ETB. Info: {phone}",
        'due'     => "ሰላም {name}፣ የ{gym} ክፍያዎ ዛሬ ነው ({amount} ብር)።\nHi {name}, your {gym} payment of {amount} ETB is due TODAY. Thank you! {phone}",
        'overdue' => "ሰላም {name}፣ የ{gym} ክፍያዎ ከ{days} ቀን በፊት አልፏል። እባክዎ በቅርቡ ይክፈሉ።\nHi {name}, your {gym} payment ({amount} ETB) is {days} days overdue. Please renew soon. {phone}",
        'receipt' => "እናመሰግናለን {name}! ክፍያዎ ደርሷል። አባልነትዎ እስከ {date} ድረስ ነው።\nThank you {name}! Payment received. Your {gym} membership is valid until {date}.",
    ],
];
