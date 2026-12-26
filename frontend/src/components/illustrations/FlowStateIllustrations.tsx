interface IllustrationProps {
  className?: string;
}

interface CibilGaugeIllustrationProps extends IllustrationProps {
  score?: number;
}

function getCibilNeedleDegrees(score: number): number {
  const clamped = Math.min(900, Math.max(300, score));
  const ratio = (clamped - 300) / 600;
  return Math.round(-68 + ratio * 136);
}

export function CibilGaugeIllustration({
  score = 750,
  className = 'w-full h-auto',
}: CibilGaugeIllustrationProps) {
  const needleDegrees = getCibilNeedleDegrees(score);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 360 360"
      fill="none"
      role="img"
      aria-label="Interactive credit score gauge responding to your CIBIL input"
      className={`cx-illus ${className}`}
    >
      <rect width="360" height="360" fill="#ffffff" />
      <circle cx="186" cy="184" r="134" fill="#f8fafc" />
      <circle cx="242" cy="136" r="56" fill="#ecfdf5" />
      <ellipse cx="182" cy="292" rx="124" ry="11" fill="#e2e8f0" fillOpacity="0.75" />
      <rect x="92" y="104" width="208" height="154" rx="22" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
      <path d="M126 214 A70 70 0 0 1 154 158" stroke="#fca5a5" strokeWidth="16" strokeLinecap="round" />
      <path d="M164 151 A70 70 0 0 1 228 151" stroke="#fcd34d" strokeWidth="16" strokeLinecap="round" />
      <path d="M238 158 A70 70 0 0 1 266 214" stroke="#059669" strokeWidth="16" strokeLinecap="round" />
      <path d="M144 214 A52 52 0 0 1 248 214" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="4 6" />
      <g
        className="cx-cibil-needle"
        style={{ transform: `rotate(${needleDegrees}deg)` }}
      >
        <path d="M196 214 L196 154" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="196" cy="214" r="11" fill="#0f172a" />
        <circle cx="196" cy="214" r="4.5" fill="#ffffff" />
      </g>
      <rect x="162" y="236" width="68" height="8" rx="4" fill="#d1fae5" />
      <g className="cx-cibil-badge">
        <circle cx="282" cy="116" r="18" fill="#059669" />
        <path
          d="M274 116.5 L279.5 122 L290.5 111"
          stroke="#ffffff"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <path d="M74 226 L68 286 C68 290, 81 290, 82 285 L88 232" fill="#334155" />
      <path d="M92 230 L100 286 C101 290, 113 290, 112 285 L104 226" fill="#0f172a" />
      <path
        d="M68 168 C68 156, 78 150, 90 150 C102 150, 112 158, 112 170 L109 230 L70 230 Z"
        fill="#1d4ed8"
      />
      <path d="M106 168 C118 176, 128 176, 138 168" stroke="#1d4ed8" strokeWidth="11" strokeLinecap="round" />
      <circle cx="141" cy="166" r="6" fill="#e2c6b3" />
      <path d="M72 172 C62 186, 62 204, 72 212" stroke="#2563eb" strokeWidth="11" strokeLinecap="round" />
      <rect x="85" y="140" width="10" height="13" rx="5" fill="#d4b29c" />
      <circle cx="90" cy="126" r="14.5" fill="#e2c6b3" />
      <path
        d="M76 126 C75 112, 85 107, 96 109 C104 111, 107 119, 105 126 C98 119, 85 119, 79 126 Z"
        fill="#0f172a"
      />
    </svg>
  );
}

