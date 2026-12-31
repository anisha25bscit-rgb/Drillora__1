require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./models/User');
const Alert = require('./models/Alert');
const Drill = require('./models/Drill');
const Incident = require('./models/Incident');
const Resource = require('./models/Resource');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/drillora';

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  await Promise.all([
    User.deleteMany({}),
    Alert.deleteMany({}),
    Drill.deleteMany({}),
    Incident.deleteMany({}),
    Resource.deleteMany({})
  ]);

  const demoPassword = await bcrypt.hash('drillora123', 10);
  const admin = await User.create({
    name: 'Dr. Maya Lin',
    email: 'demo@drillora.app',
    password: demoPassword,
    role: 'admin',
    location: 'Harbor Command Center',
    phone: '+1 555-0148'
  });

  await Alert.insertMany([
    {
      title: 'Coastal Flood Watch',
      type: 'Flood',
      severity: 'High',
      region: 'East Bay District',
      description: 'Heavy tidal surge expected between 18:00 and 23:00. Move vehicles to elevated parking.',
      status: 'Active',
      createdBy: admin._id
    },
    {
      title: 'Transformer Fire Containment',
      type: 'Fire',
      severity: 'Critical',
      region: 'North Industrial Park',
      description: 'Emergency crews on site. Keep a 400m perimeter clear for fire apparatus.',
      status: 'Active',
      createdBy: admin._id
    },
    {
      title: 'Minor Seismic Tremor Advisory',
      type: 'Earthquake',
      severity: 'Moderate',
      region: 'Ridgewood Sector',
      description: 'Magnitude 3.4 tremor recorded. Inspect gas lines and older masonry structures.',
      status: 'Acknowledged',
      createdBy: admin._id
    }
  ]);

  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  await Drill.insertMany([
    {
      title: 'City Hall Evacuation Simulation',
      category: 'Evacuation',
      scheduledDate: new Date(now + 2 * day),
      location: 'Civic Center Plaza',
      participants: 140,
      status: 'Scheduled',
      notes: 'Full floor-by-floor muster check with volunteer wardens.',
      createdBy: admin._id
    },
    {
      title: 'Rapid First-Aid & Triage Workshop',
      category: 'First Aid',
      scheduledDate: new Date(now + 5 * day),
      location: 'Metro Community Hospital',
      participants: 60,
      status: 'Scheduled',
      notes: 'Hands-on CPR, splinting, and emergency communication protocol.',
      createdBy: admin._id
    },
    {
      title: 'School Fire Safety & Exit Drill',
      category: 'Fire Safety',
      scheduledDate: new Date(now - 3 * day),
      location: 'Oakridge High School',
      participants: 320,
      status: 'Completed',
      notes: 'All blocks evacuated in 3 minutes 18 seconds.',
      createdBy: admin._id
    }
  ]);

  await Incident.insertMany([
    {
      title: 'Blocked Underpass on 4th Ave',
      type: 'Road Block',
      severity: 'High',
      location: '4th Ave & River Rd',
      description: 'Standing water and fallen branches blocking both lanes.',
      status: 'Dispatched',
      reportedBy: admin._id,
      reporterName: 'Dr. Maya Lin'
    },
    {
      title: 'Backup Generator Offline',
      type: 'Power Outage',
      severity: 'Moderate',
      location: 'Westside Shelter #2',
      description: 'Secondary diesel generator failed self-test; technician requested.',
      status: 'Open',
      reportedBy: admin._id,
      reporterName: 'Jordan Vance'
    }
  ]);

  await Resource.insertMany([
    { name: 'Emergency Water Crates', category: 'Water', quantity: 240, unit: 'crates', location: 'Central Depot', status: 'Available' },
    { name: 'Trauma First-Aid Kits', category: 'Medical', quantity: 85, unit: 'kits', location: 'Harbor Clinic', status: 'Available' },
    { name: 'Portable Solar Generators', category: 'Power', quantity: 14, unit: 'units', location: 'North Yard', status: 'Low Stock' },
    { name: 'Thermal Blankets', category: 'Shelter', quantity: 420, unit: 'packs', location: 'East Shelter', status: 'Available' },
    { name: 'Ready-to-Eat Meal Packs', category: 'Food', quantity: 650, unit: 'packs', location: 'Central Depot', status: 'Available' }
  ]);

  console.log('✅ Seed complete!');
  console.log('   Demo login: demo@drillora.app / drillora123');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
