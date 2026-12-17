import { Icon, type IconifyIcon } from "@iconify/react";
import { cn } from "@/lib/utils";
import altArrowDown from "@iconify-icons/solar/alt-arrow-down-linear";
import bell from "@iconify-icons/solar/bell-linear";
import bellFilled from "@iconify-icons/solar/bell-bold";
import billList from "@iconify-icons/solar/bill-list-linear";
import billListFilled from "@iconify-icons/solar/bill-list-bold";
import book2 from "@iconify-icons/solar/book-2-linear";
import book2Filled from "@iconify-icons/solar/book-2-bold";
import buildings from "@iconify-icons/solar/buildings-linear";
import buildingsFilled from "@iconify-icons/solar/buildings-bold";
import buildings2 from "@iconify-icons/solar/buildings-2-linear";
import buildings2Filled from "@iconify-icons/solar/buildings-2-bold";
import calendarMark from "@iconify-icons/solar/calendar-mark-linear";
import calendarMarkFilled from "@iconify-icons/solar/calendar-mark-bold";
import calendarRange from "@iconify-icons/solar/calendar-range-linear";
import calendarRangeFilled from "@iconify-icons/solar/calendar-range-bold";
import card from "@iconify-icons/solar/card-linear";
import cardFilled from "@iconify-icons/solar/card-bold";
import caseRoundMinimalistic from "@iconify-icons/solar/case-round-minimalistic-linear";
import caseRoundMinimalisticFilled from "@iconify-icons/solar/case-round-minimalistic-bold";
import clipboardCheck from "@iconify-icons/solar/clipboard-check-linear";
import clipboardCheckFilled from "@iconify-icons/solar/clipboard-check-bold";
import clipboardList from "@iconify-icons/solar/clipboard-list-linear";
import clipboardListFilled from "@iconify-icons/solar/clipboard-list-bold";
import clockCircle from "@iconify-icons/solar/clock-circle-linear";
import clockCircleFilled from "@iconify-icons/solar/clock-circle-bold";
import closeCircle from "@iconify-icons/solar/close-circle-linear";
import coins from "@iconify-icons/solar/coins-linear";
import coinsFilled from "@iconify-icons/solar/coins-bold";
import cupStar from "@iconify-icons/solar/cup-star-linear";
import cupStarFilled from "@iconify-icons/solar/cup-star-bold";
import documentText from "@iconify-icons/solar/document-text-linear";
import documentTextFilled from "@iconify-icons/solar/document-text-bold";
import fileChart from "@iconify-icons/solar/file-chart-linear";
import fileChartFilled from "@iconify-icons/solar/file-chart-bold";
import galleryRound from "@iconify-icons/solar/gallery-round-linear";
import galleryRoundFilled from "@iconify-icons/solar/gallery-round-bold";
import help from "@iconify-icons/solar/help-linear";
import helpFilled from "@iconify-icons/solar/help-bold";
import home2 from "@iconify-icons/solar/home-2-linear";
import home2Filled from "@iconify-icons/solar/home-2-bold";
import logout2 from "@iconify-icons/solar/logout-2-linear";
import mapPoint from "@iconify-icons/solar/map-point-linear";
import mapPointFilled from "@iconify-icons/solar/map-point-bold";
import megaphone from "@iconify-icons/solar/megaphone-linear";
import megaphoneFilled from "@iconify-icons/solar/megaphone-bold";
import menuDots from "@iconify-icons/solar/menu-dots-linear";
import menuDotsFilled from "@iconify-icons/solar/menu-dots-bold";
import moon from "@iconify-icons/solar/moon-linear";
import moonFilled from "@iconify-icons/solar/moon-bold";
import penNewRound from "@iconify-icons/solar/pen-new-round-linear";
import penNewRoundFilled from "@iconify-icons/solar/pen-new-round-bold";
import pieChart2 from "@iconify-icons/solar/pie-chart-2-linear";
import pieChart2Filled from "@iconify-icons/solar/pie-chart-2-bold";
import pulse from "@iconify-icons/solar/pulse-linear";
import pulseFilled from "@iconify-icons/solar/pulse-bold";
import refreshCircle from "@iconify-icons/solar/refresh-circle-linear";
import refreshCircleFilled from "@iconify-icons/solar/refresh-circle-bold";
import settings from "@iconify-icons/solar/settings-linear";
import settingsFilled from "@iconify-icons/solar/settings-bold";
import shieldCheck from "@iconify-icons/solar/shield-check-linear";
import shieldCheckFilled from "@iconify-icons/solar/shield-check-bold";
import squareAcademicCap from "@iconify-icons/solar/square-academic-cap-linear";
import squareAcademicCapFilled from "@iconify-icons/solar/square-academic-cap-bold";
import star from "@iconify-icons/solar/star-linear";
import starFilled from "@iconify-icons/solar/star-bold";
import starsMinimalistic from "@iconify-icons/solar/stars-minimalistic-linear";
import starsMinimalisticFilled from "@iconify-icons/solar/stars-minimalistic-bold";
import target from "@iconify-icons/solar/target-linear";
import targetFilled from "@iconify-icons/solar/target-bold";
import userCircle from "@iconify-icons/solar/user-circle-linear";
import userCircleFilled from "@iconify-icons/solar/user-circle-bold";
import userRounded from "@iconify-icons/solar/user-rounded-linear";
import userRoundedFilled from "@iconify-icons/solar/user-rounded-bold";
import userSpeakRounded from "@iconify-icons/solar/user-speak-rounded-linear";
import userSpeakRoundedFilled from "@iconify-icons/solar/user-speak-rounded-bold";
import usersGroupRounded from "@iconify-icons/solar/users-group-rounded-linear";
import usersGroupRoundedFilled from "@iconify-icons/solar/users-group-rounded-bold";
import verifiedCheck from "@iconify-icons/solar/verified-check-linear";
import verifiedCheckFilled from "@iconify-icons/solar/verified-check-bold";
import widget from "@iconify-icons/solar/widget-linear";
import widgetFilled from "@iconify-icons/solar/widget-bold";

