// Script to migrate legacy JSONAssignment documents to canonical Assignment documents

import dotenv from 'dotenv';
import mongoose from 'mongoose';
import mapJsonToAssignment from '../mappers/v1/jsonToAssignment.js';

dotenv.config();

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/aaie';

async function run(): Promise<void> {
  await mongoose.connect(MONGO_URI);
  // eslint-disable-next-line no-console
  console.log('Connected to', MONGO_URI);

  // Import legacy model and new model
  // legacy model file was removed; if legacy collection exists, refer directly by name
  const JSONAssignment = mongoose.models.JSONAssignment || mongoose.model('JSONAssignment', new mongoose.Schema({}, { strict: false }));
  const { Assignment } = await import('../models/v1/Assignment.js');

  const cursor = JSONAssignment.find().cursor();
  let migrated = 0;
  let skipped = 0;
  for await (const doc of cursor) {
    try {
      const plain = doc.toObject ? doc.toObject() : doc;
      const mapped = mapJsonToAssignment(plain);

      // preserve original _id to avoid breaking references
      const id = doc._id;
      await Assignment.findByIdAndUpdate(id, { ...mapped }, { upsert: true, new: true, setDefaultsOnInsert: true });
      migrated++;
      if (migrated % 50 === 0) {
        // eslint-disable-next-line no-console
        console.log(`Migrated ${migrated} documents...`);
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Failed to migrate doc', doc._id, err);
      skipped++;
    }
  }

  // eslint-disable-next-line no-console
  console.log(`Migration finished. migrated=${migrated}, skipped=${skipped}`);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch(err => {
  // eslint-disable-next-line no-console
  console.error('Migration failed', err);
  process.exit(2);
});
