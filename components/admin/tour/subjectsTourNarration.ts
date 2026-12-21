import type { DemoSource } from "@/components/tour/DemoPlayer";

const audioBase = `${import.meta.env.BASE_URL}tour/admin/audio`;

// Sarvam Shilpa narration cue boundaries in seconds, measured from generated audio.
export const subjectsTourNarration = {
  "subjects/view-list": {
    ml: {
      url: `${audioBase}/subjects/view-list.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.000 },
        { start: 4.000, end: 6.400 },
      ],
    },
    eng: {
      url: `${audioBase}/subjects/view-list.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.760 },
        { start: 3.760, end: 6.080 },
      ],
    },
  },
  "subjects/filter": {
    ml: {
      url: `${audioBase}/subjects/filter.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.720 },
      ],
    },
    eng: {
      url: `${audioBase}/subjects/filter.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.080 },
      ],
    },
  },
  "subjects/search": {
    ml: {
      url: `${audioBase}/subjects/search.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.560 },
        { start: 4.560, end: 7.040 },
      ],
    },
    eng: {
      url: `${audioBase}/subjects/search.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.400 },
        { start: 4.400, end: 6.080 },
      ],
    },
  },
  "subjects/view-details": {
    ml: {
      url: `${audioBase}/subjects/view-details.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.440 },
        { start: 3.440, end: 6.800 },
      ],
    },
    eng: {
      url: `${audioBase}/subjects/view-details.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.640 },
        { start: 4.640, end: 7.440 },
      ],
    },
  },
  "subjects/add": {
    ml: {
      url: `${audioBase}/subjects/add.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.480 },
        { start: 4.480, end: 5.840 },
        { start: 7.840, end: 9.440 },
      ],
    },
    eng: {
      url: `${audioBase}/subjects/add.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.800 },
        { start: 4.800, end: 6.560 },
        { start: 8.560, end: 9.920 },
      ],
    },
  },
  "subjects/edit": {
    ml: {
      url: `${audioBase}/subjects/edit.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.040 },
        { start: 5.040, end: 6.640 },
        { start: 8.640, end: 10.080 },
      ],
    },
    eng: {
      url: `${audioBase}/subjects/edit.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.600 },
        { start: 5.600, end: 7.120 },
        { start: 9.120, end: 10.480 },
      ],
    },
  },
  "subjects/sync-teacher": {
    ml: {
      url: `${audioBase}/subjects/sync-teacher.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.520 },
        { start: 5.520, end: 8.960 },
        { start: 10.960, end: 13.120 },
      ],
    },
    eng: {
      url: `${audioBase}/subjects/sync-teacher.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.880 },
        { start: 4.880, end: 8.720 },
        { start: 10.720, end: 13.200 },
      ],
    },
  },
} satisfies Record<string, NonNullable<DemoSource["narration"]>>;