export function AiCompanionIllustration({
  className = 'w-full h-auto',
}: IllustrationProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 360 360"
      fill="none"
      role="img"
      aria-label="Stylized person waving beside an AI chat bubble wearing a headset"
      className={`cx-illus ${className}`}
    >
      <rect width="360" height="360" rx="20" fill="#ffffff" />
      <circle cx="182" cy="182" r="134" fill="#f8fafc" />
      <circle cx="212" cy="144" r="68" fill="#eff6ff" />
      <circle cx="132" cy="222" r="44" fill="#ecfdf5" />
      <ellipse cx="184" cy="292" rx="118" ry="11" fill="#e2e8f0" fillOpacity="0.75" />
      <g className="cx-ai-bubble">
        <path d="M148 166 C148 116, 178 96, 212 96 C246 96, 276 116, 276 166" stroke="#1d4ed8" strokeWidth="6" strokeLinecap="round" />
        <rect x="136" y="152" width="16" height="36" rx="8" fill="#0f172a" />
        <rect x="272" y="152" width="16" height="36" rx="8" fill="#0f172a" />
        <path d="M278 188 C278 208, 258 214, 240 214" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
        <circle cx="238" cy="214" r="4.5" fill="#059669" />
        <rect x="152" y="126" width="120" height="86" rx="28" fill="#ffffff" stroke="#1d4ed8" strokeWidth="2.6" />
        <path
          d="M180 212 L166 228 L198 212 Z"
          fill="#ffffff"
          stroke="#1d4ed8"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <rect x="172" y="206" width="32" height="8" fill="#ffffff" />
        <circle className="cx-ai-dot1" cx="190" cy="169" r="7" fill="#93c5fd" />
        <circle className="cx-ai-dot2" cx="212" cy="169" r="7" fill="#1d4ed8" />
        <circle className="cx-ai-dot3" cx="234" cy="169" r="7" fill="#059669" />
      </g>
      <g className="cx-ai-spark1">
        <path d="M282 82 L286 94 L298 98 L286 102 L282 114 L278 102 L266 98 L278 94 Z" fill="#059669" />
      </g>
      <g className="cx-ai-spark2">
        <path d="M120 92 L123 101 L132 104 L123 107 L120 116 L117 107 L108 104 L117 101 Z" fill="#3b82f6" />
      </g>
      <path d="M90 232 L85 286 C85 290, 97 290, 98 285 L103 236" fill="#334155" />
      <path d="M107 236 L114 286 C115 290, 127 290, 126 285 L119 232" fill="#0f172a" />
      <path
        d="M84 180 C84 169, 94 164, 105 164 C116 164, 124 171, 124 182 L122 234 L86 234 Z"
        fill="#0f172a"
      />
      <path d="M120 180 C134 176, 140 166, 144 154" stroke="#0f172a" strokeWidth="11" strokeLinecap="round" />
      <circle cx="145" cy="150" r="5.5" fill="#e2c6b3" />
      <path d="M88 184 C78 198, 78 212, 86 220" stroke="#1e293b" strokeWidth="10" strokeLinecap="round" />
      <rect x="100" y="154" width="9" height="12" rx="4.5" fill="#d4b29c" />
      <circle cx="104" cy="141" r="14" fill="#e2c6b3" />
      <path
        d="M90 141 C90 128, 99 123, 110 125 C117 127, 120 134, 118 141 C111 134, 99 134, 93 141 Z"
        fill="#0f172a"
      />
    </svg>
  );
}

