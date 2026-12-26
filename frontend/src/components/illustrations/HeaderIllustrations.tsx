interface IllustrationProps {
  className?: string;
}

export function HeroDashboardIllustration({
  className = 'w-full h-auto',
}: IllustrationProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 640 360"
      fill="none"
      role="img"
      aria-label="Stylized user reviewing glowing financial comparison cards and rising returns"
      className={`cx-illus ${className}`}
    >
      <defs>
        <radialGradient id="cxHeroGlow" cx="72%" cy="42%" r="52%">
          <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.34" />
          <stop offset="65%" stopColor="#0f172a" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id="cxHeroCurve"
          x1="120"
          y1="290"
          x2="580"
          y2="85"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.15" />
          <stop offset="55%" stopColor="#3b82f6" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#059669" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient
          id="cxHeroArea"
          x1="360"
          y1="90"
          x2="360"
          y2="330"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" rx="18" fill="#0f172a" />
      <rect width="640" height="360" rx="18" fill="url(#cxHeroGlow)" />
      <g fill="#64748b" fillOpacity="0.22">
        <circle cx="54" cy="70" r="2" />
        <circle cx="94" cy="70" r="2" />
        <circle cx="134" cy="70" r="2" />
        <circle cx="54" cy="110" r="2" />
        <circle cx="94" cy="110" r="2" />
        <circle cx="134" cy="110" r="2" />
        <circle cx="54" cy="270" r="2" />
        <circle cx="94" cy="270" r="2" />
        <circle cx="134" cy="270" r="2" />
        <circle cx="566" cy="64" r="2" />
        <circle cx="596" cy="94" r="2" />
      </g>
      <path
        d="M40 302 C140 296, 185 236, 265 242 C345 248, 395 164, 482 146 C538 134, 575 96, 610 82 L610 340 L40 340 Z"
        fill="url(#cxHeroArea)"
      />
      <path
        d="M40 302 C140 296, 185 236, 265 242 C345 248, 395 164, 482 146 C538 134, 575 96, 610 82"
        stroke="url(#cxHeroCurve)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle className="cx-hero-dot" cx="265" cy="242" r="4.5" fill="#60a5fa" opacity="0.75" />
      <circle className="cx-hero-dot" cx="482" cy="146" r="5" fill="#10b981" opacity="0.9" />
      <g className="cx-hero-card1">
        <rect
          x="378"
          y="84"
          width="166"
          height="104"
          rx="14"
          fill="#1e293b"
          fillOpacity="0.88"
          stroke="#334155"
          strokeWidth="2"
        />
        <rect x="396" y="102" width="54" height="8" rx="4" fill="#475569" />
        <rect x="396" y="118" width="36" height="6" rx="3" fill="#334155" />
        <rect x="398" y="150" width="16" height="22" rx="4" fill="#334155" />
        <rect x="422" y="138" width="16" height="34" rx="4" fill="#1d4ed8" />
        <rect x="446" y="144" width="16" height="28" rx="4" fill="#334155" />
        <rect x="470" y="124" width="16" height="48" rx="4" fill="#059669" />
        <rect x="494" y="132" width="16" height="40" rx="4" fill="#1d4ed8" fillOpacity="0.75" />
      </g>
      <g className="cx-hero-card2">
        <rect
          x="426"
          y="206"
          width="144"
          height="76"
          rx="14"
          fill="#1e293b"
          fillOpacity="0.82"
          stroke="#334155"
          strokeWidth="2"
        />
        <rect x="444" y="224" width="28" height="20" rx="5" fill="#1d4ed8" fillOpacity="0.85" />
        <rect x="482" y="226" width="66" height="7" rx="3.5" fill="#64748b" fillOpacity="0.7" />
        <rect x="482" y="240" width="44" height="6" rx="3" fill="#475569" fillOpacity="0.7" />
        <rect x="444" y="258" width="104" height="7" rx="3.5" fill="#059669" fillOpacity="0.5" />
      </g>
      <g className="cx-hero-check">
        <circle cx="536" cy="92" r="18" fill="#059669" />
        <circle cx="536" cy="92" r="24" fill="#059669" fillOpacity="0.18" />
        <path
          d="M528 92.5 L533.5 98 L544.5 87"
          stroke="#ffffff"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <ellipse cx="305" cy="316" rx="68" ry="11" fill="#020617" fillOpacity="0.45" />
      <path d="M286 248 L279 308 C279 312, 294 312, 295 307 L303 256" fill="#334155" />
      <path d="M312 252 L322 308 C323 312, 338 312, 337 306 L326 248" fill="#1e293b" />
      <path
        d="M276 178 C276 164, 290 158, 306 158 C322 158, 334 166, 334 182 L332 252 L278 252 Z"
        fill="#1d4ed8"
      />
      <path
        d="M306 158 C322 158, 334 166, 334 182 L332 252 L306 252 Z"
        fill="#1e40af"
        fillOpacity="0.45"
      />
      <g className="cx-hero-arm">
        <path
          d="M326 178 C346 184, 366 174, 386 158"
          stroke="#1d4ed8"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <circle cx="390" cy="154" r="7.5" fill="#e2c6b3" />
      </g>
      <path
        d="M282 180 C268 196, 266 218, 278 232"
        stroke="#2563eb"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <circle cx="281" cy="235" r="7" fill="#e2c6b3" />
      <rect x="299" y="146" width="12" height="16" rx="6" fill="#d4b29c" />
      <circle cx="305" cy="130" r="18" fill="#e2c6b3" />
      <path
        d="M287 128 C287 113, 298 106, 312 108 C322 110, 326 120, 322 128 C316 121, 302 121, 294 128 Z"
        fill="#020617"
      />
    </svg>
  );
}

