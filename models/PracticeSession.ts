import mongoose, { Schema } from 'mongoose';

// Free-form Q&A with the tutor, separate from the graded 3-hint system —
// chatting here never affects hintScore. One thread per (user, problem),
// reused across visits so returning to an unsolved problem keeps context.
const chatMessageSchema = new Schema({
    role: { type: String, enum: ['user', 'tutor'], required: true },
    text: { type: String, required: true },
    at:   { type: Date, default: Date.now }
}, { _id: false });

const practiceSessionSchema = new Schema({
    userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    language:  { type: String, required: true },
    chatLog:   [chatMessageSchema],
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

practiceSessionSchema.index({ userId: 1, problemId: 1 });

export default mongoose.models.PracticeSession || mongoose.model('PracticeSession', practiceSessionSchema);