export function EmptyResultsIllustration({
  className = 'w-full h-auto',
}: IllustrationProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 360 360"
      fill="none"
      role="img"
      aria-label="Minimalist user checking an empty comparison tray with a magnifying glass"
      className={`cx-illus ${className}`}
    >
      <rect width="360" height="360" fill="#ffffff" />
      <circle cx="182" cy="184" r="130" fill="#f8fafc" />
      <circle cx="220" cy="154" r="54" fill="#eff6ff" />
      <ellipse cx="184" cy="284" rx="116" ry="10" fill="#e2e8f0" fillOpacity="0.75" />
      <path
        d="M126 226 L142 204 L256 204 L272 226 Z"
        fill="#f1f5f9"
        stroke="#cbd5e1"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M126 226 L272 226 L264 266 C263 272, 257 276, 250 276 L148 276 C141 276, 135 272, 134 266 Z"
        fill="#ffffff"
        stroke="#64748b"
        strokeOpacity="0.65"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M174 226 C176 238, 222 238, 224 226" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
      <circle className="cx-emp-dot1" cx="164" cy="150" r="6" fill="#cbd5e1" />
      <circle className="cx-emp-dot2" cx="254" cy="142" r="5" fill="#93c5fd" />
      <circle className="cx-emp-dot1" cx="268" cy="176" r="3.5" fill="#cbd5e1" />
      <circle className="cx-emp-dot2" cx="192" cy="116" r="4" fill="#a7f3d0" />
      <g className="cx-emp-glass">
        <line x1="226" y1="186" x2="254" y2="214" stroke="#0f172a" strokeWidth="7" strokeLinecap="round" />
        <circle cx="204" cy="164" r="32" fill="#eff6ff" fillOpacity="0.85" stroke="#1d4ed8" strokeWidth="3.2" />
        <path d="M188 154 C192 146, 200 142, 208 142" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
      </g>
      <path d="M84 226 L80 280 C80 284, 92 284, 93 279 L98 232" fill="#334155" />
      <path d="M102 230 L110 280 C111 284, 123 284, 122 279 L114 226" fill="#0f172a" />
      <path
        d="M78 172 C78 160, 88 154, 100 154 C112 154, 120 162, 120 174 L117 228 L80 228 Z"
        fill="#1d4ed8"
      />
      <path d="M114 172 C128 176, 146 174, 166 168" stroke="#1d4ed8" strokeWidth="11" strokeLinecap="round" />
      <circle cx="170" cy="167" r="5.5" fill="#e2c6b3" />
      <path d="M82 176 C72 190, 72 204, 82 212" stroke="#2563eb" strokeWidth="10" strokeLinecap="round" />
      <rect x="95" y="144" width="9" height="12" rx="4.5" fill="#d4b29c" />
      <circle cx="100" cy="130" r="14" fill="#e2c6b3" />
      <path
        d="M86 130 C86 117, 95 112, 106 114 C113 116, 116 123, 114 130 C107 123, 95 123, 89 130 Z"
        fill="#0f172a"
      />
    </svg>
  );
}

export function ErrorReconnectIllustration({
  className = 'w-full h-auto',
}: IllustrationProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 360 360"
      fill="none"
      role="img"
      aria-label="Disconnected cloud plug and helper ready to reconnect"
      className={`cx-illus ${className}`}
    >
      <rect width="360" height="360" rx="18" fill="#ffffff" />
      <circle cx="180" cy="182" r="130" fill="#f8fafc" />
      <circle cx="192" cy="136" r="56" fill="#eff6ff" />
      <ellipse cx="182" cy="288" rx="116" ry="10" fill="#e2e8f0" fillOpacity="0.75" />
      <g className="cx-err-cloud">
        <path
          d="M138 176 L246 176 C262 176, 274 164, 274 150 C274 137, 264 126, 250 125 C246 105, 228 92, 206 92 C185 92, 168 106, 163 125 C146 127, 134 140, 134 155 C134 167, 136 176, 138 176 Z"
          fill="#ffffff"
          stroke="#94a3b8"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M206 116 L224 148 C225 150, 224 153, 221 153 L191 153 C188 153, 187 150, 188 148 Z"
          fill="#fef3c7"
          stroke="#d97706"
          strokeOpacity="0.75"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <line x1="206" y1="129" x2="206" y2="140" stroke="#d97706" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="206" cy="146" r="1.8" fill="#d97706" />
      </g>
      <g className="cx-err-left">
        <path d="M134 234 C148 234, 156 220, 170 220" stroke="#64748b" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="170" y="210" width="22" height="20" rx="5" fill="#1d4ed8" />
        <line x1="192" y1="215" x2="201" y2="215" stroke="#334155" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="192" y1="225" x2="201" y2="225" stroke="#334155" strokeWidth="2.6" strokeLinecap="round" />
      </g>
      <g className="cx-err-right">
        <path d="M276 234 C262 234, 254 220, 240 220" stroke="#64748b" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="218" y="210" width="22" height="20" rx="5" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
      </g>
      <circle cx="209" cy="204" r="2.5" fill="#93c5fd" />
      <circle cx="209" cy="236" r="2.5" fill="#cbd5e1" />
      <path d="M84 230 L79 282 C79 286, 91 286, 92 281 L97 234" fill="#334155" />
      <path d="M101 234 L108 282 C109 286, 121 286, 120 281 L113 230" fill="#0f172a" />
      <path
        d="M78 176 C78 164, 88 158, 100 158 C112 158, 120 166, 120 178 L117 232 L80 232 Z"
        fill="#1d4ed8"
      />
      <path d="M114 182 C124 198, 128 216, 134 230" stroke="#1d4ed8" strokeWidth="10" strokeLinecap="round" />
      <circle cx="135" cy="233" r="5.5" fill="#e2c6b3" />
      <path d="M82 180 C72 194, 72 208, 82 216" stroke="#2563eb" strokeWidth="10" strokeLinecap="round" />
      <rect x="95" y="148" width="9" height="12" rx="4.5" fill="#d4b29c" />
      <circle cx="100" cy="134" r="14" fill="#e2c6b3" />
      <path
        d="M86 134 C86 121, 95 116, 106 118 C113 120, 116 127, 114 134 C107 127, 95 127, 89 134 Z"
        fill="#0f172a"
      />
    </svg>
  );
}

