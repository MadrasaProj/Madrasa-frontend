import type { DemoSource } from "@/components/tour/DemoPlayer";

const audioBase = `${import.meta.env.BASE_URL}tour/admin/audio`;

// Sarvam Bulbul V4 Flash, manan_hi_conversational. Cue times are in seconds.
export const adminTourNarration: Record<string, NonNullable<DemoSource["narration"]>> = {
  "academic-year/create": {
    ml: {
      url: `${audioBase}/academic-year/create.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.560 },
        { start: 4.560, end: 9.040 },
        { start: 11.040, end: 13.440 },
      ],
    },
    eng: {
      url: `${audioBase}/academic-year/create.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.840 },
        { start: 3.840, end: 7.520 },
        { start: 9.520, end: 12.480 },
      ],
    },
  },
  "academic-year/current": {
    ml: {
      url: `${audioBase}/academic-year/current.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.000 },
        { start: 4.000, end: 5.920 },
        { start: 7.920, end: 11.280 },
      ],
    },
    eng: {
      url: `${audioBase}/academic-year/current.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.840 },
        { start: 3.840, end: 5.440 },
        { start: 7.440, end: 10.320 },
      ],
    },
  },
  "academic-year/delete": {
    ml: {
      url: `${audioBase}/academic-year/delete.ml.mp3`,
      cues: [
        { start: 0.000, end: 4.000 },
        { start: 6.000, end: 7.920 },
        { start: 9.920, end: 14.560 },
      ],
    },
    eng: {
      url: `${audioBase}/academic-year/delete.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.120 },
        { start: 5.120, end: 6.400 },
        { start: 8.400, end: 11.920 },
      ],
    },
  },
  "academic-year/edit": {
    ml: {
      url: `${audioBase}/academic-year/edit.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.680 },
        { start: 3.680, end: 6.880 },
        { start: 8.880, end: 10.720 },
      ],
    },
    eng: {
      url: `${audioBase}/academic-year/edit.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.080 },
        { start: 4.080, end: 7.040 },
        { start: 9.040, end: 10.720 },
      ],
    },
  },
  "academic-year/search": {
    ml: {
      url: `${audioBase}/academic-year/search.ml.mp3`,
      cues: [
        { start: 0.000, end: 4.240 },
        { start: 6.240, end: 9.440 },
      ],
    },
    eng: {
      url: `${audioBase}/academic-year/search.eng.mp3`,
      cues: [
        { start: 0.000, end: 4.000 },
        { start: 6.000, end: 8.240 },
      ],
    },
  },
  "attendance/daily": {
    ml: {
      url: `${audioBase}/attendance/daily.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.600 },
        { start: 5.600, end: 8.560 },
      ],
    },
    eng: {
      url: `${audioBase}/attendance/daily.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.120 },
        { start: 5.120, end: 7.680 },
      ],
    },
  },
  "attendance/export": {
    ml: {
      url: `${audioBase}/attendance/export.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.760 },
        { start: 3.760, end: 5.600 },
        { start: 7.600, end: 12.240 },
        { start: 14.240, end: 17.040 },
      ],
    },
    eng: {
      url: `${audioBase}/attendance/export.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.920 },
        { start: 3.920, end: 5.360 },
        { start: 7.360, end: 11.120 },
        { start: 13.120, end: 14.960 },
      ],
    },
  },
  "attendance/import": {
    ml: {
      url: `${audioBase}/attendance/import.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.600 },
        { start: 5.600, end: 9.120 },
        { start: 11.120, end: 13.600 },
        { start: 15.600, end: 18.720 },
        { start: 20.720, end: 23.120 },
      ],
    },
    eng: {
      url: `${audioBase}/attendance/import.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.600 },
        { start: 5.600, end: 7.920 },
        { start: 9.920, end: 12.800 },
        { start: 14.800, end: 17.840 },
        { start: 19.840, end: 21.680 },
      ],
    },
  },
  "attendance/mark": {
    ml: {
      url: `${audioBase}/attendance/mark.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.960 },
        { start: 4.960, end: 8.400 },
        { start: 10.400, end: 13.200 },
      ],
    },
    eng: {
      url: `${audioBase}/attendance/mark.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.120 },
        { start: 5.120, end: 8.160 },
        { start: 10.160, end: 13.040 },
      ],
    },
  },
  "attendance/overview": {
    ml: {
      url: `${audioBase}/attendance/overview.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.080 },
        { start: 4.080, end: 7.520 },
      ],
    },
    eng: {
      url: `${audioBase}/attendance/overview.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.920 },
        { start: 3.920, end: 7.040 },
      ],
    },
  },
  "attendance/select-class": {
    ml: {
      url: `${audioBase}/attendance/select-class.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.800 },
        { start: 4.800, end: 7.200 },
      ],
    },
    eng: {
      url: `${audioBase}/attendance/select-class.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.480 },
        { start: 4.480, end: 6.960 },
      ],
    },
  },
  "best-performance/dates": {
    ml: {
      url: `${audioBase}/best-performance/dates.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.760 },
        { start: 5.760, end: 9.520 },
        { start: 11.520, end: 15.280 },
        { start: 17.280, end: 22.160 },
        { start: 24.160, end: 27.920 },
        { start: 29.920, end: 32.240 },
        { start: 34.240, end: 36.000 },
        { start: 38.000, end: 40.000 },
        { start: 42.000, end: 44.720 },
        { start: 46.720, end: 50.160 },
      ],
    },
    eng: {
      url: `${audioBase}/best-performance/dates.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.120 },
        { start: 5.120, end: 7.440 },
        { start: 9.440, end: 12.560 },
        { start: 14.560, end: 17.520 },
        { start: 19.520, end: 21.440 },
        { start: 23.440, end: 25.120 },
        { start: 27.120, end: 28.640 },
        { start: 30.640, end: 32.080 },
        { start: 34.080, end: 35.600 },
        { start: 37.600, end: 40.560 },
      ],
    },
  },
  "best-performance/downloads": {
    ml: {
      url: `${audioBase}/best-performance/downloads.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.200 },
        { start: 5.200, end: 6.880 },
        { start: 8.880, end: 12.720 },
        { start: 14.720, end: 18.480 },
        { start: 20.480, end: 22.720 },
        { start: 24.720, end: 27.840 },
        { start: 29.840, end: 32.320 },
        { start: 34.320, end: 36.160 },
        { start: 38.160, end: 41.760 },
        { start: 43.760, end: 46.240 },
        { start: 48.240, end: 50.160 },
        { start: 52.160, end: 54.960 },
        { start: 56.960, end: 61.040 },
        { start: 63.040, end: 65.040 },
        { start: 67.040, end: 68.720 },
      ],
    },
    eng: {
      url: `${audioBase}/best-performance/downloads.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.120 },
        { start: 5.120, end: 6.800 },
        { start: 8.800, end: 12.320 },
        { start: 14.320, end: 16.800 },
        { start: 18.800, end: 20.960 },
        { start: 22.960, end: 25.680 },
        { start: 27.680, end: 30.160 },
        { start: 32.160, end: 33.760 },
        { start: 35.760, end: 39.520 },
        { start: 41.520, end: 43.920 },
        { start: 45.920, end: 47.520 },
        { start: 49.520, end: 51.600 },
        { start: 53.600, end: 56.160 },
        { start: 58.160, end: 60.800 },
        { start: 62.800, end: 64.400 },
      ],
    },
  },
  "best-performance/filters": {
    ml: {
      url: `${audioBase}/best-performance/filters.ml.mp3`,
      cues: [
        { start: 0.000, end: 4.320 },
        { start: 6.320, end: 9.760 },
        { start: 11.760, end: 15.120 },
        { start: 17.120, end: 20.720 },
        { start: 22.720, end: 25.120 },
        { start: 27.120, end: 31.360 },
        { start: 33.360, end: 35.680 },
        { start: 37.680, end: 39.600 },
        { start: 41.600, end: 45.840 },
        { start: 47.840, end: 50.320 },
        { start: 52.320, end: 54.960 },
        { start: 56.960, end: 61.280 },
      ],
    },
    eng: {
      url: `${audioBase}/best-performance/filters.eng.mp3`,
      cues: [
        { start: 0.000, end: 4.240 },
        { start: 6.240, end: 9.040 },
        { start: 11.040, end: 14.720 },
        { start: 16.720, end: 19.200 },
        { start: 21.200, end: 22.640 },
        { start: 24.640, end: 27.920 },
        { start: 29.920, end: 31.360 },
        { start: 33.360, end: 35.040 },
        { start: 37.040, end: 40.480 },
        { start: 42.480, end: 44.560 },
        { start: 46.560, end: 48.560 },
        { start: 50.560, end: 53.760 },
      ],
    },
  },
  "best-performance/student-details": {
    ml: {
      url: `${audioBase}/best-performance/student-details.ml.mp3`,
      cues: [
        { start: 0.000, end: 4.480 },
        { start: 6.480, end: 11.120 },
        { start: 13.120, end: 14.720 },
        { start: 16.720, end: 19.680 },
        { start: 21.680, end: 23.440 },
        { start: 25.440, end: 26.960 },
        { start: 28.960, end: 31.920 },
        { start: 33.920, end: 39.920 },
        { start: 41.920, end: 43.520 },
        { start: 45.520, end: 49.840 },
        { start: 51.840, end: 53.840 },
      ],
    },
    eng: {
      url: `${audioBase}/best-performance/student-details.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.360 },
        { start: 5.360, end: 9.360 },
        { start: 11.360, end: 13.600 },
        { start: 15.600, end: 18.960 },
        { start: 20.960, end: 22.880 },
        { start: 24.880, end: 26.000 },
        { start: 28.000, end: 31.360 },
        { start: 33.360, end: 38.480 },
        { start: 40.480, end: 42.240 },
        { start: 44.240, end: 47.920 },
        { start: 49.920, end: 51.920 },
      ],
    },
  },
  "class-tests/create": {
    ml: {
      url: `${audioBase}/class-tests/create.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.760 },
        { start: 3.760, end: 5.600 },
        { start: 7.600, end: 8.880 },
        { start: 10.880, end: 14.480 },
        { start: 16.480, end: 17.680 },
      ],
    },
    eng: {
      url: `${audioBase}/class-tests/create.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.440 },
        { start: 3.440, end: 4.880 },
        { start: 6.880, end: 8.000 },
        { start: 10.000, end: 12.480 },
        { start: 14.480, end: 15.680 },
      ],
    },
  },
  "class-tests/details": {
    ml: {
      url: `${audioBase}/class-tests/details.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.520 },
        { start: 3.520, end: 6.240 },
      ],
    },
    eng: {
      url: `${audioBase}/class-tests/details.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.280 },
        { start: 3.280, end: 6.480 },
      ],
    },
  },
  "class-tests/mark-entry": {
    ml: {
      url: `${audioBase}/class-tests/mark-entry.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.360 },
        { start: 3.360, end: 5.120 },
        { start: 7.120, end: 9.200 },
        { start: 11.200, end: 16.080 },
      ],
    },
    eng: {
      url: `${audioBase}/class-tests/mark-entry.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.360 },
        { start: 3.360, end: 4.880 },
        { start: 6.880, end: 8.640 },
        { start: 10.640, end: 13.280 },
      ],
    },
  },
  "class-tests/result-sheet": {
    ml: {
      url: `${audioBase}/class-tests/result-sheet.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.600 },
        { start: 3.600, end: 5.520 },
        { start: 7.520, end: 8.560 },
        { start: 10.560, end: 16.160 },
      ],
    },
    eng: {
      url: `${audioBase}/class-tests/result-sheet.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.520 },
        { start: 3.520, end: 5.120 },
        { start: 7.120, end: 8.080 },
        { start: 10.080, end: 15.920 },
      ],
    },
  },
  "class-tests/search": {
    ml: {
      url: `${audioBase}/class-tests/search.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.320 },
        { start: 4.320, end: 6.160 },
        { start: 8.160, end: 12.320 },
        { start: 14.320, end: 16.800 },
      ],
    },
    eng: {
      url: `${audioBase}/class-tests/search.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.240 },
        { start: 4.240, end: 5.840 },
        { start: 7.840, end: 11.840 },
        { start: 13.840, end: 16.480 },
      ],
    },
  },
  "classes/add": {
    ml: {
      url: `${audioBase}/classes/add.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.360 },
        { start: 3.360, end: 4.560 },
        { start: 6.560, end: 9.600 },
        { start: 11.600, end: 13.680 },
        { start: 15.680, end: 17.920 },
        { start: 19.920, end: 21.680 },
      ],
    },
    eng: {
      url: `${audioBase}/classes/add.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.440 },
        { start: 3.440, end: 4.800 },
        { start: 6.800, end: 9.200 },
        { start: 11.200, end: 12.960 },
        { start: 14.960, end: 16.880 },
        { start: 18.880, end: 21.200 },
      ],
    },
  },
  "classes/deactivate": {
    ml: {
      url: `${audioBase}/classes/deactivate.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.600 },
        { start: 5.600, end: 8.720 },
        { start: 10.720, end: 15.120 },
      ],
    },
    eng: {
      url: `${audioBase}/classes/deactivate.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.280 },
        { start: 5.280, end: 8.240 },
        { start: 10.240, end: 14.000 },
      ],
    },
  },
  "classes/edit": {
    ml: {
      url: `${audioBase}/classes/edit.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.040 },
        { start: 5.040, end: 8.720 },
        { start: 10.720, end: 12.400 },
        { start: 14.400, end: 16.480 },
      ],
    },
    eng: {
      url: `${audioBase}/classes/edit.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.120 },
        { start: 5.120, end: 9.200 },
        { start: 11.200, end: 13.200 },
        { start: 15.200, end: 17.680 },
      ],
    },
  },
  "classes/search": {
    ml: {
      url: `${audioBase}/classes/search.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.400 },
        { start: 4.400, end: 7.600 },
      ],
    },
    eng: {
      url: `${audioBase}/classes/search.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.400 },
        { start: 4.400, end: 6.800 },
      ],
    },
  },
  "classes/view-details": {
    ml: {
      url: `${audioBase}/classes/view-details.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.200 },
        { start: 5.200, end: 9.120 },
      ],
    },
    eng: {
      url: `${audioBase}/classes/view-details.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.720 },
        { start: 4.720, end: 8.080 },
      ],
    },
  },
  "classes/view-list": {
    ml: {
      url: `${audioBase}/classes/view-list.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.400 },
        { start: 4.400, end: 9.520 },
      ],
    },
    eng: {
      url: `${audioBase}/classes/view-list.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.840 },
        { start: 3.840, end: 7.600 },
      ],
    },
  },
  "config/account": {
    ml: {
      url: `${audioBase}/config/account.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.680 },
        { start: 5.680, end: 8.720 },
        { start: 10.720, end: 14.080 },
        { start: 16.080, end: 18.160 },
        { start: 20.160, end: 23.760 },
      ],
    },
    eng: {
      url: `${audioBase}/config/account.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.200 },
        { start: 5.200, end: 8.640 },
        { start: 10.640, end: 13.280 },
        { start: 15.280, end: 17.760 },
        { start: 19.760, end: 22.480 },
      ],
    },
  },
  "config/attendance": {
    ml: {
      url: `${audioBase}/config/attendance.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.200 },
        { start: 5.200, end: 10.400 },
        { start: 12.400, end: 17.360 },
        { start: 19.360, end: 23.200 },
      ],
    },
    eng: {
      url: `${audioBase}/config/attendance.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.960 },
        { start: 4.960, end: 8.960 },
        { start: 10.960, end: 15.920 },
        { start: 17.920, end: 21.520 },
      ],
    },
  },
  "config/committee": {
    ml: {
      url: `${audioBase}/config/committee.ml.mp3`,
      cues: [
        { start: 0.000, end: 6.160 },
        { start: 8.160, end: 13.520 },
        { start: 15.520, end: 20.480 },
        { start: 22.480, end: 25.680 },
      ],
    },
    eng: {
      url: `${audioBase}/config/committee.eng.mp3`,
      cues: [
        { start: 0.000, end: 4.720 },
        { start: 6.720, end: 10.480 },
        { start: 12.480, end: 15.920 },
        { start: 17.920, end: 21.680 },
      ],
    },
  },
  "config/general": {
    ml: {
      url: `${audioBase}/config/general.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.800 },
        { start: 4.800, end: 9.040 },
        { start: 11.040, end: 14.240 },
        { start: 16.240, end: 19.200 },
      ],
    },
    eng: {
      url: `${audioBase}/config/general.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.280 },
        { start: 5.280, end: 9.280 },
        { start: 11.280, end: 14.480 },
        { start: 16.480, end: 19.200 },
      ],
    },
  },
  "config/management": {
    ml: {
      url: `${audioBase}/config/management.ml.mp3`,
      cues: [
        { start: 0.000, end: 4.320 },
        { start: 6.320, end: 8.960 },
        { start: 10.960, end: 12.400 },
      ],
    },
    eng: {
      url: `${audioBase}/config/management.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.360 },
        { start: 5.360, end: 7.200 },
        { start: 9.200, end: 11.040 },
      ],
    },
  },
  "config/message": {
    ml: {
      url: `${audioBase}/config/message.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.400 },
        { start: 4.400, end: 9.200 },
        { start: 11.200, end: 15.120 },
      ],
    },
    eng: {
      url: `${audioBase}/config/message.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.240 },
        { start: 4.240, end: 8.080 },
        { start: 10.080, end: 12.720 },
      ],
    },
  },
  "config/parents": {
    ml: {
      url: `${audioBase}/config/parents.ml.mp3`,
      cues: [
        { start: 0.000, end: 6.240 },
        { start: 8.240, end: 13.360 },
        { start: 15.360, end: 19.520 },
      ],
    },
    eng: {
      url: `${audioBase}/config/parents.eng.mp3`,
      cues: [
        { start: 0.000, end: 5.120 },
        { start: 7.120, end: 11.680 },
        { start: 13.680, end: 17.280 },
      ],
    },
  },
  "config/schedule": {
    ml: {
      url: `${audioBase}/config/schedule.ml.mp3`,
      cues: [
        { start: 0.000, end: 4.400 },
        { start: 6.400, end: 11.040 },
        { start: 13.040, end: 16.880 },
      ],
    },
    eng: {
      url: `${audioBase}/config/schedule.eng.mp3`,
      cues: [
        { start: 0.000, end: 4.640 },
        { start: 6.640, end: 10.640 },
        { start: 12.640, end: 16.240 },
      ],
    },
  },
  "config/settings": {
    ml: {
      url: `${audioBase}/config/settings.ml.mp3`,
      cues: [
        { start: 0.000, end: 4.400 },
        { start: 6.400, end: 9.280 },
        { start: 11.280, end: 14.720 },
      ],
    },
    eng: {
      url: `${audioBase}/config/settings.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.280 },
        { start: 5.280, end: 8.160 },
        { start: 10.160, end: 13.120 },
      ],
    },
  },
  "config/test": {
    ml: {
      url: `${audioBase}/config/test.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.960 },
        { start: 4.960, end: 10.640 },
        { start: 12.640, end: 17.280 },
      ],
    },
    eng: {
      url: `${audioBase}/config/test.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.720 },
        { start: 4.720, end: 8.800 },
        { start: 10.800, end: 15.520 },
      ],
    },
  },
  "exams/create": {
    ml: {
      url: `${audioBase}/exams/create.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.520 },
        { start: 3.520, end: 5.200 },
        { start: 7.200, end: 11.360 },
        { start: 13.360, end: 17.760 },
        { start: 19.760, end: 23.200 },
      ],
    },
    eng: {
      url: `${audioBase}/exams/create.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.440 },
        { start: 3.440, end: 5.040 },
        { start: 7.040, end: 10.320 },
        { start: 12.320, end: 15.760 },
        { start: 17.760, end: 20.640 },
      ],
    },
  },
  "exams/final-status": {
    ml: {
      url: `${audioBase}/exams/final-status.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.440 },
        { start: 3.440, end: 4.640 },
        { start: 6.640, end: 8.400 },
        { start: 10.400, end: 12.720 },
        { start: 14.720, end: 19.280 },
        { start: 21.280, end: 24.000 },
        { start: 26.000, end: 28.480 },
        { start: 30.480, end: 33.120 },
        { start: 35.120, end: 36.320 },
        { start: 38.320, end: 40.800 },
      ],
    },
    eng: {
      url: `${audioBase}/exams/final-status.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.360 },
        { start: 3.360, end: 4.640 },
        { start: 6.640, end: 8.160 },
        { start: 10.160, end: 11.760 },
        { start: 13.760, end: 18.800 },
        { start: 20.800, end: 23.120 },
        { start: 25.120, end: 27.200 },
        { start: 29.200, end: 31.440 },
        { start: 33.440, end: 34.560 },
        { start: 36.560, end: 39.280 },
      ],
    },
  },
  "exams/mark-cards": {
    ml: {
      url: `${audioBase}/exams/mark-cards.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.440 },
        { start: 3.440, end: 4.720 },
        { start: 6.720, end: 8.560 },
        { start: 10.560, end: 12.480 },
        { start: 14.480, end: 17.120 },
        { start: 19.120, end: 21.440 },
        { start: 23.440, end: 26.400 },
      ],
    },
    eng: {
      url: `${audioBase}/exams/mark-cards.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.360 },
        { start: 3.360, end: 4.560 },
        { start: 6.560, end: 8.320 },
        { start: 10.320, end: 11.920 },
        { start: 13.920, end: 16.320 },
        { start: 18.320, end: 20.720 },
        { start: 22.720, end: 25.520 },
      ],
    },
  },
  "exams/mark-entry": {
    ml: {
      url: `${audioBase}/exams/mark-entry.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.360 },
        { start: 5.360, end: 7.200 },
        { start: 9.200, end: 10.800 },
      ],
    },
    eng: {
      url: `${audioBase}/exams/mark-entry.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.800 },
        { start: 4.800, end: 6.560 },
        { start: 8.560, end: 9.760 },
      ],
    },
  },
  "exams/rank-posters": {
    ml: {
      url: `${audioBase}/exams/rank-posters.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.440 },
        { start: 3.440, end: 4.720 },
        { start: 6.720, end: 8.560 },
        { start: 10.560, end: 12.400 },
        { start: 14.400, end: 16.880 },
        { start: 18.880, end: 21.760 },
        { start: 23.760, end: 26.640 },
      ],
    },
    eng: {
      url: `${audioBase}/exams/rank-posters.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.040 },
        { start: 3.040, end: 4.080 },
        { start: 6.080, end: 8.000 },
        { start: 10.000, end: 11.600 },
        { start: 13.600, end: 15.840 },
        { start: 17.840, end: 21.600 },
        { start: 23.600, end: 25.920 },
      ],
    },
  },
  "exams/result-announcement": {
    ml: {
      url: `${audioBase}/exams/result-announcement.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.440 },
        { start: 3.440, end: 4.560 },
        { start: 6.560, end: 8.240 },
        { start: 10.240, end: 12.640 },
        { start: 14.640, end: 19.040 },
        { start: 21.040, end: 23.600 },
      ],
    },
    eng: {
      url: `${audioBase}/exams/result-announcement.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.360 },
        { start: 3.360, end: 4.400 },
        { start: 6.400, end: 8.000 },
        { start: 10.000, end: 11.920 },
        { start: 13.920, end: 18.720 },
        { start: 20.720, end: 23.120 },
      ],
    },
  },
  "exams/result-sheet": {
    ml: {
      url: `${audioBase}/exams/result-sheet.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.280 },
        { start: 3.280, end: 4.400 },
        { start: 6.400, end: 8.160 },
        { start: 10.160, end: 11.760 },
        { start: 13.760, end: 17.840 },
        { start: 19.840, end: 23.520 },
      ],
    },
    eng: {
      url: `${audioBase}/exams/result-sheet.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.120 },
        { start: 3.120, end: 4.240 },
        { start: 6.240, end: 7.840 },
        { start: 9.840, end: 11.360 },
        { start: 13.360, end: 16.160 },
        { start: 18.160, end: 22.080 },
      ],
    },
  },
  "exams/search": {
    ml: {
      url: `${audioBase}/exams/search.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.080 },
        { start: 4.080, end: 5.840 },
        { start: 7.840, end: 11.840 },
        { start: 13.840, end: 16.640 },
      ],
    },
    eng: {
      url: `${audioBase}/exams/search.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.080 },
        { start: 4.080, end: 5.680 },
        { start: 7.680, end: 11.840 },
        { start: 13.840, end: 16.640 },
      ],
    },
  },
  "fee-types/create": {
    ml: {
      url: `${audioBase}/fee-types/create.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.680 },
        { start: 3.680, end: 7.520 },
        { start: 9.520, end: 11.760 },
        { start: 13.760, end: 16.720 },
        { start: 18.720, end: 25.120 },
        { start: 27.120, end: 30.640 },
        { start: 32.640, end: 39.440 },
        { start: 41.440, end: 43.520 },
        { start: 45.520, end: 51.280 },
        { start: 53.280, end: 58.160 },
        { start: 60.160, end: 64.080 },
        { start: 66.080, end: 70.080 },
        { start: 72.080, end: 76.400 },
        { start: 78.400, end: 82.640 },
        { start: 84.640, end: 87.520 },
        { start: 89.520, end: 91.920 },
      ],
    },
    eng: {
      url: `${audioBase}/fee-types/create.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.440 },
        { start: 3.440, end: 6.160 },
        { start: 8.160, end: 10.560 },
        { start: 12.560, end: 15.360 },
        { start: 17.360, end: 21.840 },
        { start: 23.840, end: 28.080 },
        { start: 30.080, end: 37.280 },
        { start: 39.280, end: 41.200 },
        { start: 43.200, end: 47.440 },
        { start: 49.440, end: 52.320 },
        { start: 54.320, end: 57.520 },
        { start: 59.520, end: 61.680 },
        { start: 63.680, end: 68.160 },
        { start: 70.160, end: 73.440 },
        { start: 75.440, end: 77.760 },
        { start: 79.760, end: 82.160 },
      ],
    },
  },
  "fees/class": {
    ml: {
      url: `${audioBase}/fees/class.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.200 },
        { start: 5.200, end: 10.640 },
      ],
    },
    eng: {
      url: `${audioBase}/fees/class.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.000 },
        { start: 4.000, end: 8.960 },
      ],
    },
  },
  "fees/one-time": {
    ml: {
      url: `${audioBase}/fees/one-time.ml.mp3`,
      cues: [
        { start: 0.000, end: 4.240 },
        { start: 6.240, end: 11.360 },
        { start: 13.360, end: 15.520 },
        { start: 17.520, end: 23.280 },
        { start: 25.280, end: 30.240 },
        { start: 32.240, end: 38.560 },
        { start: 40.560, end: 46.720 },
        { start: 48.720, end: 53.440 },
        { start: 55.440, end: 61.520 },
        { start: 63.520, end: 70.800 },
        { start: 72.800, end: 77.920 },
        { start: 79.920, end: 85.120 },
        { start: 87.120, end: 91.440 },
      ],
    },
    eng: {
      url: `${audioBase}/fees/one-time.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.360 },
        { start: 5.360, end: 9.920 },
        { start: 11.920, end: 14.800 },
        { start: 16.800, end: 22.160 },
        { start: 24.160, end: 29.600 },
        { start: 31.600, end: 36.640 },
        { start: 38.640, end: 44.240 },
        { start: 46.240, end: 51.360 },
        { start: 53.360, end: 58.560 },
        { start: 60.560, end: 65.680 },
        { start: 67.680, end: 71.200 },
        { start: 73.200, end: 78.400 },
        { start: 80.400, end: 84.640 },
      ],
    },
  },
  "fees/overview": {
    ml: {
      url: `${audioBase}/fees/overview.ml.mp3`,
      cues: [
        { start: 0.000, end: 6.000 },
        { start: 8.000, end: 12.960 },
      ],
    },
    eng: {
      url: `${audioBase}/fees/overview.eng.mp3`,
      cues: [
        { start: 0.000, end: 4.640 },
        { start: 6.640, end: 12.160 },
      ],
    },
  },
  "fees/recurring": {
    ml: {
      url: `${audioBase}/fees/recurring.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.840 },
        { start: 5.840, end: 10.160 },
        { start: 12.160, end: 16.960 },
        { start: 18.960, end: 26.800 },
        { start: 28.800, end: 34.000 },
        { start: 36.000, end: 40.880 },
        { start: 42.880, end: 48.640 },
        { start: 50.640, end: 54.800 },
        { start: 56.800, end: 61.040 },
      ],
    },
    eng: {
      url: `${audioBase}/fees/recurring.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.440 },
        { start: 5.440, end: 9.840 },
        { start: 11.840, end: 16.720 },
        { start: 18.720, end: 24.080 },
        { start: 26.080, end: 30.080 },
        { start: 32.080, end: 36.480 },
        { start: 38.480, end: 43.680 },
        { start: 45.680, end: 49.440 },
        { start: 51.440, end: 55.360 },
      ],
    },
  },
  "holidays/add": {
    ml: {
      url: `${audioBase}/holidays/add.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.520 },
        { start: 5.520, end: 8.400 },
        { start: 10.400, end: 14.480 },
        { start: 16.480, end: 18.800 },
        { start: 20.800, end: 26.320 },
        { start: 28.320, end: 30.960 },
        { start: 32.960, end: 34.960 },
        { start: 36.960, end: 42.720 },
        { start: 44.720, end: 49.600 },
      ],
    },
    eng: {
      url: `${audioBase}/holidays/add.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.120 },
        { start: 5.120, end: 7.920 },
        { start: 9.920, end: 13.360 },
        { start: 15.360, end: 17.440 },
        { start: 19.440, end: 24.160 },
        { start: 26.160, end: 29.120 },
        { start: 31.120, end: 32.960 },
        { start: 34.960, end: 40.320 },
        { start: 42.320, end: 46.000 },
      ],
    },
  },
  "holidays/calendar": {
    ml: {
      url: `${audioBase}/holidays/calendar.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.520 },
        { start: 5.520, end: 9.040 },
        { start: 11.040, end: 15.200 },
        { start: 17.200, end: 19.920 },
      ],
    },
    eng: {
      url: `${audioBase}/holidays/calendar.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.360 },
        { start: 5.360, end: 7.680 },
        { start: 9.680, end: 12.400 },
        { start: 14.400, end: 16.880 },
      ],
    },
  },
  "holidays/list": {
    ml: {
      url: `${audioBase}/holidays/list.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.600 },
        { start: 5.600, end: 10.080 },
      ],
    },
    eng: {
      url: `${audioBase}/holidays/list.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.200 },
        { start: 5.200, end: 10.080 },
      ],
    },
  },
  "holidays/weekly": {
    ml: {
      url: `${audioBase}/holidays/weekly.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.240 },
        { start: 4.240, end: 8.080 },
        { start: 10.080, end: 12.800 },
      ],
    },
    eng: {
      url: `${audioBase}/holidays/weekly.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.400 },
        { start: 4.400, end: 8.240 },
        { start: 10.240, end: 12.240 },
      ],
    },
  },
  "ibadah/activities": {
    ml: {
      url: `${audioBase}/ibadah/activities.ml.mp3`,
      cues: [
        { start: 0.000, end: 5.680 },
        { start: 7.680, end: 13.280 },
        { start: 15.280, end: 19.040 },
        { start: 21.040, end: 25.680 },
        { start: 27.680, end: 34.320 },
        { start: 36.320, end: 42.960 },
        { start: 44.960, end: 49.840 },
        { start: 51.840, end: 56.160 },
        { start: 58.160, end: 64.960 },
      ],
    },
    eng: {
      url: `${audioBase}/ibadah/activities.eng.mp3`,
      cues: [
        { start: 0.000, end: 5.520 },
        { start: 7.520, end: 13.520 },
        { start: 15.520, end: 19.440 },
        { start: 21.440, end: 25.760 },
        { start: 27.760, end: 32.560 },
        { start: 34.560, end: 40.720 },
        { start: 42.720, end: 48.080 },
        { start: 50.080, end: 55.440 },
        { start: 57.440, end: 63.280 },
      ],
    },
  },
  "ibadah/class-periods": {
    ml: {
      url: `${audioBase}/ibadah/class-periods.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.400 },
        { start: 4.400, end: 9.360 },
        { start: 11.360, end: 14.240 },
        { start: 16.240, end: 19.360 },
        { start: 21.360, end: 23.360 },
        { start: 25.360, end: 28.880 },
        { start: 30.880, end: 32.720 },
        { start: 34.720, end: 36.080 },
        { start: 38.080, end: 41.440 },
        { start: 43.440, end: 44.880 },
        { start: 46.880, end: 49.920 },
        { start: 51.920, end: 53.840 },
        { start: 55.840, end: 59.120 },
        { start: 61.120, end: 63.600 },
        { start: 65.600, end: 67.360 },
        { start: 69.360, end: 71.280 },
        { start: 73.280, end: 75.920 },
        { start: 77.920, end: 82.720 },
      ],
    },
    eng: {
      url: `${audioBase}/ibadah/class-periods.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.600 },
        { start: 3.600, end: 7.440 },
        { start: 9.440, end: 12.240 },
        { start: 14.240, end: 16.400 },
        { start: 18.400, end: 20.400 },
        { start: 22.400, end: 25.360 },
        { start: 27.360, end: 28.960 },
        { start: 30.960, end: 32.000 },
        { start: 34.000, end: 36.640 },
        { start: 38.640, end: 39.920 },
        { start: 41.920, end: 44.560 },
        { start: 46.560, end: 50.480 },
        { start: 52.480, end: 54.800 },
        { start: 56.800, end: 58.400 },
        { start: 60.400, end: 61.680 },
        { start: 63.680, end: 64.960 },
        { start: 66.960, end: 68.800 },
        { start: 70.800, end: 76.320 },
      ],
    },
  },
  "ibadah/configuration": {
    ml: {
      url: `${audioBase}/ibadah/configuration.ml.mp3`,
      cues: [
        { start: 0.000, end: 7.200 },
        { start: 9.200, end: 16.000 },
        { start: 18.000, end: 26.960 },
        { start: 28.960, end: 33.680 },
        { start: 35.680, end: 42.800 },
        { start: 44.800, end: 50.960 },
        { start: 52.960, end: 61.040 },
        { start: 63.040, end: 68.960 },
        { start: 70.960, end: 76.320 },
        { start: 78.320, end: 84.800 },
      ],
    },
    eng: {
      url: `${audioBase}/ibadah/configuration.eng.mp3`,
      cues: [
        { start: 0.000, end: 7.200 },
        { start: 9.200, end: 14.960 },
        { start: 16.960, end: 24.240 },
        { start: 26.240, end: 31.040 },
        { start: 33.040, end: 39.840 },
        { start: 41.840, end: 46.640 },
        { start: 48.640, end: 56.160 },
        { start: 58.160, end: 63.680 },
        { start: 65.680, end: 69.280 },
        { start: 71.280, end: 76.720 },
      ],
    },
  },
  "ibadah/daily": {
    ml: {
      url: `${audioBase}/ibadah/daily.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.280 },
        { start: 5.280, end: 7.360 },
        { start: 9.360, end: 14.080 },
        { start: 16.080, end: 20.080 },
        { start: 22.080, end: 25.840 },
        { start: 27.840, end: 36.480 },
        { start: 38.480, end: 47.440 },
        { start: 49.440, end: 57.600 },
        { start: 59.600, end: 68.480 },
      ],
    },
    eng: {
      url: `${audioBase}/ibadah/daily.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.920 },
        { start: 3.920, end: 7.040 },
        { start: 9.040, end: 11.840 },
        { start: 13.840, end: 16.400 },
        { start: 18.400, end: 21.840 },
        { start: 23.840, end: 31.040 },
        { start: 33.040, end: 39.760 },
        { start: 41.760, end: 47.920 },
        { start: 49.920, end: 56.880 },
      ],
    },
  },
  "ibadah/night-alert": {
    ml: {
      url: `${audioBase}/ibadah/night-alert.ml.mp3`,
      cues: [
        { start: 0.000, end: 5.440 },
        { start: 7.440, end: 12.080 },
        { start: 14.080, end: 20.160 },
        { start: 22.160, end: 29.040 },
        { start: 31.040, end: 36.400 },
        { start: 38.400, end: 47.200 },
      ],
    },
    eng: {
      url: `${audioBase}/ibadah/night-alert.eng.mp3`,
      cues: [
        { start: 0.000, end: 5.600 },
        { start: 7.600, end: 11.600 },
        { start: 13.600, end: 18.960 },
        { start: 20.960, end: 26.720 },
        { start: 28.720, end: 33.440 },
        { start: 35.440, end: 42.160 },
      ],
    },
  },
  "ibadah/overview": {
    ml: {
      url: `${audioBase}/ibadah/overview.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.480 },
        { start: 4.480, end: 8.480 },
        { start: 10.480, end: 15.040 },
        { start: 17.040, end: 20.720 },
        { start: 22.720, end: 26.480 },
        { start: 28.480, end: 34.080 },
        { start: 36.080, end: 39.520 },
        { start: 41.520, end: 44.080 },
        { start: 46.080, end: 47.920 },
        { start: 49.920, end: 51.760 },
        { start: 53.760, end: 56.080 },
        { start: 58.080, end: 66.320 },
        { start: 68.320, end: 77.360 },
        { start: 79.360, end: 89.040 },
        { start: 91.040, end: 101.120 },
        { start: 103.120, end: 113.360 },
      ],
    },
    eng: {
      url: `${audioBase}/ibadah/overview.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.320 },
        { start: 4.320, end: 7.280 },
        { start: 9.280, end: 12.640 },
        { start: 14.640, end: 17.120 },
        { start: 19.120, end: 21.440 },
        { start: 23.440, end: 26.160 },
        { start: 28.160, end: 30.400 },
        { start: 32.400, end: 34.080 },
        { start: 36.080, end: 37.520 },
        { start: 39.520, end: 40.880 },
        { start: 42.880, end: 44.880 },
        { start: 46.880, end: 53.360 },
        { start: 55.360, end: 63.920 },
        { start: 65.920, end: 74.160 },
        { start: 76.160, end: 84.000 },
        { start: 86.000, end: 94.320 },
      ],
    },
  },
  "ibadah/student-reports": {
    ml: {
      url: `${audioBase}/ibadah/student-reports.ml.mp3`,
      cues: [
        { start: 0.000, end: 5.280 },
        { start: 7.280, end: 15.360 },
        { start: 17.360, end: 23.040 },
        { start: 25.040, end: 29.120 },
        { start: 31.120, end: 33.120 },
        { start: 35.120, end: 43.120 },
        { start: 45.120, end: 50.800 },
        { start: 52.800, end: 56.720 },
        { start: 58.720, end: 60.800 },
        { start: 62.800, end: 69.920 },
        { start: 71.920, end: 77.440 },
        { start: 79.440, end: 84.080 },
        { start: 86.080, end: 88.080 },
        { start: 90.080, end: 94.560 },
        { start: 96.560, end: 98.160 },
        { start: 100.160, end: 105.760 },
        { start: 107.760, end: 111.200 },
        { start: 113.200, end: 115.200 },
        { start: 117.200, end: 123.280 },
        { start: 125.280, end: 128.480 },
        { start: 130.480, end: 134.320 },
        { start: 136.320, end: 142.400 },
      ],
    },
    eng: {
      url: `${audioBase}/ibadah/student-reports.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.600 },
        { start: 5.600, end: 13.200 },
        { start: 15.200, end: 19.600 },
        { start: 21.600, end: 24.880 },
        { start: 26.880, end: 28.400 },
        { start: 30.400, end: 38.000 },
        { start: 40.000, end: 44.560 },
        { start: 46.560, end: 50.480 },
        { start: 52.480, end: 54.080 },
        { start: 56.080, end: 62.800 },
        { start: 64.800, end: 69.360 },
        { start: 71.360, end: 74.880 },
        { start: 76.880, end: 78.480 },
        { start: 80.480, end: 84.400 },
        { start: 86.400, end: 87.840 },
        { start: 89.840, end: 94.400 },
        { start: 96.400, end: 98.880 },
        { start: 100.880, end: 102.800 },
        { start: 104.800, end: 111.280 },
        { start: 113.280, end: 115.440 },
        { start: 117.440, end: 120.400 },
        { start: 122.400, end: 128.560 },
      ],
    },
  },
  "leave-requests/details": {
    ml: {
      url: `${audioBase}/leave-requests/details.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.360 },
        { start: 5.360, end: 9.200 },
      ],
    },
    eng: {
      url: `${audioBase}/leave-requests/details.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.800 },
        { start: 4.800, end: 7.760 },
      ],
    },
  },
  "leave-requests/overview": {
    ml: {
      url: `${audioBase}/leave-requests/overview.ml.mp3`,
      cues: [
        { start: 0.000, end: 5.760 },
      ],
    },
    eng: {
      url: `${audioBase}/leave-requests/overview.eng.mp3`,
      cues: [
        { start: 0.000, end: 4.480 },
      ],
    },
  },
  "leave-requests/review": {
    ml: {
      url: `${audioBase}/leave-requests/review.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.240 },
        { start: 4.240, end: 6.160 },
        { start: 8.160, end: 10.160 },
        { start: 12.160, end: 16.160 },
        { start: 18.160, end: 19.920 },
        { start: 21.920, end: 24.080 },
        { start: 26.080, end: 29.360 },
        { start: 31.360, end: 35.120 },
      ],
    },
    eng: {
      url: `${audioBase}/leave-requests/review.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.840 },
        { start: 3.840, end: 6.160 },
        { start: 8.160, end: 9.840 },
        { start: 11.840, end: 14.560 },
        { start: 16.560, end: 18.640 },
        { start: 20.640, end: 22.400 },
        { start: 24.400, end: 27.040 },
        { start: 29.040, end: 32.080 },
      ],
    },
  },
  "leave-requests/search": {
    ml: {
      url: `${audioBase}/leave-requests/search.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.880 },
        { start: 4.880, end: 8.640 },
        { start: 10.640, end: 14.160 },
        { start: 16.160, end: 17.600 },
        { start: 19.600, end: 21.680 },
        { start: 23.680, end: 26.960 },
        { start: 28.960, end: 31.760 },
        { start: 33.760, end: 35.440 },
        { start: 37.440, end: 42.000 },
        { start: 44.000, end: 45.760 },
        { start: 47.760, end: 52.480 },
        { start: 54.480, end: 56.560 },
        { start: 58.560, end: 63.200 },
        { start: 65.200, end: 66.960 },
        { start: 68.960, end: 72.720 },
        { start: 74.720, end: 77.600 },
      ],
    },
    eng: {
      url: `${audioBase}/leave-requests/search.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.480 },
        { start: 4.480, end: 8.080 },
        { start: 10.080, end: 13.120 },
        { start: 15.120, end: 16.560 },
        { start: 18.560, end: 20.160 },
        { start: 22.160, end: 24.560 },
        { start: 26.560, end: 29.280 },
        { start: 31.280, end: 32.640 },
        { start: 34.640, end: 38.240 },
        { start: 40.240, end: 41.600 },
        { start: 43.600, end: 47.280 },
        { start: 49.280, end: 50.640 },
        { start: 52.640, end: 56.400 },
        { start: 58.400, end: 59.920 },
        { start: 61.920, end: 65.520 },
        { start: 67.520, end: 69.680 },
      ],
    },
  },
  "profile/edit": {
    ml: {
      url: `${audioBase}/profile/edit.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.760 },
        { start: 5.760, end: 6.960 },
        { start: 8.960, end: 12.800 },
        { start: 14.800, end: 16.720 },
        { start: 18.720, end: 21.760 },
        { start: 23.760, end: 27.280 },
      ],
    },
    eng: {
      url: `${audioBase}/profile/edit.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.120 },
        { start: 5.120, end: 6.640 },
        { start: 8.640, end: 11.680 },
        { start: 13.680, end: 15.520 },
        { start: 17.520, end: 19.440 },
        { start: 21.440, end: 23.600 },
      ],
    },
  },
  "profile/overview": {
    ml: {
      url: `${audioBase}/profile/overview.ml.mp3`,
      cues: [
        { start: 0.000, end: 4.640 },
        { start: 6.640, end: 9.680 },
        { start: 11.680, end: 15.280 },
      ],
    },
    eng: {
      url: `${audioBase}/profile/overview.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.680 },
        { start: 5.680, end: 8.000 },
        { start: 10.000, end: 12.480 },
      ],
    },
  },
  "profile/photo": {
    ml: {
      url: `${audioBase}/profile/photo.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.480 },
        { start: 4.480, end: 9.680 },
        { start: 11.680, end: 14.880 },
        { start: 16.880, end: 21.120 },
      ],
    },
    eng: {
      url: `${audioBase}/profile/photo.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.760 },
        { start: 3.760, end: 7.920 },
        { start: 9.920, end: 12.240 },
        { start: 14.240, end: 16.960 },
      ],
    },
  },
  "profile/security": {
    ml: {
      url: `${audioBase}/profile/security.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.440 },
        { start: 5.440, end: 7.200 },
        { start: 9.200, end: 15.040 },
        { start: 17.040, end: 21.200 },
        { start: 23.200, end: 27.760 },
      ],
    },
    eng: {
      url: `${audioBase}/profile/security.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.560 },
        { start: 4.560, end: 6.320 },
        { start: 8.320, end: 13.200 },
        { start: 15.200, end: 19.040 },
        { start: 21.040, end: 24.160 },
      ],
    },
  },
  "students/add": {
    ml: {
      url: `${audioBase}/students/add.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.600 },
        { start: 3.600, end: 6.400 },
        { start: 8.400, end: 10.640 },
        { start: 12.640, end: 15.920 },
        { start: 17.920, end: 21.760 },
        { start: 23.760, end: 27.360 },
        { start: 29.360, end: 31.440 },
      ],
    },
    eng: {
      url: `${audioBase}/students/add.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.600 },
        { start: 3.600, end: 6.160 },
        { start: 8.160, end: 10.080 },
        { start: 12.080, end: 15.200 },
        { start: 17.200, end: 20.720 },
        { start: 22.720, end: 25.120 },
        { start: 27.120, end: 29.600 },
      ],
    },
  },
  "students/edit": {
    ml: {
      url: `${audioBase}/students/edit.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.560 },
        { start: 4.560, end: 6.400 },
        { start: 8.400, end: 12.160 },
        { start: 14.160, end: 16.400 },
        { start: 18.400, end: 20.880 },
        { start: 22.880, end: 26.640 },
        { start: 28.640, end: 30.960 },
      ],
    },
    eng: {
      url: `${audioBase}/students/edit.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.880 },
        { start: 4.880, end: 7.120 },
        { start: 9.120, end: 13.360 },
        { start: 15.360, end: 17.280 },
        { start: 19.280, end: 22.880 },
        { start: 24.880, end: 28.240 },
        { start: 30.240, end: 33.680 },
      ],
    },
  },
  "students/export": {
    ml: {
      url: `${audioBase}/students/export.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.800 },
        { start: 4.800, end: 7.920 },
        { start: 9.920, end: 15.280 },
        { start: 17.280, end: 20.560 },
        { start: 22.560, end: 24.960 },
      ],
    },
    eng: {
      url: `${audioBase}/students/export.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.640 },
        { start: 4.640, end: 7.040 },
        { start: 9.040, end: 12.720 },
        { start: 14.720, end: 17.680 },
        { start: 19.680, end: 22.080 },
      ],
    },
  },
  "students/import": {
    ml: {
      url: `${audioBase}/students/import.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.960 },
        { start: 4.960, end: 9.360 },
        { start: 11.360, end: 14.640 },
        { start: 16.640, end: 19.680 },
        { start: 21.680, end: 24.400 },
      ],
    },
    eng: {
      url: `${audioBase}/students/import.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.320 },
        { start: 4.320, end: 7.680 },
        { start: 9.680, end: 12.160 },
        { start: 14.160, end: 16.720 },
        { start: 18.720, end: 21.120 },
      ],
    },
  },
  "students/search": {
    ml: {
      url: `${audioBase}/students/search.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.520 },
        { start: 5.520, end: 8.640 },
      ],
    },
    eng: {
      url: `${audioBase}/students/search.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.200 },
        { start: 5.200, end: 7.440 },
      ],
    },
  },
  "students/view-list": {
    ml: {
      url: `${audioBase}/students/view-list.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.320 },
        { start: 4.320, end: 8.320 },
      ],
    },
    eng: {
      url: `${audioBase}/students/view-list.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.920 },
        { start: 3.920, end: 7.040 },
      ],
    },
  },
  "students/view-profile": {
    ml: {
      url: `${audioBase}/students/view-profile.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.880 },
        { start: 4.880, end: 9.200 },
      ],
    },
    eng: {
      url: `${audioBase}/students/view-profile.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.800 },
        { start: 4.800, end: 8.800 },
      ],
    },
  },
  "subjects/add": {
    ml: {
      url: `${audioBase}/subjects/add.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.560 },
        { start: 4.560, end: 6.240 },
        { start: 8.240, end: 9.920 },
      ],
    },
    eng: {
      url: `${audioBase}/subjects/add.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.640 },
        { start: 4.640, end: 6.400 },
        { start: 8.400, end: 9.840 },
      ],
    },
  },
  "subjects/edit": {
    ml: {
      url: `${audioBase}/subjects/edit.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.800 },
        { start: 4.800, end: 6.560 },
        { start: 8.560, end: 10.480 },
      ],
    },
    eng: {
      url: `${audioBase}/subjects/edit.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.360 },
        { start: 5.360, end: 7.120 },
        { start: 9.120, end: 10.640 },
      ],
    },
  },
  "subjects/filter": {
    ml: {
      url: `${audioBase}/subjects/filter.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.880 },
      ],
    },
    eng: {
      url: `${audioBase}/subjects/filter.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.480 },
      ],
    },
  },
  "subjects/search": {
    ml: {
      url: `${audioBase}/subjects/search.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.640 },
        { start: 4.640, end: 7.280 },
      ],
    },
    eng: {
      url: `${audioBase}/subjects/search.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.560 },
        { start: 4.560, end: 6.240 },
      ],
    },
  },
  "subjects/sync-teacher": {
    ml: {
      url: `${audioBase}/subjects/sync-teacher.ml.mp3`,
      cues: [
        { start: 0.000, end: 4.000 },
        { start: 6.000, end: 9.840 },
        { start: 11.840, end: 14.320 },
      ],
    },
    eng: {
      url: `${audioBase}/subjects/sync-teacher.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.440 },
        { start: 5.440, end: 9.120 },
        { start: 11.120, end: 13.920 },
      ],
    },
  },
  "subjects/view-details": {
    ml: {
      url: `${audioBase}/subjects/view-details.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.000 },
        { start: 4.000, end: 7.680 },
      ],
    },
    eng: {
      url: `${audioBase}/subjects/view-details.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.320 },
        { start: 4.320, end: 6.960 },
      ],
    },
  },
  "subjects/view-list": {
    ml: {
      url: `${audioBase}/subjects/view-list.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.320 },
        { start: 4.320, end: 7.040 },
      ],
    },
    eng: {
      url: `${audioBase}/subjects/view-list.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.680 },
        { start: 3.680, end: 6.160 },
      ],
    },
  },
  "teacher-checkin/change-date": {
    ml: {
      url: `${audioBase}/teacher-checkin/change-date.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.120 },
        { start: 5.120, end: 8.160 },
      ],
    },
    eng: {
      url: `${audioBase}/teacher-checkin/change-date.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.320 },
        { start: 4.320, end: 6.400 },
      ],
    },
  },
  "teacher-checkin/search-teacher": {
    ml: {
      url: `${audioBase}/teacher-checkin/search-teacher.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.680 },
        { start: 3.680, end: 6.000 },
      ],
    },
    eng: {
      url: `${audioBase}/teacher-checkin/search-teacher.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.440 },
        { start: 3.440, end: 5.520 },
      ],
    },
  },
  "teacher-checkin/view-day": {
    ml: {
      url: `${audioBase}/teacher-checkin/view-day.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.040 },
        { start: 5.040, end: 9.440 },
      ],
    },
    eng: {
      url: `${audioBase}/teacher-checkin/view-day.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.160 },
        { start: 4.160, end: 8.080 },
      ],
    },
  },
  "teacher-checkin/view-history": {
    ml: {
      url: `${audioBase}/teacher-checkin/view-history.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.560 },
        { start: 4.560, end: 7.120 },
      ],
    },
    eng: {
      url: `${audioBase}/teacher-checkin/view-history.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.920 },
        { start: 3.920, end: 7.360 },
      ],
    },
  },
  "teachers/add": {
    ml: {
      url: `${audioBase}/teachers/add.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.600 },
        { start: 3.600, end: 5.760 },
        { start: 7.760, end: 9.920 },
        { start: 11.920, end: 13.920 },
      ],
    },
    eng: {
      url: `${audioBase}/teachers/add.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.520 },
        { start: 3.520, end: 5.200 },
        { start: 7.200, end: 9.440 },
        { start: 11.440, end: 13.040 },
      ],
    },
  },
  "teachers/delete": {
    ml: {
      url: `${audioBase}/teachers/delete.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.200 },
        { start: 5.200, end: 7.920 },
      ],
    },
    eng: {
      url: `${audioBase}/teachers/delete.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.200 },
        { start: 5.200, end: 7.840 },
      ],
    },
  },
  "teachers/edit": {
    ml: {
      url: `${audioBase}/teachers/edit.ml.mp3`,
      cues: [
        { start: 0.000, end: 3.120 },
        { start: 5.120, end: 6.160 },
        { start: 8.160, end: 9.680 },
      ],
    },
    eng: {
      url: `${audioBase}/teachers/edit.eng.mp3`,
      cues: [
        { start: 0.000, end: 3.520 },
        { start: 5.520, end: 6.720 },
        { start: 8.720, end: 10.320 },
      ],
    },
  },
  "teachers/import": {
    ml: {
      url: `${audioBase}/teachers/import.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.800 },
        { start: 4.800, end: 8.960 },
        { start: 10.960, end: 14.560 },
        { start: 16.560, end: 19.360 },
      ],
    },
    eng: {
      url: `${audioBase}/teachers/import.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.640 },
        { start: 4.640, end: 8.080 },
        { start: 10.080, end: 13.040 },
        { start: 15.040, end: 17.920 },
      ],
    },
  },
  "teachers/search": {
    ml: {
      url: `${audioBase}/teachers/search.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.400 },
      ],
    },
    eng: {
      url: `${audioBase}/teachers/search.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.080 },
      ],
    },
  },
  "teachers/view-list": {
    ml: {
      url: `${audioBase}/teachers/view-list.ml.mp3`,
      cues: [
        { start: 0.000, end: 2.400 },
        { start: 4.400, end: 8.320 },
      ],
    },
    eng: {
      url: `${audioBase}/teachers/view-list.eng.mp3`,
      cues: [
        { start: 0.000, end: 1.680 },
        { start: 3.680, end: 6.560 },
      ],
    },
  },
  "teachers/view-profile": {
    ml: {
      url: `${audioBase}/teachers/view-profile.ml.mp3`,
      cues: [
        { start: 0.000, end: 1.840 },
        { start: 3.840, end: 6.960 },
      ],
    },
    eng: {
      url: `${audioBase}/teachers/view-profile.eng.mp3`,
      cues: [
        { start: 0.000, end: 2.480 },
        { start: 4.480, end: 8.000 },
      ],
    },
  },
};
