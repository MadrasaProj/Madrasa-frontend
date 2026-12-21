import type { DemoSource } from "@/components/tour/DemoPlayer";

const audioBase = `${import.meta.env.BASE_URL}tour/admin/audio`;

// Sarvam Shilpa narration cue boundaries in seconds, measured from generated audio.
export const teachersTourNarration = {
  "teachers/view-list": {
    ml: {
      url: `${audioBase}/teachers/view-list.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.160 },
        { start: 4.160, end: 7.600 },
      ],
    },
    eng: {
      url: `${audioBase}/teachers/view-list.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.080 },
        { start: 4.080, end: 6.960 },
      ],
    },
  },
  "teachers/search": {
    ml: {
      url: `${audioBase}/teachers/search.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.560 },
      ],
    },
    eng: {
      url: `${audioBase}/teachers/search.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.840 },
      ],
    },
  },
  "teachers/view-profile": {
    ml: {
      url: `${audioBase}/teachers/view-profile.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.760 },
        { start: 3.760, end: 6.480 },
      ],
    },
    eng: {
      url: `${audioBase}/teachers/view-profile.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.400 },
        { start: 4.400, end: 8.000 },
      ],
    },
  },
  "teachers/add": {
    ml: {
      url: `${audioBase}/teachers/add.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.360 },
        { start: 3.360, end: 5.280 },
        { start: 7.280, end: 9.360 },
        { start: 11.360, end: 13.040 },
      ],
    },
    eng: {
      url: `${audioBase}/teachers/add.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.520 },
        { start: 3.520, end: 5.360 },
        { start: 7.360, end: 10.080 },
        { start: 12.080, end: 13.840 },
      ],
    },
  },
  "teachers/edit": {
    ml: {
      url: `${audioBase}/teachers/edit.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.120 },
        { start: 5.120, end: 6.080 },
        { start: 8.080, end: 9.680 },
      ],
    },
    eng: {
      url: `${audioBase}/teachers/edit.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.200 },
        { start: 5.200, end: 6.160 },
        { start: 8.160, end: 9.840 },
      ],
    },
  },
  "teachers/delete": {
    ml: {
      url: `${audioBase}/teachers/delete.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.960 },
        { start: 4.960, end: 7.600 },
      ],
    },
    eng: {
      url: `${audioBase}/teachers/delete.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.880 },
        { start: 4.880, end: 7.360 },
      ],
    },
  },
  "teachers/import": {
    ml: {
      url: `${audioBase}/teachers/import.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.320 },
        { start: 4.320, end: 7.920 },
        { start: 9.920, end: 13.200 },
        { start: 15.200, end: 18.080 },
      ],
    },
    eng: {
      url: `${audioBase}/teachers/import.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.400 },
        { start: 4.400, end: 7.600 },
        { start: 9.600, end: 12.240 },
        { start: 14.240, end: 17.280 },
      ],
    },
  },
} satisfies Record<string, NonNullable<DemoSource["narration"]>>;
