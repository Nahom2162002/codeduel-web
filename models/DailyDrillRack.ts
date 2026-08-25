import mongoose, { Schema } from 'mongoose';

const drillResultSchema = new Schema({
    correctCount: { type: Number, required: true },
    totalCount:   { type: Number, required: true },
    elapsedSeconds: { type: Number, required: true },
    passed:       { type: Boolean, required: true }
}, { _id: false });

// One rack slot per drill type (see lib/drillTypes.ts), in fixed order.
// `content` holds the generated quiz payload INCLUDING ground truth answers —
// it's only ever sent to the client with the answer fields stripped (see
// app/api/drills/rack and start-slot), the same "locked until submit"
// principle as Diagnostics Bay. Generated lazily on start, not upfront, so a
// slot the user never reaches costs zero Claude calls.
const drillSlotSchema = new Schema({
    type:      { type: String, required: true },
    status:    { type: String, enum: ['locked', 'ready', 'done'], default: 'locked' },
    content:   { type: Schema.Types.Mixed, default: null },
    startedAt: { type: Date, default: null },
    // pausedAt is set when the user backs out of an in-progress drill (see
    // app/api/drills/pause) and cleared back to null the next time they
    // resume it (see app/api/drills/start) — at which point the gap gets
    // folded into pausedDurationMs so time spent away never counts toward
    // either the displayed elapsed time or the cap/scoring calculation.
    pausedAt:  { type: Date, default: null },
    pausedDurationMs: { type: Number, default: 0 },
    result:    { type: drillResultSchema, default: null }
}, { _id: false });

const dailyDrillRackSchema = new Schema({
    userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date:      { type: Date, required: true },
    slots:     [drillSlotSchema],
    createdAt: { type: Date, default: Date.now }
});

dailyDrillRackSchema.index({ userId: 1, date: 1 }, { unique: true });

export default mongoose.models.DailyDrillRack || mongoose.model('DailyDrillRack', dailyDrillRackSchema);
