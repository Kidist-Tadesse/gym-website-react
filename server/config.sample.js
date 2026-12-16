/**
 * Settings for the admin panel.
 * On first start this file is copied to config.js – edit config.js, not this file.
 * NEVER share config.js: it contains your SMS token.
 */
export default {
    // --- Gym info (used in SMS text) ---
    gymName: 'PowerHouse Fitness',
    gymPhone: '0911223344',
    timezone: 'Africa/Addis_Ababa',

    // --- Web server ---
    port: 3000,

    // --- First admin login ---
    // Created the first time the app starts. Log in, then change the password in Settings.
    adminUser: 'admin',
    adminPassword: 'ChangeMe123',

    // --- Payment reminders (shown in the admin panel: menu "Reminders") ---
    reminderDaysBefore: 3,     // show members this many days before their due date

    // --- SMS (OFF) ---
    // false = no SMS at all; reminders are only shown in the admin panel.
    // true  = also send SMS (needs an SMS account, see the settings below).
    smsEnabled: false,

    // --- SMS gateway (only used when smsEnabled is true) ---
    // dryRun: true  -> messages are only written to the SMS log (nothing sent, no cost).
    // Set to false after you have an SMS account and tested with "Send test SMS".
    sms: {
        dryRun: true,
        provider: 'afromessage',
        apiUrl: 'https://api.afromessage.com/api/send',
        token: '',              // API token from your AfroMessage dashboard
        identifier: '',         // "from" identifier ID from the dashboard
        senderName: '',         // approved sender name (optional)
    },

    // --- SMS reminder rules (only used when smsEnabled is true) ---
    autoReminders: true,       // send reminders automatically once a day
    reminderHour: 9,           // ...after this hour (24h clock)
    remindDaysBefore: 3,       // SMS this many days before the due date (0 = off)
    remindOnDueDate: true,
    remindDaysAfter: 3,        // SMS this many days after, if still unpaid (0 = off)
    sendReceiptSms: true,      // thank-you SMS when a payment is recorded

    // --- SMS templates ---
    // Placeholders: {name} {plan} {amount} {date} {days} {gym} {phone}
    templates: {
        before: 'ሰላም {name}፣ የ{gym} አባልነትዎ በ{date} ያበቃል። እባክዎ {amount} ብር ይክፈሉ።\nHi {name}, your {gym} membership ({plan}) expires on {date}. Please pay {amount} ETB. Info: {phone}',
        due: 'ሰላም {name}፣ የ{gym} ክፍያዎ ዛሬ ነው ({amount} ብር)።\nHi {name}, your {gym} payment of {amount} ETB is due TODAY. Thank you! {phone}',
        overdue: 'ሰላም {name}፣ የ{gym} ክፍያዎ ከ{days} ቀን በፊት አልፏል። እባክዎ በቅርቡ ይክፈሉ።\nHi {name}, your {gym} payment ({amount} ETB) is {days} days overdue. Please renew soon. {phone}',
        receipt: 'እናመሰግናለን {name}! ክፍያዎ ደርሷል። አባልነትዎ እስከ {date} ድረስ ነው።\nThank you {name}! Payment received. Your {gym} membership is valid until {date}.',
    },
};
