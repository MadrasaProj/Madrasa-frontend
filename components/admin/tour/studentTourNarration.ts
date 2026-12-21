import type { AdminStudentTourStep } from "@/lib/admin-student-tour";
import type { DemoSource } from "@/components/tour/DemoPlayer";

const audioBase = `${import.meta.env.BASE_URL}tour/admin/audio`;

// Sarvam Shilpa narration cue boundaries in seconds, measured from generated audio.
export const studentTourNarration = {
  "students/view-list": {
    ml: {
      url: `${audioBase}/students/view-list.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.480 },
        { start: 4.480, end: 7.920 },
      ],
    },
    eng: {
      url: `${audioBase}/students/view-list.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.920 },
        { start: 3.920, end: 7.200 },
      ],
    },
  },
  "students/search": {
    ml: {
      url: `${audioBase}/students/search.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.960 },
        { start: 4.960, end: 7.680 },
      ],
    },
    eng: {
      url: `${audioBase}/students/search.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.040 },
        { start: 5.040, end: 7.120 },
      ],
    },
  },
  "students/view-profile": {
    ml: {
      url: `${audioBase}/students/view-profile.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.720 },
        { start: 4.720, end: 8.240 },
      ],
    },
    eng: {
      url: `${audioBase}/students/view-profile.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.640 },
        { start: 4.640, end: 8.240 },
      ],
    },
  },
  "students/add": {
    ml: {
      url: `${audioBase}/students/add.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.680 },
        { start: 3.680, end: 6.240 },
        { start: 8.240, end: 10.400 },
        { start: 12.400, end: 15.440 },
        { start: 17.440, end: 21.120 },
        { start: 23.120, end: 26.320 },
        { start: 28.320, end: 30.160 },
      ],
    },
    eng: {
      url: `${audioBase}/students/add.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.360 },
        { start: 3.360, end: 6.000 },
        { start: 8.000, end: 9.840 },
        { start: 11.840, end: 15.040 },
        { start: 17.040, end: 20.480 },
        { start: 22.480, end: 25.440 },
        { start: 27.440, end: 29.600 },
      ],
    },
  },
  "students/edit": {
    ml: {
      url: `${audioBase}/students/edit.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.320 },
        { start: 4.320, end: 6.240 },
        { start: 8.240, end: 11.600 },
        { start: 13.600, end: 15.600 },
        { start: 17.600, end: 20.000 },
        { start: 22.000, end: 25.040 },
        { start: 27.040, end: 29.360 },
      ],
    },
    eng: {
      url: `${audioBase}/students/edit.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.720 },
        { start: 4.720, end: 7.040 },
        { start: 9.040, end: 13.120 },
        { start: 15.120, end: 16.880 },
        { start: 18.880, end: 22.080 },
        { start: 24.080, end: 27.360 },
        { start: 29.360, end: 32.640 },
      ],
    },
  },
  "students/import": {
    ml: {
      url: `${audioBase}/students/import.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.480 },
        { start: 4.480, end: 8.000 },
        { start: 10.000, end: 12.320 },
        { start: 14.320, end: 17.040 },
        { start: 19.040, end: 21.680 },
      ],
    },
    eng: {
      url: `${audioBase}/students/import.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.320 },
        { start: 4.320, end: 7.680 },
        { start: 9.680, end: 11.920 },
        { start: 13.920, end: 16.800 },
        { start: 18.800, end: 20.800 },
      ],
    },
  },
  "students/export": {
    ml: {
      url: `${audioBase}/students/export.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.640 },
        { start: 4.640, end: 7.440 },
        { start: 9.440, end: 14.000 },
        { start: 16.000, end: 19.360 },
        { start: 21.360, end: 23.840 },
      ],
    },
    eng: {
      url: `${audioBase}/students/export.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.400 },
        { start: 4.400, end: 6.720 },
        { start: 8.720, end: 12.880 },
        { start: 14.880, end: 17.920 },
        { start: 19.920, end: 22.080 },
      ],
    },
  },
} satisfies Record<AdminStudentTourStep, NonNullable<DemoSource["narration"]>>;
