import mongoose, { Schema } from 'mongoose';

// The AI's solution, generated live while the user's own duel timer runs (see
// /api/duels/live-solve). /api/duels looks this up at submission time and
// reuses it instead of generating a second solution, so the code the user
// races against matches what was actually streaming during the duel.
const liveSolveSessionSchema = new Schema({
    userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    language:  { type: String, required: true },
    aiCode:    { type: String, required: true },
    aiTime:    { type: Number, required: true },
    // The pace the player picked when this session started (see
    // lib/aiPaceHandicap.ts) — /api/duels reads this back rather than
    // trusting whatever pace the submission request claims, since this is
    // what the AI's actual generation was paced against.
    pace:      { type: String, enum: ['slow', 'average', 'fast'], default: 'slow' },
    // Generated client-side the instant a duel's timer starts (see
    // startLiveSolve in app/duel/[id]/page.tsx) and echoed back on submission
    // — lets /api/duels look up the exact session this attempt produced
    // instead of just "whatever's newest for this problem+language", which
    // could otherwise return a stale session left over from a problem the
    // player had switched away from or retried.
    solveToken: { type: String, default: null },
    createdAt: { type: Date, default: Date.now, expires: 7200 } // auto-expire after 2 hours
});

liveSolveSessionSchema.index({ userId: 1, problemId: 1, language: 1, solveToken: 1 });

export default mongoose.models.LiveSolveSession || mongoose.model('LiveSolveSession', liveSolveSessionSchema);
