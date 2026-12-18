// The kitchen bell: "ding-ding" on the kitchen iPad when a table's dishes are ready (S.4).
// The sound is made with browser's Web Audio API, so there is no mp3 file and no extra library.

// One AudioContext for the whole app. Browser only allow a few, and creating one is slow.
let context: AudioContext | null = null;

function getContext() {
    if(!context){
        // iPad Safari (17+): play when the silent switch is on. Older browser ignore this option, but it doesn't matter because they don't have a silent switch.
        const session = (navigator as Navigator & { audioSession?: { type: String }}).audioSession;
        if(session) session.type = "playback";

        context = new AudioContext();
    }
    return context;
}

// iPad Safari only allows sound after the user has tapped something.
// Call this inside the tap handler, before anything async (fetch, wait) happens.
export function unlockBell(){
    const ctx = getContext();
    if(ctx.state === "suspended") void ctx.resume();
}

// A real bell is not one clean tone: it has a few "overtones" at odd ratios that fade at
// different speeds. These ratios are close to a small metal service bell.
const BASE_FREQUENCY = 1100; // Hz, high enough to cut through kitchen noise
const OVERTONES = [
    { ratio: 1, volume: 0.6, fadeSeconds: 1.6}, // the main tone, rings longest
    { ratio: 2.76, volume: 0.25, fadeSeconds: 0.9},
    { ratio: 5.4, volume: 0.12, fadeSeconds: 0.5},
    { ratio: 8.93, volume: 0.06, fadeSeconds: 0.3}, // The metallic "ping" at the start
];

// One hit on the bell, starting at `startTime` (seconds on the AudioContext's clock)
function strike(ctx: AudioContext, startTime: number){
    for (const overtone of OVERTONES){
        const oscillator = ctx.createOscillator(); // Makes the tone
        const volume = ctx.createGain(); // Controls how loud it is over time

        oscillator.type = "sine";
        oscillator.frequency.value = BASE_FREQUENCY * overtone.ratio;

        // Very fast attack (5 ms) = the hit, thenan exponential fade = the ringing out.
        // Exponential ramps can't reach 0, so we fade to almost 0 instead.
        volume.gain.setValueAtTime(0, startTime);
        volume.gain.linearRampToValueAtTime(overtone.volume, startTime + 0.005);
        volume.gain.exponentialRampToValueAtTime(0.0001, startTime + overtone.fadeSeconds);

        oscillator.connect(volume).connect(ctx.destination);
        oscillator.start(startTime);
        oscillator.stop(startTime + overtone.fadeSeconds + 0.05); // frees the oscillator afterwards
    }
}

// Two quick hits, like a hand on a counter bell
export function playBell(){
    const ctx = getContext();
    if(ctx.state === "suspended") void ctx.resume(); // no-op if unlockedBell() already ran

    const now = ctx.currentTime;
    strike(ctx, now);
    strike(ctx, now + 0.3);
}