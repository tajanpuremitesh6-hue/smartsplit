/**
 * Optional CLI seed script to populate a local/Atlas MongoDB database with realistic demo data.
 * Run with: npm --prefix backend run seed
 * Password for all demo users: SmartSplit@123
 */
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Group } from '../models/Group.js';
import { Expense } from '../models/Expense.js';
import { Settlement } from '../models/Settlement.js';
import { Activity } from '../models/Activity.js';
import { calculateParticipantShares } from '../services/moneyService.js';

async function seed() {
  await connectDB(env.MONGODB_URI);
  console.log('Connected to MongoDB for seeding…');

  const passwordHash = await bcrypt.hash('SmartSplit@123', 12);

  const demoUsers = [
    { name: 'Aarav Sharma', email: 'aarav@smartsplit.dev', avatarColor: '#10B981' },
    { name: 'Priya Nair', email: 'priya@smartsplit.dev', avatarColor: '#0EA5E9' },
    { name: 'Rohan Mehta', email: 'rohan@smartsplit.dev', avatarColor: '#6366F1' },
    { name: 'Ananya Verma', email: 'ananya@smartsplit.dev', avatarColor: '#F59E0B' },
  ];

  const users = [];
  for (const u of demoUsers) {
    let doc = await User.findOne({ email: u.email });
    if (!doc) {
      doc = await User.create({ ...u, passwordHash });
    }
    users.push(doc);
  }
  const [aarav, priya, rohan, ananya] = users;

  // Create demo flatmates group if missing
  let flatGroup = await Group.findOne({ name: 'Indiranagar Flat 4B', createdBy: aarav._id });
  if (!flatGroup) {
    flatGroup = await Group.create({
      name: 'Indiranagar Flat 4B',
      description: 'Monthly rent, electricity, Wi-Fi, groceries, and household supplies.',
      category: 'home',
      createdBy: aarav._id,
      members: [
        { user: aarav._id, role: 'admin' },
        { user: priya._id, role: 'member' },
        { user: rohan._id, role: 'member' },
      ],
    });

    await Expense.create({
      group: flatGroup._id,
      title: 'Monthly Rent - December',
      amountPaise: 4500000,
      category: 'rent',
      date: new Date(),
      payer: aarav._id,
      splitType: 'equal',
      participants: calculateParticipantShares({
        amountPaise: 4500000,
        splitType: 'equal',
        participants: [{ user: aarav._id }, { user: priya._id }, { user: rohan._id }],
      }),
      createdBy: aarav._id,
    });

    await Expense.create({
      group: flatGroup._id,
      title: 'BigBasket Groceries',
      amountPaise: 325000,
      category: 'groceries',
      date: new Date(Date.now() - 3 * 86400000),
      payer: priya._id,
      splitType: 'unequal',
      participants: calculateParticipantShares({
        amountPaise: 325000,
        splitType: 'unequal',
        participants: [
          { user: aarav._id, weight: 2 },
          { user: priya._id, weight: 1 },
          { user: rohan._id, weight: 1 },
        ],
      }),
      createdBy: priya._id,
    });

    await Settlement.create({
      group: flatGroup._id,
      fromUser: priya._id,
      toUser: aarav._id,
      amountPaise: 1000000,
      method: 'upi',
      note: 'Rent partial settlement via GPay',
      settledAt: new Date(Date.now() - 1 * 86400000),
      recordedBy: priya._id,
    });

    await Activity.create({
      group: flatGroup._id,
      actor: aarav._id,
      action: 'group_created',
      summary: 'Aarav Sharma created "Indiranagar Flat 4B" (seeded demo data).',
    });
  }

  let tripGroup = await Group.findOne({ name: 'Goa Long Weekend', createdBy: aarav._id });
  if (!tripGroup) {
    tripGroup = await Group.create({
      name: 'Goa Long Weekend',
      description: 'Villa stay, scooters, flights, and beachside dinners.',
      category: 'trip',
      createdBy: aarav._id,
      members: [
        { user: aarav._id, role: 'admin' },
        { user: priya._id, role: 'member' },
        { user: rohan._id, role: 'member' },
        { user: ananya._id, role: 'member' },
      ],
    });

    await Expense.create({
      group: tripGroup._id,
      title: 'Airbnb Villa Booking',
      amountPaise: 2400000,
      category: 'accommodation',
      date: new Date(Date.now() - 10 * 86400000),
      payer: rohan._id,
      splitType: 'percentage',
      participants: calculateParticipantShares({
        amountPaise: 2400000,
        splitType: 'percentage',
        participants: [
          { user: aarav._id, percentageBps: 2500 },
          { user: priya._id, percentageBps: 2500 },
          { user: rohan._id, percentageBps: 2500 },
          { user: ananya._id, percentageBps: 2500 },
        ],
      }),
      createdBy: rohan._id,
    });

    await Expense.create({
      group: tripGroup._id,
      title: 'Dinner at Fisherman’s Wharf',
      amountPaise: 640000,
      category: 'food',
      date: new Date(Date.now() - 7 * 86400000),
      payer: aarav._id,
      splitType: 'exact',
      participants: calculateParticipantShares({
        amountPaise: 640000,
        splitType: 'exact',
        participants: [
          { user: aarav._id, sharePaise: 180000 },
          { user: priya._id, sharePaise: 140000 },
          { user: rohan._id, sharePaise: 170000 },
          { user: ananya._id, sharePaise: 150000 },
        ],
      }),
      createdBy: aarav._id,
    });
  }

  console.log('✓ Demo seed complete. Login with aarav@smartsplit.dev / SmartSplit@123');
  await disconnectDB();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
