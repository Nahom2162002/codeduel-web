import mongoose, { Schema } from 'mongoose';

// One counter document per user per day — free users get 2 flashcards rounds
// per day (see app/api/flashcards/session); Pro is unlimited. Separate from
// DailyDuelCount since flashcards don't share the duels/practice slot pool —
// it's its own free-tier allowance. cardsAnswered is a second, independent
// cap enforced in app/api/flashcards/answer — `count` alone only limits how
// many *sessions* a free user can start, not how many cards they can answer
// once they have a problem ID in hand, so it doesn't actually bound the
// number of Claude calls that route can trigger.
const dailyFlashcardCountSchema = new Schema({
    userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date:          { type: Date, required: true },
    count:         { type: Number, default: 0 },
    cardsAnswered: { type: Number, default: 0 }
});

// The unique index is what makes the reservation in
// app/api/flashcards/session/route.ts race-safe under concurrent requests.
dailyFlashcardCountSchema.index({ userId: 1, date: 1 }, { unique: true });

export default mongoose.models.DailyFlashcardCount || mongoose.model('DailyFlashcardCount', dailyFlashcardCountSchema);
