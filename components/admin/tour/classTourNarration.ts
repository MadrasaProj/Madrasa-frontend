import type { AdminClassTourStep } from "@/lib/admin-class-tour";
import type { DemoSource } from "@/components/tour/DemoPlayer";

const audioBase = `${import.meta.env.BASE_URL}tour/admin/audio`;

// Sarvam Shilpa narration cue boundaries in seconds, measured from generated audio.
export const classTourNarration = {
  "classes/view-list": {
    ml: {
      url: `${audioBase}/classes/view-list.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.320 },
        { start: 4.320, end: 8.960 },
      ],
    },
    eng: {
      url: `${audioBase}/classes/view-list.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.000 },
        { start: 4.000, end: 7.680 },
      ],
    },
  },
  "classes/search": {
    ml: {
      url: `${audioBase}/classes/search.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.240 },
        { start: 4.240, end: 7.120 },
      ],
    },
    eng: {
      url: `${audioBase}/classes/search.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.480 },
        { start: 4.480, end: 6.720 },
      ],
    },
  },
  "classes/view-details": {
    ml: {
      url: `${audioBase}/classes/view-details.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.480 },
        { start: 4.480, end: 8.240 },
      ],
    },
    eng: {
      url: `${audioBase}/classes/view-details.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.480 },
        { start: 4.480, end: 7.520 },
      ],
    },
  },
  "classes/add": {
    ml: {
      url: `${audioBase}/classes/add.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.440 },
        { start: 3.440, end: 4.560 },
        { start: 6.560, end: 9.200 },
        { start: 11.200, end: 13.120 },
        { start: 15.120, end: 17.440 },
        { start: 19.440, end: 21.280 },
      ],
    },
    eng: {
      url: `${audioBase}/classes/add.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.520 },
        { start: 3.520, end: 4.720 },
        { start: 6.720, end: 9.040 },
        { start: 11.040, end: 12.240 },
        { start: 14.240, end: 16.320 },
        { start: 18.320, end: 20.400 },
      ],
    },
  },
  "classes/edit": {
    ml: {
      url: `${audioBase}/classes/edit.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.880 },
        { start: 4.880, end: 8.320 },
        { start: 10.320, end: 11.920 },
        { start: 13.920, end: 15.680 },
      ],
    },
    eng: {
      url: `${audioBase}/classes/edit.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.800 },
        { start: 4.800, end: 8.320 },
        { start: 10.320, end: 11.760 },
        { start: 13.760, end: 16.400 },
      ],
    },
  },
  "classes/deactivate": {
    ml: {
      url: `${audioBase}/classes/deactivate.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.200 },
        { start: 5.200, end: 8.240 },
        { start: 10.240, end: 14.240 },
      ],
    },
    eng: {
      url: `${audioBase}/classes/deactivate.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.520 },
        { start: 5.520, end: 8.400 },
        { start: 10.400, end: 13.680 },
      ],
    },
  },
} satisfies Record<AdminClassTourStep, NonNullable<DemoSource["narration"]>>;
