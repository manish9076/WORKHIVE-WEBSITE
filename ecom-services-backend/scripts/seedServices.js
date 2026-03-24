// scripts/seedServices.js
// Run: node scripts/seedServices.js
// Seeds categories and services with Urban Company-like data

require('dotenv').config();
const mongoose = require('mongoose');
const axios = require('axios');
const Category = require('../models/Category');
const Service = require('../models/Service');
const User = require('../models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ecom_services';

// Image URLs for each service type (from Unsplash)
const serviceImageUrls = {
    'AC Repair & Service': 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=800&q=80',
    'Washing Machine Repair': 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=800&q=80',
    'Refrigerator Repair': 'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=800&q=80',
    'Electrical Repair': 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=800&q=80',
    'Plumbing Services': 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?w=800&q=80',
    'Home Deep Cleaning': 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=800&q=80',
    'Carpenter Services': 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=800&q=80',
    'Pest Control': 'https://images.unsplash.com/photo-1632935191452-d7d6de61cc65?w=800&q=80',
    'Professional Cook': 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&q=80',
    'Personal Driver': 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=800&q=80',
    'Maid/House Help': 'https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=800&q=80',
    'Security Guard': 'https://images.unsplash.com/photo-1553696299-6f4a5c2d4c96?w=800&q=80',
};

// Gallery images for each service
const serviceGalleryUrls = {
    'AC Repair & Service': [
        'https://images.unsplash.com/photo-1631545308282-03e2d3e40a2d?w=600&q=80',
        'https://images.unsplash.com/photo-1625814231649-2dc19b5e4155?w=600&q=80',
    ],
    'Electrical Repair': [
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80',
        'https://images.unsplash.com/photo-1609220136736-443140cffec6?w=600&q=80',
    ],
    'Home Deep Cleaning': [
        'https://images.unsplash.com/photo-1628177142898-93e36e4e3a50?w=600&q=80',
        'https://images.unsplash.com/photo-1563453392212-326f5e854473?w=600&q=80',
    ],
    'Professional Cook': [
        'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=600&q=80',
        'https://images.unsplash.com/photo-1507048331197-7d4ac70811cf?w=600&q=80',
    ],
};

// Function to fetch image and convert to base64
async function fetchImageAsBase64(url) {
    try {
        const response = await axios.get(url, {
            responseType: 'arraybuffer',
            timeout: 30000,
        });
        const base64 = Buffer.from(response.data, 'binary').toString('base64');
        const contentType = response.headers['content-type'] || 'image/jpeg';
        return `data:${contentType};base64,${base64}`;
    } catch (error) {
        console.log(`   ⚠️  Failed to fetch image: ${url.substring(0, 50)}...`);
        return null;
    }
}

// Categories data
const categories = [
    // Instant Services
    {
        name: 'AC & Appliance Repair',
        slug: 'ac-appliance-repair',
        description: 'Expert repair services for AC, refrigerator, washing machine and more',
        icon: 'Wrench',
        serviceType: 'instant',
        order: 1
    },
    {
        name: 'Electrician',
        slug: 'electrician',
        description: 'Professional electrical repair and installation services',
        icon: 'Zap',
        serviceType: 'instant',
        order: 2
    },
    {
        name: 'Plumber',
        slug: 'plumber',
        description: 'Expert plumbing services for all your needs',
        icon: 'Droplets',
        serviceType: 'instant',
        order: 3
    },
    {
        name: 'Cleaning',
        slug: 'cleaning',
        description: 'Professional home and office cleaning services',
        icon: 'Sparkles',
        serviceType: 'instant',
        order: 4
    },
    {
        name: 'Carpenter',
        slug: 'carpenter',
        description: 'Furniture repair, assembly and custom woodwork',
        icon: 'Hammer',
        serviceType: 'instant',
        order: 5
    },
    {
        name: 'Pest Control',
        slug: 'pest-control',
        description: 'Get rid of pests with our professional services',
        icon: 'Bug',
        serviceType: 'instant',
        order: 6
    },
    // Permanent Services
    {
        name: 'Cooks & Chefs',
        slug: 'cooks-chefs',
        description: 'Hire professional cooks for daily or party cooking',
        icon: 'ChefHat',
        serviceType: 'permanent',
        order: 1
    },
    {
        name: 'Drivers',
        slug: 'drivers',
        description: 'Hire experienced drivers for daily commute or trips',
        icon: 'Car',
        serviceType: 'permanent',
        order: 2
    },
    {
        name: 'House Help',
        slug: 'house-help',
        description: 'Maids, caretakers and domestic help services',
        icon: 'Home',
        serviceType: 'permanent',
        order: 3
    },
    {
        name: 'Security Guards',
        slug: 'security-guards',
        description: 'Professional security personnel for your premises',
        icon: 'Shield',
        serviceType: 'permanent',
        order: 4
    }
];

// Services data (will be linked to categories after creation)
const servicesData = [
    // AC & Appliance Repair Services
    {
        title: 'AC Repair & Service',
        categorySlug: 'ac-appliance-repair',
        serviceType: 'instant',
        basePrice: 299,
        description: 'Professional AC repair, gas refill and servicing',
        tags: ['ac', 'air conditioner', 'cooling', 'repair'],
        isFeatured: true,
        subServices: [
            {
                name: 'AC Gas Refill',
                description: 'Complete gas refilling with leak check',
                price: 1499,
                discountPrice: 1299,
                duration: '60-90 mins',
                warranty: '30 days warranty',
                includes: ['Gas refill', 'Leak detection', 'Pressure check'],
                isPopular: true
            },
            {
                name: 'AC General Service',
                description: 'Complete cleaning and servicing of AC unit',
                price: 499,
                discountPrice: 399,
                duration: '45-60 mins',
                warranty: '7 days warranty',
                includes: ['Filter cleaning', 'Coil cleaning', 'Performance check'],
                isPopular: true
            },
            {
                name: 'AC Compressor Repair',
                description: 'Compressor diagnosis and repair',
                price: 2499,
                duration: '2-3 hours',
                warranty: '90 days warranty',
                includes: ['Diagnosis', 'Repair', 'Testing']
            },
            {
                name: 'AC PCB Repair',
                description: 'Circuit board repair or replacement',
                price: 1999,
                duration: '1-2 hours',
                warranty: '60 days warranty',
                includes: ['Diagnosis', 'PCB repair/replacement', 'Testing']
            },
            {
                name: 'AC Installation',
                description: 'New AC installation with piping',
                price: 1299,
                duration: '2-3 hours',
                warranty: '30 days installation warranty',
                includes: ['Installation', 'Piping (up to 3ft)', 'Testing']
            }
        ]
    },
    {
        title: 'Washing Machine Repair',
        categorySlug: 'ac-appliance-repair',
        serviceType: 'instant',
        basePrice: 199,
        description: 'Expert washing machine repair for all brands',
        tags: ['washing machine', 'laundry', 'repair'],
        subServices: [
            {
                name: 'Motor Issue',
                description: 'Motor not spinning or making noise',
                price: 1299,
                duration: '1-2 hours',
                warranty: '30 days warranty',
                includes: ['Diagnosis', 'Motor repair', 'Testing'],
                isPopular: true
            },
            {
                name: 'Drainage Problem',
                description: 'Water not draining properly',
                price: 499,
                duration: '30-45 mins',
                warranty: '15 days warranty',
                includes: ['Drain pipe cleaning', 'Pump check', 'Testing']
            },
            {
                name: 'Drum Not Spinning',
                description: 'Drum rotation issues',
                price: 899,
                duration: '1-2 hours',
                warranty: '30 days warranty',
                includes: ['Belt check/replacement', 'Motor check', 'Testing']
            },
            {
                name: 'Water Inlet Issue',
                description: 'Water not filling properly',
                price: 599,
                duration: '30-60 mins',
                warranty: '15 days warranty',
                includes: ['Valve check', 'Inlet pipe cleaning', 'Testing']
            }
        ]
    },
    {
        title: 'Refrigerator Repair',
        categorySlug: 'ac-appliance-repair',
        serviceType: 'instant',
        basePrice: 249,
        description: 'Professional refrigerator repair services',
        tags: ['refrigerator', 'fridge', 'cooling', 'repair'],
        subServices: [
            {
                name: 'Not Cooling',
                description: 'Fridge not cooling properly',
                price: 899,
                discountPrice: 749,
                duration: '1-2 hours',
                warranty: '30 days warranty',
                includes: ['Gas check', 'Thermostat check', 'Compressor check'],
                isPopular: true
            },
            {
                name: 'Gas Refill',
                description: 'Complete gas refilling',
                price: 1999,
                duration: '1-2 hours',
                warranty: '90 days warranty',
                includes: ['Gas refill', 'Leak test', 'Performance check']
            },
            {
                name: 'Compressor Issue',
                description: 'Compressor repair or replacement',
                price: 3499,
                duration: '2-4 hours',
                warranty: '6 months warranty',
                includes: ['Diagnosis', 'Compressor work', 'Gas refill if needed']
            }
        ]
    },
    // Electrician Services
    {
        title: 'Electrical Repair',
        categorySlug: 'electrician',
        serviceType: 'instant',
        basePrice: 99,
        description: 'Professional electrical repair and installation',
        tags: ['electrician', 'wiring', 'repair', 'installation'],
        isFeatured: true,
        subServices: [
            {
                name: 'Switch & Socket Repair',
                description: 'Repair or replace faulty switches/sockets',
                price: 149,
                duration: '15-30 mins',
                warranty: '7 days warranty',
                includes: ['Inspection', 'Repair/Replacement'],
                isPopular: true
            },
            {
                name: 'Fan Installation',
                description: 'Ceiling or wall fan installation',
                price: 249,
                duration: '30-45 mins',
                warranty: '7 days installation warranty',
                includes: ['Installation', 'Wiring', 'Testing']
            },
            {
                name: 'Light Installation',
                description: 'Install any type of light fixture',
                price: 199,
                duration: '20-40 mins',
                warranty: '7 days warranty',
                includes: ['Installation', 'Wiring', 'Testing']
            },
            {
                name: 'MCB/Fuse Box Repair',
                description: 'MCB tripping or fuse box issues',
                price: 349,
                duration: '30-60 mins',
                warranty: '15 days warranty',
                includes: ['Diagnosis', 'Repair', 'Safety check'],
                isPopular: true
            },
            {
                name: 'Wiring Work',
                description: 'New wiring or rewiring work',
                price: 499,
                duration: '1-3 hours',
                warranty: '30 days warranty',
                includes: ['Wire installation', 'Concealing', 'Testing']
            }
        ]
    },
    // Plumber Services
    {
        title: 'Plumbing Services',
        categorySlug: 'plumber',
        serviceType: 'instant',
        basePrice: 149,
        description: 'Expert plumbing repair and installation',
        tags: ['plumber', 'pipe', 'leak', 'tap', 'bathroom'],
        isFeatured: true,
        subServices: [
            {
                name: 'Tap Repair/Replacement',
                description: 'Fix leaking or broken taps',
                price: 199,
                duration: '15-30 mins',
                warranty: '7 days warranty',
                includes: ['Repair/Replacement', 'Leak check'],
                isPopular: true
            },
            {
                name: 'Pipe Leakage',
                description: 'Fix pipe leaks and blockages',
                price: 349,
                duration: '30-60 mins',
                warranty: '15 days warranty',
                includes: ['Leak detection', 'Repair', 'Testing']
            },
            {
                name: 'Toilet Repair',
                description: 'Flush, seat or blockage issues',
                price: 299,
                duration: '30-45 mins',
                warranty: '15 days warranty',
                includes: ['Diagnosis', 'Repair', 'Testing'],
                isPopular: true
            },
            {
                name: 'Geyser Installation',
                description: 'Water heater installation',
                price: 499,
                duration: '1-2 hours',
                warranty: '30 days warranty',
                includes: ['Installation', 'Piping', 'Testing']
            },
            {
                name: 'Bathroom Fitting',
                description: 'Install bathroom fixtures',
                price: 599,
                duration: '1-2 hours',
                warranty: '30 days warranty',
                includes: ['Installation', 'Fitting', 'Testing']
            }
        ]
    },
    // Cleaning Services
    {
        title: 'Home Deep Cleaning',
        categorySlug: 'cleaning',
        serviceType: 'instant',
        basePrice: 1999,
        description: 'Complete home deep cleaning service',
        tags: ['cleaning', 'deep clean', 'home', 'sanitization'],
        isFeatured: true,
        subServices: [
            {
                name: '1 BHK Deep Cleaning',
                description: 'Complete cleaning for 1 BHK apartment',
                price: 1999,
                discountPrice: 1799,
                duration: '3-4 hours',
                warranty: 'Satisfaction guarantee',
                includes: ['All rooms', 'Kitchen', 'Bathroom', 'Balcony'],
                isPopular: true
            },
            {
                name: '2 BHK Deep Cleaning',
                description: 'Complete cleaning for 2 BHK apartment',
                price: 2999,
                discountPrice: 2599,
                duration: '4-5 hours',
                warranty: 'Satisfaction guarantee',
                includes: ['All rooms', 'Kitchen', 'Bathrooms', 'Balcony'],
                isPopular: true
            },
            {
                name: '3 BHK Deep Cleaning',
                description: 'Complete cleaning for 3 BHK apartment',
                price: 3999,
                discountPrice: 3499,
                duration: '5-6 hours',
                warranty: 'Satisfaction guarantee',
                includes: ['All rooms', 'Kitchen', 'Bathrooms', 'Balcony']
            },
            {
                name: 'Kitchen Deep Cleaning',
                description: 'Intensive kitchen cleaning',
                price: 1299,
                duration: '2-3 hours',
                warranty: 'Satisfaction guarantee',
                includes: ['Chimney', 'Cabinets', 'Appliances', 'Floor', 'Sink']
            },
            {
                name: 'Bathroom Deep Cleaning',
                description: 'Per bathroom deep cleaning',
                price: 599,
                duration: '1-1.5 hours',
                warranty: 'Satisfaction guarantee',
                includes: ['Tiles', 'Fixtures', 'Floor', 'Sanitization']
            }
        ]
    },
    // Carpenter Services
    {
        title: 'Carpenter Services',
        categorySlug: 'carpenter',
        serviceType: 'instant',
        basePrice: 299,
        description: 'Furniture repair, assembly and woodwork',
        tags: ['carpenter', 'furniture', 'wood', 'repair'],
        subServices: [
            {
                name: 'Furniture Assembly',
                description: 'Assemble new furniture',
                price: 399,
                duration: '1-2 hours',
                warranty: '7 days warranty',
                includes: ['Assembly', 'Hardware check'],
                isPopular: true
            },
            {
                name: 'Door Repair',
                description: 'Fix door hinges, locks, alignment',
                price: 349,
                duration: '30-60 mins',
                warranty: '15 days warranty',
                includes: ['Hinge repair', 'Lock fix', 'Alignment']
            },
            {
                name: 'Bed Repair',
                description: 'Fix squeaky or broken beds',
                price: 499,
                duration: '1-2 hours',
                warranty: '15 days warranty',
                includes: ['Structure repair', 'Tightening', 'Support fix']
            },
            {
                name: 'Wardrobe Repair',
                description: 'Fix wardrobe doors, shelves, hinges',
                price: 449,
                duration: '1-2 hours',
                warranty: '15 days warranty',
                includes: ['Hinge repair', 'Shelf fix', 'Door alignment']
            },
            {
                name: 'Drawer/Cabinet Repair',
                description: 'Fix drawers and cabinet issues',
                price: 299,
                duration: '30-60 mins',
                warranty: '15 days warranty',
                includes: ['Slide repair', 'Handle fix', 'Structure repair']
            }
        ]
    },
    // Pest Control
    {
        title: 'Pest Control',
        categorySlug: 'pest-control',
        serviceType: 'instant',
        basePrice: 799,
        description: 'Professional pest control services',
        tags: ['pest', 'cockroach', 'termite', 'mosquito'],
        subServices: [
            {
                name: 'Cockroach Control',
                description: 'Gel treatment for cockroaches',
                price: 799,
                discountPrice: 699,
                duration: '30-45 mins',
                warranty: '30 days warranty',
                includes: ['Gel treatment', 'All rooms coverage'],
                isPopular: true
            },
            {
                name: 'Ant Control',
                description: 'Treatment for ant infestation',
                price: 699,
                duration: '30-45 mins',
                warranty: '30 days warranty',
                includes: ['Spray treatment', 'Entry point sealing']
            },
            {
                name: 'Bed Bug Treatment',
                description: 'Complete bed bug elimination',
                price: 1499,
                duration: '1-2 hours',
                warranty: '45 days warranty',
                includes: ['Spray treatment', 'Mattress treatment'],
                isPopular: true
            },
            {
                name: 'Termite Control',
                description: 'Anti-termite treatment',
                price: 2999,
                duration: '2-3 hours',
                warranty: '1 year warranty',
                includes: ['Drilling', 'Chemical treatment', 'Sealing']
            },
            {
                name: 'General Pest Control',
                description: 'Complete pest control package',
                price: 1299,
                discountPrice: 999,
                duration: '1-2 hours',
                warranty: '60 days warranty',
                includes: ['Cockroach', 'Ants', 'Spiders', 'Lizards']
            }
        ]
    },
    // Permanent Services - Cooks
    {
        title: 'Professional Cook',
        categorySlug: 'cooks-chefs',
        serviceType: 'permanent',
        basePrice: 8000,
        description: 'Hire experienced cooks for daily cooking',
        tags: ['cook', 'chef', 'food', 'kitchen'],
        isFeatured: true,
        permanentDetails: {
            salaryPerMonth: 12000,
            workingHoursPerDay: 4,
            experienceRequired: '1-2 years',
            benefits: ['Meals provided', 'Weekly off']
        },
        subServices: [
            {
                name: 'Basic Cook (2 meals)',
                description: 'Prepares 2 meals per day for family',
                price: 8000,
                duration: '3-4 hours/day',
                includes: ['Lunch', 'Dinner', 'Basic Indian cuisine']
            },
            {
                name: 'Full-time Cook (3 meals)',
                description: 'Prepares all meals including breakfast',
                price: 12000,
                duration: '5-6 hours/day',
                includes: ['Breakfast', 'Lunch', 'Dinner', 'Snacks'],
                isPopular: true
            },
            {
                name: 'Live-in Cook',
                description: 'Stay-in cook for complete food management',
                price: 18000,
                duration: 'Full day',
                includes: ['All meals', 'Party cooking', 'Kitchen management']
            },
            {
                name: 'Party/Event Cook',
                description: 'Cook for parties and special events',
                price: 2500,
                duration: 'Per event',
                includes: ['Menu planning', 'Cooking', 'Serving assistance']
            }
        ]
    },
    // Permanent Services - Drivers
    {
        title: 'Personal Driver',
        categorySlug: 'drivers',
        serviceType: 'permanent',
        basePrice: 10000,
        description: 'Hire experienced drivers for daily commute',
        tags: ['driver', 'car', 'commute', 'travel'],
        isFeatured: true,
        permanentDetails: {
            salaryPerMonth: 15000,
            workingHoursPerDay: 8,
            experienceRequired: '2-3 years',
            benefits: ['Fuel allowance', 'Weekly off', 'OT pay']
        },
        subServices: [
            {
                name: 'Part-time Driver',
                description: 'For office commute and errands',
                price: 10000,
                duration: '4-5 hours/day',
                includes: ['Office commute', 'Local errands'],
                isPopular: true
            },
            {
                name: 'Full-time Driver',
                description: 'Available throughout the day',
                price: 15000,
                duration: '8-10 hours/day',
                includes: ['All travel needs', 'Car maintenance oversight'],
                isPopular: true
            },
            {
                name: 'Live-in Driver',
                description: 'Stay-in driver for 24/7 availability',
                price: 20000,
                duration: 'On-call 24/7',
                includes: ['All travel', 'Night availability', 'Outstation trips']
            },
            {
                name: 'Outstation Driver',
                description: 'For long distance trips',
                price: 1500,
                duration: 'Per day',
                includes: ['Driving', 'Basic car care']
            }
        ]
    },
    // Permanent Services - House Help
    {
        title: 'Maid/House Help',
        categorySlug: 'house-help',
        serviceType: 'permanent',
        basePrice: 5000,
        description: 'Domestic help for household chores',
        tags: ['maid', 'house help', 'cleaning', 'domestic'],
        isFeatured: true,
        permanentDetails: {
            salaryPerMonth: 8000,
            workingHoursPerDay: 4,
            experienceRequired: 'Fresher OK',
            benefits: ['Meals provided', 'Weekly off']
        },
        subServices: [
            {
                name: 'Part-time Maid',
                description: 'For basic cleaning and utensils',
                price: 5000,
                duration: '2-3 hours/day',
                includes: ['Sweeping', 'Mopping', 'Utensils'],
                isPopular: true
            },
            {
                name: 'Full-time Maid',
                description: 'Complete household management',
                price: 10000,
                duration: '6-8 hours/day',
                includes: ['All cleaning', 'Laundry', 'Ironing', 'Basic cooking'],
                isPopular: true
            },
            {
                name: 'Live-in Maid',
                description: 'Stay-in domestic help',
                price: 15000,
                duration: 'Full day',
                includes: ['All household work', 'Cooking', 'Childcare assistance']
            },
            {
                name: 'Babysitter/Nanny',
                description: 'Childcare specialist',
                price: 12000,
                duration: '8 hours/day',
                includes: ['Child supervision', 'Feeding', 'Basic education activities']
            }
        ]
    },
    // Permanent Services - Security
    {
        title: 'Security Guard',
        categorySlug: 'security-guards',
        serviceType: 'permanent',
        basePrice: 12000,
        description: 'Professional security personnel',
        tags: ['security', 'guard', 'watchman', 'safety'],
        permanentDetails: {
            salaryPerMonth: 15000,
            workingHoursPerDay: 12,
            experienceRequired: '1-2 years',
            benefits: ['Uniform provided', 'Weekly off', 'OT pay']
        },
        subServices: [
            {
                name: 'Day Security Guard',
                description: 'Security during day hours',
                price: 12000,
                duration: '12 hours (day shift)',
                includes: ['Gate management', 'Visitor log', 'Patrolling']
            },
            {
                name: 'Night Security Guard',
                description: 'Security during night hours',
                price: 14000,
                duration: '12 hours (night shift)',
                includes: ['Night patrol', 'Gate management', 'Emergency response'],
                isPopular: true
            },
            {
                name: '24/7 Security (2 guards)',
                description: 'Round the clock security coverage',
                price: 25000,
                duration: '24 hours',
                includes: ['Day & night coverage', 'Shift management'],
                isPopular: true
            },
            {
                name: 'Event Security',
                description: 'Security for events and functions',
                price: 1500,
                duration: 'Per event',
                includes: ['Crowd management', 'Entry check', 'Emergency handling']
            }
        ]
    }
];

const seedData = async () => {
    try {
        await mongoose.connect(MONGO_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log('Connected to MongoDB');

        // Get admin user for createdBy field
        const adminUser = await User.findOne({ role: 'admin' });
        if (!adminUser) {
            console.log('⚠️  No admin user found. Run seedAdmin.js first.');
            console.log('   Run: node scripts/seedAdmin.js');
            process.exit(1);
        }

        // Clear existing data
        console.log('\n🗑️  Clearing existing categories and services...');
        await Category.deleteMany({});
        await Service.deleteMany({});

        // Seed categories
        console.log('\n📁 Seeding categories...');
        const createdCategories = await Category.insertMany(
            categories.map(cat => ({ ...cat, createdBy: adminUser._id }))
        );
        console.log(`   ✅ Created ${createdCategories.length} categories`);

        // Create a map of slug to category ID
        const categoryMap = {};
        createdCategories.forEach(cat => {
            categoryMap[cat.slug] = cat._id;
        });

        // Seed services with images
        console.log('\n🛠️  Seeding services with images...');
        console.log('   📷 Fetching images from internet (this may take a while)...\n');

        // Helper function to generate slug
        const generateSlug = (title) => {
            return title
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
        };

        const servicesToCreate = [];

        for (const service of servicesData) {
            const categoryId = categoryMap[service.categorySlug];
            if (!categoryId) {
                console.log(`   ⚠️  Category not found for ${service.title}: ${service.categorySlug}`);
                continue;
            }

            const { categorySlug, ...serviceData } = service;

            // Fetch main image
            let mainImage = null;
            const imageUrl = serviceImageUrls[service.title];
            if (imageUrl) {
                console.log(`   📷 Fetching image for: ${service.title}`);
                mainImage = await fetchImageAsBase64(imageUrl);
            }

            // Fetch gallery images
            let galleryImages = [];
            const galleryUrls = serviceGalleryUrls[service.title];
            if (galleryUrls && galleryUrls.length > 0) {
                console.log(`   🖼️  Fetching ${galleryUrls.length} gallery images for: ${service.title}`);
                for (const url of galleryUrls) {
                    const img = await fetchImageAsBase64(url);
                    if (img) galleryImages.push(img);
                }
            }

            servicesToCreate.push({
                ...serviceData,
                slug: generateSlug(service.title),
                category: categoryId,
                createdBy: adminUser._id,
                image: mainImage,
                images: galleryImages.length > 0 ? galleryImages : undefined,
            });
        }

        const createdServices = await Service.insertMany(servicesToCreate);
        console.log(`\n   ✅ Created ${createdServices.length} services with images`);

        // Summary
        console.log('\n' + '='.repeat(50));
        console.log('✅ SEEDING COMPLETE!');
        console.log('='.repeat(50));
        console.log(`\n📊 Summary:`);
        console.log(`   Categories: ${createdCategories.length}`);
        console.log(`   Services: ${createdServices.length}`);

        const withImages = servicesToCreate.filter(s => s.image).length;
        const withGallery = servicesToCreate.filter(s => s.images && s.images.length > 0).length;
        console.log(`   Services with main image: ${withImages}`);
        console.log(`   Services with gallery images: ${withGallery}`);

        const instantCategories = createdCategories.filter(c => c.serviceType === 'instant');
        const permanentCategories = createdCategories.filter(c => c.serviceType === 'permanent');
        console.log(`\n   Instant Service Categories: ${instantCategories.length}`);
        instantCategories.forEach(c => console.log(`      - ${c.name}`));
        console.log(`\n   Permanent Service Categories: ${permanentCategories.length}`);
        permanentCategories.forEach(c => console.log(`      - ${c.name}`));

    } catch (error) {
        console.error('❌ Error seeding data:', error.message);
    } finally {
        await mongoose.connection.close();
        console.log('\n📪 MongoDB connection closed');
        process.exit(0);
    }
};

seedData();
