import mongoose, { Schema } from 'mongoose';

// The ground-truth defects Claude planted when generating the sample —
// never sent to the client until the session is submitted, so "locked
// until submit" is a real guarantee, not just a UI convention.
const findingSchema = new Schema({
    severity:  { type: String, enum: ['critical', 'warning', 'style'], required: true },
    lineStart: { type: Number, required: true },
    lineEnd:   { type: Number, required: true },
    text:      { type: String, required: true }
}, { _id: false });

// What the operator (the user) flagged. `matched` is computed at submit
// time — true if this flag's line overlaps at least one ground-truth finding.
const userFindingSchema = new Schema({
    line:     { type: Number, required: true },
    severity: { type: String, enum: ['critical', 'warning', 'style'], required: true },
    text:     { type: String, default: '' },
    matched:  { type: Boolean, default: false }
}, { _id: false });

const diagnosticsSessionSchema = new Schema({
    userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    problemId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', default: null },
    problemTitle:  { type: String, required: true },
    difficulty:    { type: String, default: 'medium' },
    language:      { type: String, required: true },
    code:          { type: String, required: true },
    findings:      [findingSchema],
    status:        { type: String, enum: ['active', 'submitted'], default: 'active' },
    userFindings:  [userFindingSchema],
    matchedCount:  { type: Number, default: 0 },
    falseFlagCount: { type: Number, default: 0 },
    createdAt:     { type: Date, default: Date.now },
    submittedAt:   { type: Date }
});

export default mongoose.models.DiagnosticsSession || mongoose.model('DiagnosticsSession', diagnosticsSessionSchema);
