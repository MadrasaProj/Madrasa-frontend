import type { DemoSource } from "@/components/tour/DemoPlayer";

const audioBase = `${import.meta.env.BASE_URL}tour/admin/audio`;

// Sarvam Shilpa narration cue boundaries in seconds, measured from generated audio.
export const attendanceTourNarration = {
  "attendance/overview": {
    ml: {
      url: `${audioBase}/attendance/overview.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.840 },
        { start: 3.840, end: 6.880 },
      ],
    },
    eng: {
      url: `${audioBase}/attendance/overview.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.080 },
        { start: 4.080, end: 6.720 },
      ],
    },
  },
  "attendance/select-class": {
    ml: {
      url: `${audioBase}/attendance/select-class.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.400 },
        { start: 4.400, end: 6.560 },
      ],
    },
    eng: {
      url: `${audioBase}/attendance/select-class.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.720 },
        { start: 4.720, end: 7.120 },
      ],
    },
  },
  "attendance/daily": {
    ml: {
      url: `${audioBase}/attendance/daily.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.120 },
        { start: 5.120, end: 8.160 },
      ],
    },
    eng: {
      url: `${audioBase}/attendance/daily.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.640 },
        { start: 4.640, end: 7.440 },
      ],
    },
  },
  "attendance/mark": {
    ml: {
      url: `${audioBase}/attendance/mark.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.560 },
        { start: 4.560, end: 7.680 },
        { start: 9.680, end: 12.080 },
      ],
    },
    eng: {
      url: `${audioBase}/attendance/mark.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.040 },
        { start: 5.040, end: 7.360 },
        { start: 9.360, end: 11.920 },
      ],
    },
  },
  "attendance/export": {
    ml: {
      url: `${audioBase}/attendance/export.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.520 },
        { start: 3.520, end: 5.200 },
        { start: 7.200, end: 11.520 },
        { start: 13.520, end: 16.240 },
      ],
    },
    eng: {
      url: `${audioBase}/attendance/export.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.920 },
        { start: 3.920, end: 5.680 },
        { start: 7.680, end: 11.360 },
        { start: 13.360, end: 15.280 },
      ],
    },
  },
  "attendance/import": {
    ml: {
      url: `${audioBase}/attendance/import.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.360 },
        { start: 5.360, end: 8.480 },
        { start: 10.480, end: 12.800 },
        { start: 14.800, end: 18.000 },
        { start: 20.000, end: 22.240 },
      ],
    },
    eng: {
      url: `${audioBase}/attendance/import.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.600 },
        { start: 5.600, end: 7.840 },
        { start: 9.840, end: 12.560 },
        { start: 14.560, end: 17.360 },
        { start: 19.360, end: 21.360 },
      ],
    },
  },
} satisfies Record<string, NonNullable<DemoSource["narration"]>>;
