import React from 'react';
import styles from './Festive.module.css';

/** Decorative pine garland that overhangs the header. Purely visual. */
export const Garland: React.FC = () => (
  <svg className={styles.garland} viewBox='0 0 1280 72' preserveAspectRatio='none' aria-hidden='true' focusable='false'>
    <defs>
      <pattern id='candy-stripe' width='7' height='7' patternUnits='userSpaceOnUse' patternTransform='rotate(35)'>
        <rect width='3.5' height='7' fill='#FFFFFF' />
        <rect x='3.5' width='3.5' height='7' fill='#C92A35' />
      </pattern>
      <g id='garland-ornament-red'>
        <line x1='0' y1='-12' x2='0' y2='0' stroke='#D99B26' strokeWidth='1.4' />
        <rect x='-3' y='-1' width='6' height='4' rx='1' fill='#D99B26' />
        <circle cx='0' cy='10' r='8.5' fill='#C92A35' stroke='#9B1B24' strokeWidth='1' />
        <ellipse cx='-2.8' cy='7' rx='2.4' ry='1.6' fill='#FFFFFF' opacity='0.45' transform='rotate(-25 -2.8 7)' />
      </g>
      <g id='garland-ornament-gold'>
        <line x1='0' y1='-10' x2='0' y2='0' stroke='#D99B26' strokeWidth='1.4' />
        <rect x='-2.8' y='-1' width='5.6' height='3.8' rx='1' fill='#B57B14' />
        <circle cx='0' cy='9' r='7.5' fill='#D99B26' stroke='#8F4F14' strokeWidth='1' />
        <ellipse cx='-2.4' cy='6.2' rx='2.1' ry='1.4' fill='#FFFFFF' opacity='0.5' transform='rotate(-25 -2.4 6.2)' />
      </g>
      <g id='garland-candy-cane'>
        <path
          d='M0 26 L0 8 A6 6 0 0 1 12 8 L12 11'
          fill='none'
          stroke='url(#candy-stripe)'
          strokeWidth='5.5'
          strokeLinecap='round'
        />
        <path
          d='M0 26 L0 8 A6 6 0 0 1 12 8 L12 11'
          fill='none'
          stroke='#9B1B24'
          strokeWidth='0.7'
          strokeLinecap='round'
          opacity='0.35'
        />
      </g>
      <g id='garland-bow'>
        <path d='M0 0 C-8 -7, -14 -4, -12 3 C-10 7, -3 4, 0 1 Z' fill='#C92A35' stroke='#9B1B24' strokeWidth='0.8' />
        <path d='M0 0 C8 -7, 14 -4, 12 3 C10 7, 3 4, 0 1 Z' fill='#C92A35' stroke='#9B1B24' strokeWidth='0.8' />
        <path d='M-2 2 L-8 14 L-3 12 L0 3 Z' fill='#9B1B24' />
        <path d='M2 2 L8 14 L3 12 L0 3 Z' fill='#9B1B24' />
        <circle cx='0' cy='1' r='2.8' fill='#D99B26' />
      </g>
      <g id='holly-berries'>
        <circle cx='-3' cy='0' r='2.6' fill='#C92A35' />
        <circle cx='2.5' cy='-1.5' r='2.4' fill='#9B1B24' />
        <circle cx='1' cy='3' r='2.5' fill='#C92A35' />
      </g>
    </defs>

    <path d='M0 0 Q95 34 210 5 Q340 24 445 3 Q580 32 715 4 Q865 22 975 3 Q1125 36 1280 0 Z' fill='#1D5C3F' />
    <path
      d='M0 0 L18 14 L34 11 L52 24 L74 19 L95 29 L118 22 L140 26 L165 14 L188 18 L210 6 L236 17 L262 14 L290 23 L318 17 L345 22 L372 13 L400 17 L425 10 L445 4 L472 18 L502 15 L532 27 L562 22 L590 30 L620 21 L650 25 L682 13 L715 5 L748 18 L780 14 L812 22 L844 16 L874 20 L908 11 L942 15 L975 4 L1008 19 L1042 16 L1076 28 L1110 23 L1144 31 L1178 21 L1212 25 L1246 14 L1280 0 Z'
      fill='#14452F'
    />

    <path
      d='M38 10 Q95 23 156 12 M238 11 Q318 19 396 11 M488 12 Q588 26 672 11 M756 11 Q856 19 938 10 M1018 12 Q1122 27 1228 11'
      fill='none'
      stroke='#FFFFFF'
      strokeWidth='1.8'
      strokeLinecap='round'
      opacity='0.6'
    />
    {[
      [66, 14, 1.8],
      [132, 18, 1.6],
      [278, 15, 1.8],
      [364, 12, 1.5],
      [524, 19, 1.8],
      [634, 16, 1.6],
      [792, 14, 1.8],
      [894, 11, 1.5],
      [1058, 18, 1.8],
      [1168, 20, 1.6]
    ].map(([cx, cy, r]) => (
      <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill='#FFE699' />
    ))}

    <use href='#garland-bow' transform='translate(210, 8)' />
    <use href='#garland-bow' transform='translate(715, 8) scale(0.95)' />
    <use href='#garland-bow' transform='translate(975, 7) scale(0.9)' />
    <use href='#holly-berries' transform='translate(115, 18)' />
    <use href='#holly-berries' transform='translate(555, 22)' />
    <use href='#holly-berries' transform='translate(845, 14)' />
    <use href='#holly-berries' transform='translate(1195, 16)' />

    <use href='#garland-candy-cane' transform='translate(152, 8) rotate(-18) scale(0.95)' />
    <use href='#garland-candy-cane' transform='translate(428, 3) rotate(14) scale(0.88)' />
    <use href='#garland-candy-cane' transform='translate(822, 10) rotate(-11) scale(0.92)' />
    <use href='#garland-candy-cane' transform='translate(1148, 12) rotate(19) scale(1.02)' />

    <use href='#garland-ornament-red' transform='translate(88, 22) scale(1.45)' />
    <use href='#garland-ornament-gold' transform='translate(284, 18) scale(1.1)' />
    <use href='#garland-ornament-red' transform='translate(348, 20) scale(1.28)' />
    <use href='#garland-ornament-gold' transform='translate(586, 26) scale(1.58)' />
    <use href='#garland-ornament-red' transform='translate(652, 20) scale(1.15)' />
    <use href='#garland-ornament-gold' transform='translate(912, 16) scale(1.35)' />
    <use href='#garland-ornament-red' transform='translate(1078, 25) scale(1.65)' />
    <use href='#garland-ornament-gold' transform='translate(1224, 19) scale(1.22)' />
  </svg>
);