export function NotificationsClearIllustration({
  className = 'w-full h-auto',
}: IllustrationProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 360 360"
      fill="none"
      role="img"
      aria-label="Calm bell with emerald check mark indicating notifications are caught up"
      className={`cx-illus ${className}`}
    >
      <rect width="360" height="360" fill="#ffffff" />
      <circle cx="182" cy="182" r="130" fill="#f8fafc" />
      <circle cx="206" cy="166" r="68" fill="#ecfdf5" />
      <ellipse cx="182" cy="288" rx="116" ry="10" fill="#e2e8f0" fillOpacity="0.75" />
      <g className="cx-bell-body">
        <circle cx="204" cy="118" r="8" fill="#cbd5e1" stroke="#334155" strokeOpacity="0.65" strokeWidth="2" />
        <path
          d="M164 196 C164 152, 178 126, 204 126 C230 126, 244 152, 244 196 L256 212 C258 215, 256 220, 252 220 L156 220 C152 220, 150 215, 152 212 Z"
          fill="#ffffff"
          stroke="#1d4ed8"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M174 198 C174 162, 184 140, 204 138" stroke="#dbeafe" strokeWidth="4" strokeLinecap="round" />
        <path d="M192 220 C192 229, 216 229, 216 220" fill="#93c5fd" stroke="#1d4ed8" strokeWidth="2.2" />
      </g>
      <g className="cx-bell-check">
        <circle cx="248" cy="146" r="22" fill="#059669" />
        <circle cx="248" cy="146" r="28" fill="#059669" fillOpacity="0.16" />
        <path
          d="M239 146.5 L245.5 153 L258 140.5"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <g className="cx-bell-spark">
        <path d="M138 98 L141.5 108 L151.5 111.5 L141.5 115 L138 125 L134.5 115 L124.5 111.5 L134.5 108 Z" fill="#059669" />
      </g>
      <path d="M276 204 L278.5 210.5 L285 213 L278.5 215.5 L276 222 L273.5 215.5 L267 213 L273.5 210.5 Z" fill="#93c5fd" />
      <circle cx="268" cy="108" r="4" fill="#cbd5e1" />
      <path d="M84 230 L79 282 C79 286, 91 286, 92 281 L97 234" fill="#334155" />
      <path d="M101 234 L108 282 C109 286, 121 286, 120 281 L113 230" fill="#0f172a" />
      <path
        d="M78 176 C78 164, 88 158, 100 158 C112 158, 120 166, 120 178 L117 232 L80 232 Z"
        fill="#0f172a"
      />
      <path d="M114 176 C126 184, 134 182, 142 174" stroke="#0f172a" strokeWidth="11" strokeLinecap="round" />
      <circle cx="145" cy="171" r="5.5" fill="#e2c6b3" />
      <path d="M82 180 C72 194, 72 208, 82 216" stroke="#1e293b" strokeWidth="10" strokeLinecap="round" />
      <rect x="95" y="148" width="9" height="12" rx="4.5" fill="#d4b29c" />
      <circle cx="100" cy="134" r="14" fill="#e2c6b3" />
      <path
        d="M86 134 C86 121, 95 116, 106 118 C113 120, 116 127, 114 134 C107 127, 95 127, 89 134 Z"
        fill="#0f172a"
      />
    </svg>
  );
}

