import type { AdminStudentTourStep } from "@/lib/admin-student-tour";
import type { DemoSource } from "@/components/tour/DemoPlayer";

const audioBase = `${import.meta.env.BASE_URL}tour/admin/audio`;

// Cue boundaries are derived from ElevenLabs word alignment. Times are in seconds.
export const studentTourNarration = {
  "students/view-list": {
    ml: {
      url: `${audioBase}/students/view-list.ml.mp3`,
      cues: [
        { start: 0, end: 2.66 },
        { start: 2.66, end: 6.64 },
      ],
    },
    eng: {
      url: `${audioBase}/students/view-list.eng.mp3`,
      cues: [
        { start: 0, end: 2.12 },
        { start: 2.12, end: 5.52 },
      ],
    },
  },
  "students/search": {
    ml: {
      url: `${audioBase}/students/search.ml.mp3`,
      cues: [
        { start: 0, end: 3.24 },
        { start: 3.24, end: 6.24 },
      ],
    },
    eng: {
      url: `${audioBase}/students/search.eng.mp3`,
      cues: [
        { start: 0, end: 3.16 },
        { start: 3.16, end: 5.36 },
      ],
    },
  },
  "students/view-profile": {
    ml: {
      url: `${audioBase}/students/view-profile.ml.mp3`,
      cues: [
        { start: 0, end: 3.16 },
        { start: 3.16, end: 6.64 },
      ],
    },
    eng: {
      url: `${audioBase}/students/view-profile.eng.mp3`,
      cues: [
        { start: 0, end: 2.9 },
        { start: 2.9, end: 6.48 },
      ],
    },
  },
  "students/add": {
    ml: {
      url: `${audioBase}/students/add.ml.mp3`,
      cues: [
        { start: 0, end: 1.8 },
        { start: 1.8, end: 4.84 },
        { start: 4.84, end: 7.08 },
        { start: 7.08, end: 10.5 },
        { start: 10.5, end: 14.44 },
        { start: 14.44, end: 17.7 },
        { start: 17.7, end: 19.76 },
      ],
    },
    eng: {
      url: `${audioBase}/students/add.eng.mp3`,
      cues: [
        { start: 0, end: 1.94 },
        { start: 1.94, end: 4.72 },
        { start: 4.72, end: 6.84 },
        { start: 6.84, end: 10.04 },
        { start: 10.04, end: 13.88 },
        { start: 13.88, end: 16.84 },
        { start: 16.84, end: 19.04 },
      ],
    },
  },
  "students/edit": {
    ml: {
      url: `${audioBase}/students/edit.ml.mp3`,
      cues: [
        { start: 0, end: 2.68 },
        { start: 2.68, end: 4.84 },
        { start: 4.84, end: 8.88 },
        { start: 8.88, end: 11.28 },
        { start: 11.28, end: 14.12 },
        { start: 14.12, end: 17.72 },
        { start: 17.72, end: 20.48 },
      ],
    },
    eng: {
      url: `${audioBase}/students/edit.eng.mp3`,
      cues: [
        { start: 0, end: 2.84 },
        { start: 2.84, end: 5.54 },
        { start: 5.54, end: 9.72 },
        { start: 9.72, end: 11.72 },
        { start: 11.72, end: 15.24 },
        { start: 15.24, end: 18.68 },
        { start: 18.68, end: 21.76 },
      ],
    },
  },
  "students/import": {
    ml: {
      url: `${audioBase}/students/import.ml.mp3`,
      cues: [
        { start: 0, end: 2.6 },
        { start: 2.6, end: 6.76 },
        { start: 6.76, end: 9.84 },
        { start: 9.84, end: 12.76 },
        { start: 12.76, end: 15.44 },
      ],
    },
    eng: {
      url: `${audioBase}/students/import.eng.mp3`,
      cues: [
        { start: 0, end: 2.68 },
        { start: 2.68, end: 5.96 },
        { start: 5.96, end: 8.44 },
        { start: 8.44, end: 11.56 },
        { start: 11.56, end: 13.76 },
      ],
    },
  },
  "students/export": {
    ml: {
      url: `${audioBase}/students/export.ml.mp3`,
      cues: [
        { start: 0, end: 2.74 },
        { start: 2.74, end: 5.8 },
        { start: 5.8, end: 11.08 },
        { start: 11.08, end: 14.76 },
        { start: 14.76, end: 17.28 },
      ],
    },
    eng: {
      url: `${audioBase}/students/export.eng.mp3`,
      cues: [
        { start: 0, end: 2.74 },
        { start: 2.74, end: 5.04 },
        { start: 5.04, end: 9.52 },
        { start: 9.52, end: 12.78 },
        { start: 12.78, end: 14.88 },
      ],
    },
  },
} satisfies Record<AdminStudentTourStep, NonNullable<DemoSource["narration"]>>;
