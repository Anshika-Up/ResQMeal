const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const NGOProfile = require('../models/NGOProfile');

// Load env variables
dotenv.config();

const NGOsToSeed = [
  {
    name: 'NGO Admin Hope',
    email: 'contact@hopefeed.org',
    password: 'password123',
    phoneNumber: '+919876543210',
    ngoName: 'Hope Feeding Foundation',
    registrationNumber: 'NGO-12345-HOPE',
    address: '100 Humanitarian Way, City Center',
    coordinates: [77.5946, 12.9716],
    isVerified: true
  },
  {
    name: 'NGO Admin Green',
    email: 'info@greenearth.org',
    password: 'password123',
    phoneNumber: '+919876543211',
    ngoName: 'Green Earth Rescue',
    registrationNumber: 'NGO-67890-GREEN',
    address: '25 Eco Park Avenue, Green District',
    coordinates: [77.6412, 12.9279],
    isVerified: true
  },
  {
    name: 'NGO Admin Unity',
    email: 'support@unityfood.org',
    password: 'password123',
    phoneNumber: '+919876543212',
    ngoName: 'Unity Food Bank',
    registrationNumber: 'NGO-11223-UNITY',
    address: '89 Brotherhood Boulevard, Harmony Square',
    coordinates: [77.5804, 12.9915],
    isVerified: false // One unverified to prove unverified listing also shows
  }
];

const seedNGOs = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/resqmeal';
    console.log('Connecting to database:', mongoUri);
    await mongoose.connect(mongoUri);
    console.log('Database connected successfully.');

    for (const data of NGOsToSeed) {
      const existingUser = await User.findOne({ email: data.email });

      if (existingUser) {
        console.log(`NGO Admin with email ${data.email} already exists.`);
        // Check if profile exists
        const existingProfile = await NGOProfile.findOne({ user: existingUser._id });
        if (existingProfile) {
          console.log(`NGO Profile for ${data.ngoName} already exists. Updating verification flag...`);
          existingProfile.isVerified = data.isVerified;
          await existingProfile.save();
        } else {
          await NGOProfile.create({
            user: existingUser._id,
            ngoName: data.ngoName,
            registrationNumber: data.registrationNumber,
            isVerified: data.isVerified,
            address: data.address,
            location: {
              type: 'Point',
              coordinates: data.coordinates
            }
          });
          console.log(`NGO Profile for ${data.ngoName} created successfully.`);
        }
      } else {
        // Create user
        const user = await User.create({
          name: data.name,
          email: data.email,
          password: data.password,
          role: 'ngo_admin',
          phoneNumber: data.phoneNumber,
        });
        console.log(`NGO Admin User for ${data.ngoName} created.`);

        // Create NGO profile
        await NGOProfile.create({
          user: user._id,
          ngoName: data.ngoName,
          registrationNumber: data.registrationNumber,
          isVerified: data.isVerified,
          address: data.address,
          location: {
            type: 'Point',
            coordinates: data.coordinates
          }
        });
        console.log(`NGO Profile for ${data.ngoName} created successfully.`);
      }
    }

    console.log('Seeding finished successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding NGOs:', error);
    process.exit(1);
  }
};

seedNGOs();