export function AdminEmptyCabinetIllustration({
  className = 'w-full h-auto',
}: IllustrationProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 360 360"
      fill="none"
      role="img"
      aria-label="Tidy filing cabinet and empty clipboard indicating no announcements yet"
      className={`cx-illus ${className}`}
    >
      <rect width="360" height="360" fill="#ffffff" />
      <circle cx="180" cy="182" r="130" fill="#f8fafc" />
      <circle cx="232" cy="148" r="54" fill="#eff6ff" />
      <ellipse cx="184" cy="288" rx="120" ry="10" fill="#e2e8f0" fillOpacity="0.75" />
      <rect
        x="134"
        y="138"
        width="96"
        height="146"
        rx="14"
        fill="#ffffff"
        stroke="#475569"
        strokeOpacity="0.65"
        strokeWidth="2.2"
      />
      <g className="cx-adm-drawer">
        <rect
          x="144"
          y="150"
          width="76"
          height="36"
          rx="8"
          fill="#eff6ff"
          stroke="#1d4ed8"
          strokeOpacity="0.6"
          strokeWidth="2"
        />
        <rect x="172" y="165" width="20" height="5" rx="2.5" fill="#1d4ed8" />
      </g>
      <rect x="144" y="194" width="76" height="36" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
      <rect x="172" y="209" width="20" height="5" rx="2.5" fill="#94a3b8" />
      <rect x="144" y="238" width="76" height="36" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
      <rect x="172" y="253" width="20" height="5" rx="2.5" fill="#94a3b8" />
      <g className="cx-adm-clip">
        <rect
          x="212"
          y="130"
          width="74"
          height="96"
          rx="12"
          fill="#ffffff"
          stroke="#334155"
          strokeOpacity="0.65"
          strokeWidth="2.2"
        />
        <rect x="233" y="122" width="32" height="14" rx="6" fill="#0f172a" />
        <rect x="226" y="152" width="46" height="7" rx="3.5" fill="#e2e8f0" />
        <rect x="226" y="168" width="36" height="7" rx="3.5" fill="#f1f5f9" />
        <rect x="226" y="184" width="46" height="7" rx="3.5" fill="#e2e8f0" />
        <rect x="226" y="200" width="28" height="7" rx="3.5" fill="#ecfdf5" />
      </g>
      <path d="M84 228 L79 282 C79 286, 91 286, 92 281 L97 234" fill="#334155" />
      <path d="M101 234 L108 282 C109 286, 121 286, 120 281 L113 228" fill="#0f172a" />
      <path
        d="M78 174 C78 162, 88 156, 100 156 C112 156, 120 164, 120 176 L117 230 L80 230 Z"
        fill="#059669"
      />
      <path d="M114 176 C126 180, 134 174, 144 166" stroke="#059669" strokeWidth="10" strokeLinecap="round" />
      <circle cx="147" cy="164" r="5.5" fill="#e2c6b3" />
      <path d="M82 178 C72 192, 72 206, 82 214" stroke="#10b981" strokeWidth="10" strokeLinecap="round" />
      <rect x="95" y="146" width="9" height="12" rx="4.5" fill="#d4b29c" />
      <circle cx="100" cy="132" r="14" fill="#e2c6b3" />
      <path
        d="M86 132 C86 119, 95 114, 106 116 C113 118, 116 125, 114 132 C107 125, 95 125, 89 132 Z"
        fill="#0f172a"
      />
    </svg>
  );
}

