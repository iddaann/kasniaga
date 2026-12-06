import React from 'react';

export const AmbientBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-[#eef3ff] via-[#f4f7ff] to-[#eef6ff]"
    >
      {/* Top-left periwinkle royal glow */}
      <div
        className="animate-float-slow absolute -top-24 -left-24 h-80 w-80 rounded-full opacity-55 blur-[76px]"
        style={{
          background: 'radial-gradient(circle, rgba(91, 115, 255, 0.42) 0%, rgba(129, 140, 248, 0.14) 60%, transparent 100%)',
        }}
      />
      {/* Top-right sky-cyan aura */}
      <div
        className="animate-float-slow-reverse absolute -top-16 -right-20 h-72 w-72 rounded-full opacity-55 blur-[72px]"
        style={{
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.36) 0%, rgba(14, 165, 233, 0.1) 62%, transparent 100%)',
        }}
      />
      {/* Mid-left soft mint/emerald tint */}
      <div
        className="animate-float-slow-reverse absolute top-[38%] -left-20 h-72 w-72 rounded-full opacity-45 blur-[80px]"
        style={{
          background: 'radial-gradient(circle, rgba(52, 211, 153, 0.28) 0%, rgba(16, 185, 129, 0.08) 65%, transparent 100%)',
        }}
      />
      {/* Mid-right soft violet bubble */}
      <div
        className="animate-float-slow absolute top-[44%] -right-24 h-80 w-80 rounded-full opacity-45 blur-[82px]"
        style={{
          background: 'radial-gradient(circle, rgba(167, 139, 250, 0.34) 0%, rgba(139, 92, 246, 0.09) 65%, transparent 100%)',
        }}
      />
      {/* Bottom warm peach/amber touch */}
      <div
        className="animate-float-slow absolute bottom-[-6rem] left-1/4 h-72 w-72 rounded-full opacity-40 blur-[80px]"
        style={{
          background: 'radial-gradient(circle, rgba(251, 146, 60, 0.24) 0%, rgba(244, 63, 94, 0.08) 65%, transparent 100%)',
        }}
      />
    </div>
  );
};
