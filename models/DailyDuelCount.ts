import mongoose, { Schema } from 'mongoose';

const dailyDuelCountSchema = new Schema({
    userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date:      { type: Date, required: true },
    count:     { type: Number, default: 0 },
    // Guided-Practice tutoring sessions used today — tracked separately from
    // `count` (real duels). Free users get 3 duels/day and, independently,
    // 2 Practice sessions/day (see app/api/practice/submit). $inc treats a
    // missing field as 0, so pre-existing documents from before this field
    // existed still work.
    practiceCount: { type: Number, default: 0 },
    // New Code Review sessions started today (see app/api/review/start) —
    // free users get 1/day; revision rounds within an already-started
    // session don't count against this.
    reviewCount: { type: Number, default: 0 },
    // Diagnostics Bay samples generated today (see app/api/diagnostics/start)
    // — free users get 1/day; grading the sample you already loaded doesn't
    // count against this.
    diagnosticsCount: { type: Number, default: 0 }
});

// One counter document per user per day — the unique index is what makes the
// reservation in app/api/duels/route.ts race-safe under concurrent requests.
dailyDuelCountSchema.index({ userId: 1, date: 1 }, { unique: true });

export default mongoose.models.DailyDuelCount || mongoose.model('DailyDuelCount', dailyDuelCountSchema);