export function FdGrowthIllustration({
  className = 'w-full h-auto',
}: IllustrationProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 480 320"
      fill="none"
      role="img"
      aria-label="Stylized person tending a green sapling growing from stacked coins beside rising bars"
      className={`cx-illus ${className}`}
    >
      <rect width="480" height="320" fill="#ffffff" />
      <circle cx="246" cy="166" r="118" fill="#f8fafc" />
      <circle cx="348" cy="138" r="56" fill="#eff6ff" />
      <circle cx="238" cy="116" r="44" fill="#ecfdf5" />
      <ellipse cx="244" cy="264" rx="164" ry="12" fill="#e2e8f0" fillOpacity="0.75" />
      <g
        stroke="#334155"
        strokeOpacity="0.65"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="296" y1="256" x2="412" y2="256" stroke="#94a3b8" />
        <rect className="cx-fd-bar1" x="306" y="206" width="22" height="50" rx="6" fill="#e2e8f0" />
        <rect className="cx-fd-bar2" x="340" y="176" width="22" height="80" rx="6" fill="#93c5fd" />
        <rect className="cx-fd-bar3" x="374" y="138" width="22" height="118" rx="6" fill="#1d4ed8" />
      </g>
      <path
        d="M316 184 L350 154 L384 116"
        stroke="#059669"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="4 6"
      />
      <circle cx="384" cy="116" r="4.5" fill="#059669" />
      <g stroke="#334155" strokeOpacity="0.72" strokeWidth="2">
        <ellipse cx="242" cy="252" rx="34" ry="9" fill="#cbd5e1" />
        <rect x="208" y="238" width="68" height="14" fill="#e2e8f0" stroke="none" />
        <line x1="208" y1="238" x2="208" y2="252" />
        <line x1="276" y1="238" x2="276" y2="252" />
        <ellipse cx="242" cy="238" rx="34" ry="9" fill="#f1f5f9" />
        <rect x="210" y="222" width="64" height="14" fill="#cbd5e1" stroke="none" />
        <line x1="210" y1="222" x2="210" y2="236" />
        <line x1="274" y1="222" x2="274" y2="236" />
        <ellipse cx="242" cy="222" rx="32" ry="8.5" fill="#e2e8f0" />
        <rect x="212" y="206" width="60" height="14" fill="#f1f5f9" stroke="none" />
        <line x1="212" y1="206" x2="212" y2="220" />
        <line x1="272" y1="206" x2="272" y2="220" />
        <ellipse cx="242" cy="206" rx="30" ry="8" fill="#ffffff" />
      </g>
      <path d="M242 204 C242 178, 242 156, 242 132" stroke="#059669" strokeWidth="3" strokeLinecap="round" />
      <g className="cx-fd-leaf1">
        <path
          d="M241 164 C216 164, 206 144, 212 130 C228 130, 242 142, 241 164 Z"
          fill="#10b981"
          stroke="#0f172a"
          strokeOpacity="0.55"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M240 162 L222 142" stroke="#ecfdf5" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <g className="cx-fd-leaf2">
        <path
          d="M243 148 C268 148, 280 124, 272 108 C254 108, 242 124, 243 148 Z"
          fill="#059669"
          stroke="#0f172a"
          strokeOpacity="0.55"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M244 146 L263 122" stroke="#d1fae5" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <g className="cx-fd-coin">
        <circle cx="192" cy="144" r="12" fill="#eff6ff" stroke="#1d4ed8" strokeOpacity="0.6" strokeWidth="2" />
        <circle cx="192" cy="144" r="6" stroke="#1d4ed8" strokeOpacity="0.35" strokeWidth="1.5" />
      </g>
      <path d="M126 196 L118 258 C118 262, 132 262, 133 257 L142 204" fill="#334155" />
      <path d="M148 202 L156 258 C157 262, 171 262, 170 257 L161 196" fill="#0f172a" />
      <path
        d="M118 134 C118 122, 130 116, 144 116 C158 116, 168 124, 168 138 L165 202 L120 202 Z"
        fill="#1d4ed8"
      />
      <path
        d="M144 116 C158 116, 168 124, 168 138 L165 202 L144 202 Z"
        fill="#1e40af"
        fillOpacity="0.35"
      />
      <path d="M161 134 C174 148, 184 152, 198 158" stroke="#1d4ed8" strokeWidth="13" strokeLinecap="round" />
      <circle cx="202" cy="160" r="6.5" fill="#e2c6b3" />
      <path d="M122 138 C110 156, 110 174, 122 184" stroke="#2563eb" strokeWidth="12" strokeLinecap="round" />
      <circle cx="124" cy="186" r="6" fill="#e2c6b3" />
      <rect x="138" y="105" width="11" height="14" rx="5" fill="#d4b29c" />
      <circle cx="144" cy="90" r="16" fill="#e2c6b3" />
      <path
        d="M128 89 C128 75, 138 69, 151 71 C159 73, 162 82, 159 89 C152 82, 139 82, 132 89 Z"
        fill="#0f172a"
      />
    </svg>
  );
}

