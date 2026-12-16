/* =========================================================
   ALL WEBSITE CONTENT – edit here, then run: npm run build
   ========================================================= */

export const GYM = {
    name: 'PowerHouse Fitness',
    brandStart: 'Power',
    brandEnd: 'House',
    whatsapp: '251911223344', // international format, no + or spaces
    phoneDisplay: '+251 911 22 33 44',
    phoneLink: '+251911223344',
    email: 'info@powerhousefitness.et',
    address: ['Bole Road, near Edna Mall', 'Addis Ababa, Ethiopia'],
    mapQuery: 'Bole Addis Ababa',
    social: { facebook: '#', instagram: '#', tiktok: '#', telegram: '#' },
};

export const HERO_WORDS = ['Live Strong.', 'Burn Fat.', 'Build Muscle.', 'Feel Amazing.'];

export const STATS = [
    { value: 1200, label: 'Active Members' },
    { value: 15, label: 'Expert Trainers' },
    { value: 40, label: 'Weekly Classes' },
];

export const MARQUEE = ['Strength', 'Cardio', 'Zumba', 'Boxing', 'Yoga', 'Personal Training', 'Nutrition'];

export const FEATURES = [
    { icon: 'ri-medal-line', title: 'Certified Coaches', text: 'Internationally certified trainers' },
    { icon: 'ri-run-line', title: 'Modern Equipment', text: 'Latest machines & free weights' },
    { icon: 'ri-restaurant-line', title: 'Nutrition Plans', text: 'Diet guidance for your goal' },
    { icon: 'ri-shower-line', title: 'Clean Facilities', text: 'Showers, lockers & sauna' },
];

export const PROGRAMS = [
    { icon: 'ri-boxing-line', color: '#0ea5e9', title: 'Strength Training', text: 'Build muscle and power with guided free-weight and machine workouts.' },
    { icon: 'ri-heart-pulse-line', color: '#e63971', title: 'Cardio & Weight Loss', text: 'Burn fat with treadmills, bikes, rowers and high-intensity circuits.' },
    { icon: 'ri-group-line', color: '#8b5cf6', title: 'Aerobics & Zumba', text: 'Fun, high-energy group classes set to music. Great for all levels.' },
    { icon: 'ri-user-star-line', color: '#6366f1', title: 'Personal Training', text: 'One-on-one coaching with a plan built around your body and goals.' },
    { icon: 'ri-mental-health-line', color: '#10b981', title: 'Yoga & Stretching', text: 'Improve flexibility, posture and reduce stress with calm sessions.' },
    { icon: 'ri-sword-line', color: '#f59e0b', title: 'Boxing & Kickboxing', text: 'Learn technique, build stamina and release energy on the bags.' },
];

// [time, class name, coach]
export const SCHEDULE = {
    mon: [['6:00 AM', 'HIIT Blast', 'Samuel'], ['8:00 AM', 'Yoga Flow', 'Hana'], ['6:00 PM', 'Strength Basics', 'Dawit'], ['7:30 PM', 'Zumba', 'Hana']],
    tue: [['6:00 AM', 'Boxing', 'Samuel'], ['7:00 AM', 'Aerobics', 'Hana'], ['6:30 PM', 'Body Pump', 'Dawit']],
    wed: [['6:00 AM', 'HIIT Blast', 'Samuel'], ['8:00 AM', 'Stretch & Mobility', 'Hana'], ['6:00 PM', 'Strength Basics', 'Dawit'], ['7:30 PM', 'Zumba', 'Hana']],
    thu: [['6:00 AM', 'Kickboxing', 'Samuel'], ['7:00 AM', 'Aerobics', 'Hana'], ['6:30 PM', 'Body Pump', 'Dawit']],
    fri: [['6:00 AM', 'HIIT Blast', 'Samuel'], ['8:00 AM', 'Yoga Flow', 'Hana'], ['6:00 PM', 'Leg Day Challenge', 'Dawit']],
    sat: [['7:00 AM', 'Bootcamp (Outdoor)', 'Samuel'], ['9:00 AM', 'Zumba Party', 'Hana'], ['11:00 AM', 'Powerlifting Clinic', 'Dawit']],
    sun: [['8:00 AM', 'Yoga & Recovery', 'Hana']],
};

export const BILLING = [
    { label: 'Monthly', months: 1, discount: 0 },
    { label: '3 Months', months: 3, discount: 10 },
    { label: 'Yearly', months: 12, discount: 20 },
];

