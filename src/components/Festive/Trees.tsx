import React from 'react';
import styles from './Festive.module.css';

const BACK: [number, number, number][] = [
  [28, 4, 1.06],
  [105, 16, 0.88],
  [195, 22, 0.8],
  [335, 18, 0.84],
  [495, 26, 0.75],
  [640, 22, 0.8],
  [790, 14, 0.9],
  [950, 20, 0.82],
  [1095, 12, 0.94],
  [1195, 4, 1.05],
  [1258, 12, 0.94]
];

const FRONT: [number, number, number][] = [
  [68, 6, 1.02],
  [148, 22, 0.82],
  [268, 18, 0.86],
  [415, 26, 0.76],
  [568, 20, 0.84],
  [722, 24, 0.78],
  [868, 16, 0.88],
  [1025, 20, 0.84],
  [1152, 10, 0.96],
  [1232, 18, 0.86]
];

/** Row of decorated evergreen trees that sits on the footer. Purely visual. */
export const Trees: React.FC = () => (
  <svg className={styles.trees} viewBox='0 0 1280 96' preserveAspectRatio='none' aria-hidden='true' focusable='false'>
    <defs>
      <g id='tree-dark'>
        <path
          d='M0 96 Q-22 92 -38 86 Q-24 74 -12 62 Q-28 58 -32 50 Q-16 40 -8 30 Q-20 26 -22 18 Q-8 10 0 0 Q8 10 22 18 Q20 26 8 30 Q16 40 32 50 Q28 58 12 62 Q24 74 38 86 Q22 92 0 96 Z'
          fill='#14452F'
        />
        <path d='M-22 18 Q-10 22 0 20 Q10 22 22 18 Q12 25 0 24 Q-12 25 -22 18 Z' fill='#FFFFFF' opacity='0.85' />
        <path d='M-32 50 Q-16 55 0 52 Q16 55 32 50 Q16 58 0 56 Q-16 58 -32 50 Z' fill='#FFFFFF' opacity='0.8' />
        <polygon points='0,-6 2,-1 7,-1 3,2 4,7 0,4 -4,7 -3,2 -7,-1 -2,-1' fill='#D99B26' />
        <circle cx='-10' cy='38' r='2.8' fill='#C92A35' />
        <circle cx='11' cy='42' r='2.8' fill='#D99B26' />
        <circle cx='-16' cy='70' r='3' fill='#D99B26' />
        <circle cx='14' cy='74' r='3' fill='#C92A35' />
      </g>
      <g id='tree-mid'>
        <path
          d='M0 96 Q-18 92 -32 86 Q-20 75 -10 64 Q-24 60 -28 52 Q-14 42 -7 32 Q-16 28 -18 20 Q-7 11 0 2 Q7 11 18 20 Q16 28 7 32 Q14 42 28 52 Q24 60 10 64 Q20 75 32 86 Q18 92 0 96 Z'
          fill='#1D5C3F'
        />
        <path d='M-18 20 Q-9 24 0 22 Q9 24 18 20 Q9 26 0 25 Q-9 26 -18 20 Z' fill='#FFFFFF' opacity='0.75' />
        <circle cx='-8' cy='44' r='2.5' fill='#D99B26' />
        <circle cx='9' cy='66' r='2.5' fill='#C92A35' />
      </g>
    </defs>
    {BACK.map(([x, y, s]) => (
      <use key={`b${x}`} href='#tree-mid' transform={`translate(${x}, ${y}) scale(${s})`} />
    ))}
    {FRONT.map(([x, y, s]) => (
      <use key={`f${x}`} href='#tree-dark' transform={`translate(${x}, ${y}) scale(${s})`} />
    ))}
  </svg>
);