export function NotFoundPathIllustration({
  className = 'w-full h-auto',
}: IllustrationProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 640 360"
      fill="none"
      role="img"
      aria-label="Traveler following a dotted path toward a coin and map pin"
      className={`cx-illus ${className}`}
    >
      <rect width="640" height="360" fill="#ffffff" />
      <ellipse cx="320" cy="292" rx="240" ry="38" fill="#f8fafc" />
      <circle cx="468" cy="144" r="56" fill="#eff6ff" />
      <circle cx="192" cy="168" r="46" fill="#ecfdf5" />
      <path
        d="M96 296 C174 294, 206 232, 286 242 C356 250, 386 196, 468 206 C512 212, 540 236, 560 250"
        stroke="#cbd5e1"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="6 12"
      />
      <ellipse cx="468" cy="206" rx="22" ry="6" fill="#cbd5e1" fillOpacity="0.7" />
      <ellipse cx="364" cy="258" rx="18" ry="5" fill="#cbd5e1" fillOpacity="0.65" />
      <g className="cx-404-pin">
        <path
          d="M468 122 C446 122, 430 138, 430 158 C430 184, 468 206, 468 206 C468 206, 506 184, 506 158 C506 138, 490 122, 468 122 Z"
          fill="#1d4ed8"
          stroke="#0f172a"
          strokeOpacity="0.45"
          strokeWidth="2.2"
        />
        <circle cx="468" cy="158" r="14" fill="#ffffff" />
        <circle cx="468" cy="158" r="6" fill="#059669" />
      </g>
      <g className="cx-404-coin">
        <circle cx="364" cy="236" r="20" fill="#ecfdf5" stroke="#059669" strokeWidth="2.4" />
        <circle
          cx="364"
          cy="236"
          r="12"
          stroke="#059669"
          strokeOpacity="0.45"
          strokeWidth="1.8"
          strokeDasharray="3 3"
        />
        <circle cx="364" cy="236" r="4" fill="#059669" />
      </g>
      <rect x="118" y="92" width="54" height="14" rx="7" fill="#f1f5f9" />
      <rect x="498" y="84" width="64" height="14" rx="7" fill="#f1f5f9" />
      <ellipse cx="204" cy="288" rx="34" ry="7" fill="#e2e8f0" />
      <path d="M192 232 L182 284 C181 288, 194 289, 196 284 L206 238" fill="#334155" />
      <path d="M210 236 L220 284 C221 288, 234 288, 233 283 L222 232" fill="#0f172a" />
      <path
        d="M184 176 C184 164, 194 158, 206 158 C218 158, 226 166, 226 178 L223 234 L186 234 Z"
        fill="#0f172a"
      />
      <path d="M220 176 C234 172, 238 154, 224 140" stroke="#0f172a" strokeWidth="11" strokeLinecap="round" />
      <circle cx="222" cy="138" r="5.5" fill="#e2c6b3" />
      <path d="M188 180 C176 196, 178 210, 188 218" stroke="#1e293b" strokeWidth="10" strokeLinecap="round" />
      <rect x="201" y="148" width="9" height="12" rx="4.5" fill="#d4b29c" />
      <circle cx="206" cy="134" r="14.5" fill="#e2c6b3" />
      <path
        d="M192 134 C191 121, 201 116, 212 118 C219 120, 222 127, 220 134 C213 127, 201 127, 195 134 Z"
        fill="#0f172a"
      />
    </svg>
  );
}