export const PLANS = [
    {
        name: 'Basic', icon: 'ri-run-line', monthly: 2500,
        features: [['Gym floor access', true], ['Cardio zone', true], ['Locker & shower', true], ['Group classes', false], ['Personal trainer', false]],
    },
    {
        name: 'Standard', icon: 'ri-fire-line', monthly: 3800, featured: true,
        features: [['Gym floor access', true], ['Cardio zone', true], ['Locker & shower', true], ['Unlimited group classes', true], ['Personal trainer', false]],
    },
    {
        name: 'Premium', icon: 'ri-vip-crown-line', monthly: 6500,
        features: [['Everything in Standard', true], ['8 personal training sessions', true], ['Nutrition plan', true], ['Sauna & steam', true], ['Body composition check', true]],
    },
];

export const TRAINERS = [
    { name: 'Dawit Bekele', role: 'Strength & Conditioning', title: 'Head Coach · 8 yrs', img: 'img/trainer-1.jpg', pos: 'center',
      bio: 'Former national powerlifter. Specialises in muscle gain, strength programs and correct lifting technique.', cta: 'Train with Dawit', plan: 'Premium' },
    { name: 'Hana Girma', role: 'Aerobics & Yoga', title: 'Group Fitness Lead · 6 yrs', img: 'img/trainer-2.jpg', pos: '70% center',
      bio: 'Certified Zumba and yoga instructor. Her energetic classes are the best way to burn fat and have fun.', cta: "Join Hana's Class", plan: 'Standard' },
    { name: 'Samuel Tesfaye', role: 'Boxing & HIIT', title: 'Combat Coach · 5 yrs', img: 'img/trainer-3.jpg', pos: '76% center',
      bio: 'Amateur boxing champion. Builds stamina, speed and confidence with high-intensity sessions.', cta: 'Box with Samuel', plan: 'Standard' },
];

export const GALLERY_FILTERS = [['all', 'All'], ['equipment', 'Equipment'], ['training', 'Training'], ['facility', 'Facility']];

export const GALLERY = [
    { src: 'img/gallery-1.jpg', cat: 'equipment', wide: true, alt: 'Dumbbell rack and gym floor', caption: 'Free Weights Area' },
    { src: 'img/gallery-2.jpg', cat: 'facility', alt: 'Cardio zone with treadmills', caption: 'Cardio Zone' },
    { src: 'img/gallery-3.jpg', cat: 'training', alt: 'Group fitness class', caption: 'Group Classes' },
    { src: 'img/gallery-4.jpg', cat: 'training', alt: 'Member doing barbell shoulder press', caption: 'Strength Training' },
    { src: 'img/gallery-5.jpg', cat: 'training', wide: true, alt: 'Barbell deadlift', caption: 'Powerlifting' },
    { src: 'img/gallery-6.jpg', cat: 'facility', alt: 'Training floor with city view', caption: 'Main Floor' },
    { src: 'img/gallery-7.jpg', cat: 'training', wide: true, alt: 'Yoga pose at sunset', caption: 'Yoga & Stretching' },
    { src: 'img/gallery-8.jpg', cat: 'equipment', wide: true, alt: 'Dumbbells and resistance band', caption: 'Home Workout Kits' },
];

export const TESTIMONIALS = [
    { text: 'I lost 14 kg in 5 months. The trainers kept me motivated every single day.', name: 'Meron A.', since: 2023 },
    { text: 'Best equipment in the city and it\'s always clean. The morning classes are amazing.', name: 'Yonas K.', since: 2022 },
    { text: 'Friendly people and a real community feel. I actually look forward to working out now.', name: 'Selam T.', since: 2024 },
    { text: 'Hana\'s Zumba class is the highlight of my week. So much energy!', name: 'Bethlehem W.', since: 2024 },
    { text: 'Dawit fixed my squat form and my strength went up fast. Worth every birr.', name: 'Abel M.', since: 2021 },
];

export const FAQ = [
    ['I\'m a complete beginner. Is that okay?', 'Absolutely! Every new member gets a free assessment and a coach shows you how to use the equipment safely.'],
    ['How do I pay for membership?', 'You can pay at the front desk with cash or bank transfer, or by Telebirr. Online payment is coming soon.'],
    ['Can I freeze my membership?', 'Yes. 3-month and yearly members can freeze for up to 30 days (for travel, illness etc.).'],
    ['Are there women-only sessions?', 'Yes, we have women-only aerobics and strength sessions every weekday morning. Ask at reception for times.'],
    ['Is parking available?', 'Yes, free parking is available for members in front of the building.'],
];

// Opening hours (24h). Index 0 = Sunday … 6 = Saturday
export const OPENING_HOURS = [[7, 14], [5.5, 22], [5.5, 22], [5.5, 22], [5.5, 22], [5.5, 22], [6, 21]];
export const HOURS_DISPLAY = [
    ['Mon – Fri', '5:30 AM – 10:00 PM'],
    ['Saturday', '6:00 AM – 9:00 PM'],
    ['Sunday', '7:00 AM – 2:00 PM'],
];