export function LoansBalanceIllustration({
  className = 'w-full h-auto',
}: IllustrationProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 480 320"
      fill="none"
      role="img"
      aria-label="Home, car, key, and balance scale beside a borrower comparing loan EMIs"
      className={`cx-illus ${className}`}
    >
      <rect width="480" height="320" fill="#ffffff" />
      <circle cx="242" cy="166" r="118" fill="#f8fafc" />
      <circle cx="148" cy="144" r="54" fill="#eff6ff" />
      <circle cx="348" cy="150" r="50" fill="#ecfdf5" />
      <ellipse cx="240" cy="264" rx="174" ry="12" fill="#e2e8f0" fillOpacity="0.75" />
      <g
        stroke="#334155"
        strokeOpacity="0.7"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="288" y="162" width="88" height="92" rx="8" fill="#ffffff" />
        <path d="M276 168 L332 122 L388 168" fill="#e2e8f0" />
        <path d="M276 168 L332 122 L388 168" stroke="#0f172a" strokeOpacity="0.75" strokeWidth="2.4" />
        <rect x="320" y="206" width="24" height="48" rx="5" fill="#059669" />
        <circle cx="338" cy="232" r="2.2" fill="#ecfdf5" stroke="none" />
        <rect x="300" y="176" width="18" height="18" rx="4" fill="#dbeafe" />
        <rect x="346" y="176" width="18" height="18" rx="4" fill="#dbeafe" />
      </g>
      <g
        className="cx-loan-car"
        stroke="#334155"
        strokeOpacity="0.72"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M332 246 L342 224 C345 218, 351 216, 358 216 L392 216 C399 216, 405 220, 409 226 L418 240 C422 242, 424 245, 424 250 L424 256 L326 256 L326 250 C326 247, 329 246, 332 246 Z"
          fill="#1d4ed8"
        />
        <path d="M348 238 L355 224 L388 224 L398 238 Z" fill="#eff6ff" stroke="none" />
        <circle cx="348" cy="256" r="10" fill="#0f172a" />
        <circle cx="348" cy="256" r="4" fill="#cbd5e1" stroke="none" />
        <circle cx="402" cy="256" r="10" fill="#0f172a" />
        <circle cx="402" cy="256" r="4" fill="#cbd5e1" stroke="none" />
      </g>
      <g
        stroke="#334155"
        strokeOpacity="0.7"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="238" y1="146" x2="238" y2="254" />
        <path d="M214 254 L262 254" strokeWidth="3" />
        <rect x="224" y="246" width="28" height="8" rx="4" fill="#cbd5e1" />
      </g>
      <g
        className="cx-loan-beam"
        stroke="#334155"
        strokeOpacity="0.7"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="198" y1="150" x2="278" y2="150" strokeWidth="2.4" />
        <circle cx="238" cy="150" r="5" fill="#1d4ed8" />
        <path d="M198 150 L186 184 M198 150 L210 184" strokeWidth="1.6" />
        <path d="M182 184 C182 195, 214 195, 214 184 Z" fill="#eff6ff" />
        <path d="M278 150 L266 184 M278 150 L290 184" strokeWidth="1.6" />
        <path d="M262 184 C262 195, 294 195, 294 184 Z" fill="#ecfdf5" />
      </g>
      <g className="cx-loan-key">
        <circle cx="176" cy="130" r="11" fill="#ecfdf5" stroke="#059669" strokeWidth="2.2" />
        <circle cx="176" cy="130" r="3.5" fill="#059669" />
        <path
          d="M187 130 L206 130 M200 130 L200 136 M205 130 L205 135"
          stroke="#059669"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>
      <path d="M108 198 L102 258 C102 262, 116 262, 117 257 L124 204" fill="#334155" />
      <path d="M129 202 L138 258 C139 262, 152 262, 151 257 L142 198" fill="#0f172a" />
      <path
        d="M100 136 C100 124, 112 118, 126 118 C140 118, 150 126, 150 140 L147 202 L102 202 Z"
        fill="#0f172a"
      />
      <path d="M106 136 L144 136 L142 150 L108 150 Z" fill="#1d4ed8" fillOpacity="0.35" />
      <path d="M144 138 C156 150, 160 162, 152 174" stroke="#0f172a" strokeWidth="12" strokeLinecap="round" />
      <path d="M104 140 C94 156, 98 172, 116 176" stroke="#1e293b" strokeWidth="12" strokeLinecap="round" />
      <rect x="122" y="160" width="32" height="40" rx="7" fill="#ffffff" stroke="#334155" strokeWidth="2" />
      <rect x="128" y="167" width="20" height="8" rx="3" fill="#dbeafe" />
      <circle cx="131" cy="182" r="2.2" fill="#94a3b8" />
      <circle cx="138" cy="182" r="2.2" fill="#94a3b8" />
      <circle cx="145" cy="182" r="2.2" fill="#059669" />
      <circle cx="131" cy="190" r="2.2" fill="#94a3b8" />
      <circle cx="138" cy="190" r="2.2" fill="#94a3b8" />
      <circle cx="145" cy="190" r="2.2" fill="#1d4ed8" />
      <rect x="120" y="106" width="11" height="14" rx="5" fill="#d4b29c" />
      <circle cx="126" cy="92" r="16" fill="#e2c6b3" />
      <path
        d="M110 92 C110 76, 120 71, 133 73 C142 75, 145 84, 142 93 C136 84, 121 84, 114 92 Z"
        fill="#0f172a"
      />
    </svg>
  );
}

