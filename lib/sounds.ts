// Short synthesized tones via the Web Audio API — no audio asset files to
// source, license, or ship. Every function is a no-op if AudioContext
// isn't available (SSR, older browsers) or construction throws (locked-down
// browser settings), since these are pure flourish and should never be
// able to break a submit or a results page load.
function getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctor) return null;
    try {
        return new Ctor();
    } catch {
        return null;
    }
}

function playTone(freqs: number[], durationMs: number, type: OscillatorType = 'sine', gain = 0.05) {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(gain, now);
    master.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
    master.connect(ctx.destination);

    freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        osc.connect(master);
        const start = now + i * 0.08;
        osc.start(start);
        osc.stop(start + durationMs / 1000);
    });

    // Contexts aren't reused across calls, so close it once the longest
    // oscillator has finished rather than leaking one AudioContext per play.
    setTimeout(() => { ctx.close().catch(() => {}); }, durationMs + freqs.length * 80 + 100);
}

export function playSubmitSound() {
    playTone([440, 660], 150, 'sine', 0.04);
}

export function playWinSound() {
    playTone([523.25, 659.25, 783.99], 400, 'triangle', 0.06);
}

export function playLossSound() {
    playTone([391.99, 329.63], 450, 'sine', 0.05);
}

export function playDrawSound() {
    playTone([440, 440], 250, 'sine', 0.04);
}
