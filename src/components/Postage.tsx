import type { Postcard } from '../lib/feedback';

const scenes = {
  tower: (
    <g fill="currentColor">
      <path d="M0 42Q26 30 56 39V46H0ZM10 40V23H9L13 19V15H15V11H17V8H19V12H21V16H23V19L27 23H26V40ZM26 38V19H24L29 14V11H31V7H33V4H35V8H37V11H39V14L44 19H42V38Z" />
      <path fill="var(--paper)" d="M15 37V30L18 26L21 30V37ZM31 36V26L34 22L37 26V36ZM12 23H24V24H12ZM28 18H41V19H28Z"/>
    </g>
  ),
  boat: (
    <g fill="currentColor">
      <path d="M24 6Q21 21 11 29L25 27ZM27 10Q32 19 40 28L27 27ZM6 30Q26 33 47 29L40 36H15Z" />
      {[0, 5].map(dy => <path key={dy} transform={'translate(0 ' + dy + ')'} fill="none" stroke="currentColor" strokeWidth="1.7" d="M0 39q7 -4 14 0t14 0t14 0t14 0" />)}
    </g>
  ),
  palm: (
    <g fill="currentColor">
      <path d="M0 40Q30 32 56 40V46H0ZM15 39Q24 25 20 14Q28 25 20 39Z" />
      {[0, 48, 113, 158, 205, 282, 319].map(angle => <path key={angle} transform={'rotate(' + angle + ' 21 15)'} d="M21 15Q28 5 39 16Q32 13 30 15L29 13L28 15Z"/>)}
      <path d="M29 36V29H26L37 21L49 29H46V38H39V32H36V37Z" />
    </g>
  ),
};

export function Postage({ stamp }: Pick<Postcard, 'stamp'>) {
  return (
    <svg aria-hidden="true" className={'postage ' + stamp} viewBox="0 0 100 78">
      <g transform="translate(37 6) rotate(7 28 32)">
        <rect x="-1" y="-1" width="58" height="65" fill="var(--paper)" stroke="currentColor" strokeWidth="3" strokeDasharray="3 3"/>
        <rect x="3" y="3" width="50" height="57" fill="none" stroke="currentColor"/>
        <g transform="translate(5 5) scale(.82)">
          <circle cx="43" cy="12" r="8" fill="#e9ab4f" />
          {scenes[stamp]}
        </g>
        <text x="28" y="54" fontSize="7.2" textAnchor="middle" fontWeight="700" fill="currentColor">BÌNH ĐỊNH</text>
      </g>
      {[0,5,10].map(dy => <path key={dy} transform={'translate(0 ' + dy + ')'} d="M1 39q12 -7 24 0t24 0t24 0" stroke="#534529" strokeWidth="1.4" strokeOpacity=".6" fill="none"/>)}
    </svg>
  );
}