const icons = {
  "alt-arrow-down": [altArrowDown],
  bell: [bell, bellFilled],
  "bill-list": [billList, billListFilled],
  "book-2": [book2, book2Filled],
  buildings: [buildings, buildingsFilled],
  "buildings-2": [buildings2, buildings2Filled],
  "calendar-mark": [calendarMark, calendarMarkFilled],
  "calendar-range": [calendarRange, calendarRangeFilled],
  card: [card, cardFilled],
  "case-round-minimalistic": [caseRoundMinimalistic, caseRoundMinimalisticFilled],
  "clipboard-check": [clipboardCheck, clipboardCheckFilled],
  "clipboard-list": [clipboardList, clipboardListFilled],
  "clock-circle": [clockCircle, clockCircleFilled],
  "close-circle": [closeCircle],
  coins: [coins, coinsFilled],
  "cup-star": [cupStar, cupStarFilled],
  "document-text": [documentText, documentTextFilled],
  "file-chart": [fileChart, fileChartFilled],
  "gallery-round": [galleryRound, galleryRoundFilled],
  help: [help, helpFilled],
  "home-2": [home2, home2Filled],
  "logout-2": [logout2],
  "map-point": [mapPoint, mapPointFilled],
  megaphone: [megaphone, megaphoneFilled],
  "menu-dots": [menuDots, menuDotsFilled],
  moon: [moon, moonFilled],
  "pen-new-round": [penNewRound, penNewRoundFilled],
  "pie-chart-2": [pieChart2, pieChart2Filled],
  pulse: [pulse, pulseFilled],
  "refresh-circle": [refreshCircle, refreshCircleFilled],
  settings: [settings, settingsFilled],
  "shield-check": [shieldCheck, shieldCheckFilled],
  "square-academic-cap": [squareAcademicCap, squareAcademicCapFilled],
  star: [star, starFilled],
  "stars-minimalistic": [starsMinimalistic, starsMinimalisticFilled],
  target: [target, targetFilled],
  "user-circle": [userCircle, userCircleFilled],
  "user-rounded": [userRounded, userRoundedFilled],
  "user-speak-rounded": [userSpeakRounded, userSpeakRoundedFilled],
  "users-group-rounded": [usersGroupRounded, usersGroupRoundedFilled],
  "verified-check": [verifiedCheck, verifiedCheckFilled],
  widget: [widget, widgetFilled],
} satisfies Record<string, [IconifyIcon, IconifyIcon?]>;

export type NavigationIconName = keyof typeof icons;

export function NavigationIcon({
  name,
  active = false,
  className,
}: {
  name: NavigationIconName;
  active?: boolean;
  className?: string;
}) {
  const [outline, filled] = icons[name];
  const filledIcon = active ? filled : undefined;

  return (
    <Icon
      icon={filledIcon ?? outline}
      className={cn(!filledIcon && "[&_[stroke-width]]:stroke-2", className)}
      aria-hidden="true"
      ssr
    />
  );
}
