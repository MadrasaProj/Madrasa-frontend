import type { DemoSource } from "@/components/tour/DemoPlayer";

const audioBase = `${import.meta.env.BASE_URL}tour/admin/audio`;

// Sarvam Shilpa narration cue boundaries in seconds, measured from generated audio.
export const teacherCheckinTourNarration = {
  "teacher-checkin/view-day": {
    ml: {
      url: `${audioBase}/teacher-checkin/view-day.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.640 },
        { start: 4.640, end: 8.400 },
      ],
    },
    eng: {
      url: `${audioBase}/teacher-checkin/view-day.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.560 },
        { start: 4.560, end: 8.960 },
      ],
    },
  },
  "teacher-checkin/change-date": {
    ml: {
      url: `${audioBase}/teacher-checkin/change-date.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.720 },
        { start: 4.720, end: 7.200 },
      ],
    },
    eng: {
      url: `${audioBase}/teacher-checkin/change-date.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.080 },
        { start: 4.080, end: 6.160 },
      ],
    },
  },
  "teacher-checkin/search-teacher": {
    ml: {
      url: `${audioBase}/teacher-checkin/search-teacher.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.520 },
        { start: 3.520, end: 5.600 },
      ],
    },
    eng: {
      url: `${audioBase}/teacher-checkin/search-teacher.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.760 },
        { start: 3.760, end: 5.760 },
      ],
    },
  },
  "teacher-checkin/view-history": {
    ml: {
      url: `${audioBase}/teacher-checkin/view-history.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.240 },
        { start: 4.240, end: 6.800 },
      ],
    },
    eng: {
      url: `${audioBase}/teacher-checkin/view-history.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.160 },
        { start: 4.160, end: 7.920 },
      ],
    },
  },
} satisfies Record<string, NonNullable<DemoSource["narration"]>>;