export function CardsRewardsIllustration({
  className = 'w-full h-auto',
}: IllustrationProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 480 320"
      fill="none"
      role="img"
      aria-label="Stylized person presenting two fanned credit cards with reward coins and sparkles"
      className={`cx-illus ${className}`}
    >
      <rect width="480" height="320" fill="#ffffff" />
      <circle cx="244" cy="162" r="118" fill="#f8fafc" />
      <circle cx="316" cy="148" r="64" fill="#eff6ff" />
      <circle cx="176" cy="186" r="46" fill="#ecfdf5" />
      <ellipse cx="244" cy="266" rx="158" ry="11" fill="#e2e8f0" fillOpacity="0.75" />
      <g className="cx-card-back">
        <rect x="218" y="114" width="154" height="96" rx="14" fill="#0f172a" stroke="#1e293b" strokeWidth="2" />
        <rect x="218" y="132" width="154" height="16" fill="#1e293b" />
        <rect x="236" y="164" width="24" height="18" rx="4" fill="#94a3b8" fillOpacity="0.65" />
        <rect x="236" y="190" width="64" height="6" rx="3" fill="#475569" />
      </g>
      <g className="cx-card-front">
        <rect
          x="238"
          y="128"
          width="158"
          height="98"
          rx="14"
          fill="#1d4ed8"
          stroke="#0f172a"
          strokeOpacity="0.45"
          strokeWidth="2"
        />
        <path
          d="M238 184 C290 162, 344 198, 396 172 L396 212 C396 220, 390 226, 382 226 L252 226 C244 226, 238 220, 238 212 Z"
          fill="#2563eb"
          fillOpacity="0.55"
        />
        <rect x="256" y="148" width="26" height="20" rx="5" fill="#bfdbfe" />
        <rect x="256" y="184" width="44" height="6" rx="3" fill="#93c5fd" fillOpacity="0.75" />
        <rect x="308" y="184" width="34" height="6" rx="3" fill="#93c5fd" fillOpacity="0.55" />
        <rect x="256" y="198" width="68" height="6" rx="3" fill="#eff6ff" fillOpacity="0.55" />
        <path d="M366 150 C372 154, 372 162, 366 166" stroke="#6ee7b7" strokeWidth="2" strokeLinecap="round" />
        <path d="M372 146 C380 152, 380 164, 372 170" stroke="#6ee7b7" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g className="cx-card-coin">
        <circle cx="222" cy="96" r="16" fill="#ecfdf5" stroke="#059669" strokeWidth="2.2" />
        <circle cx="222" cy="96" r="9" fill="#059669" fillOpacity="0.22" />
        <path
          d="M218 96.5 L221 99.5 L227 93"
          stroke="#059669"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <g className="cx-card-star">
        <path d="M368 86 L372 99 L385 103 L372 107 L368 120 L364 107 L351 103 L364 99 Z" fill="#059669" />
      </g>
      <path d="M404 130 L406.5 137 L413.5 139.5 L406.5 142 L404 149 L401.5 142 L394.5 139.5 L401.5 137 Z" fill="#93c5fd" />
      <circle cx="332" cy="84" r="4" fill="#cbd5e1" />
      <path d="M126 198 L120 260 C120 264, 134 264, 135 259 L142 204" fill="#334155" />
      <path d="M148 202 L156 260 C157 264, 170 264, 169 259 L160 198" fill="#0f172a" />
      <path
        d="M118 136 C118 124, 130 118, 144 118 C158 118, 168 126, 168 140 L165 202 L120 202 Z"
        fill="#059669"
      />
      <path
        d="M144 118 C158 118, 168 126, 168 140 L165 202 L144 202 Z"
        fill="#047857"
        fillOpacity="0.35"
      />
      <path d="M162 138 C178 148, 194 156, 214 154" stroke="#059669" strokeWidth="13" strokeLinecap="round" />
      <circle cx="218" cy="153" r="6.5" fill="#e2c6b3" />
      <path d="M122 140 C110 156, 110 174, 122 184" stroke="#10b981" strokeWidth="12" strokeLinecap="round" />
      <circle cx="125" cy="186" r="6" fill="#e2c6b3" />
      <rect x="138" y="106" width="11" height="14" rx="5" fill="#d4b29c" />
      <circle cx="144" cy="91" r="16" fill="#e2c6b3" />
      <path
        d="M128 92 C127 77, 137 70, 150 72 C158 74, 162 82, 160 92 C154 83, 138 83, 131 92 Z"
        fill="#0f172a"
      />
    </svg>
  );
}
